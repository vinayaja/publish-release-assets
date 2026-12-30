import { beforeEach, describe, expect, it, jest } from "@jest/globals";

import { getBooleanInput, getInput, setFailed, warning } from "@actions/core";
import { getOctokit } from "@actions/github";
import { readFileSync } from "fs";
import { run } from "./index";

jest.mock("@actions/core", () => ({
  getBooleanInput: jest.fn(),
  getInput: jest.fn(),
  setFailed: jest.fn(),
  warning: jest.fn(),
}));

jest.mock("@actions/github", () => ({
  context: {
    repo: { owner: "owner", repo: "repo" },
  },
  getOctokit: jest.fn(),
}));

jest.mock("fs", () => ({
  readFileSync: jest.fn(),
}));

describe("run", () => {
  let repos: Record<string, jest.Mock<any>>;

  beforeEach(() => {
    jest.clearAllMocks();
    repos = {
      getReleaseByTag: jest.fn(),
      listReleaseAssets: jest.fn(),
      uploadReleaseAsset: jest.fn(),
      deleteReleaseAsset: jest.fn(),
    };
    (getOctokit as jest.Mock).mockReturnValue({ rest: { repos } });
    repos.getReleaseByTag.mockResolvedValue({ data: { id: 123 } } as never);
    repos.listReleaseAssets.mockResolvedValue({ data: [] } as never);
    repos.uploadReleaseAsset.mockResolvedValue({ data: {} } as never);
    (readFileSync as jest.Mock).mockReturnValue(Buffer.from("asset"));
  });

  function setInputs(values: Record<string, string>, overwrite = false) {
    (getInput as jest.MockedFunction<typeof getInput>).mockImplementation((name: string) => values[name] ?? "");
    (getBooleanInput as jest.Mock).mockReturnValue(overwrite);
  }

  it("uploads requested assets", async () => {
    setInputs({
      "gh-token": "token",
      "release-tag": "v1.0.0",
      "asset-names": "first.zip, second.zip",
      path: "/assets",
    });

    await run();

    expect(repos.uploadReleaseAsset).toHaveBeenCalledTimes(2);
    expect(repos.uploadReleaseAsset).toHaveBeenCalledWith(
      expect.objectContaining({
        release_id: 123,
        name: "first.zip",
      }),
    );
    expect(setFailed).not.toHaveBeenCalled();
  });

  it("deletes and reuploads an existing asset when overwrite is enabled", async () => {
    setInputs({
      "gh-token": "token",
      "release-tag": "v1.0.0",
      "asset-names": "first.zip",
      path: "/assets",
    }, true);
    repos.listReleaseAssets.mockResolvedValue({
      data: [{ id: 456, name: "first.zip" }],
    } as never);

    await run();

    expect(repos.deleteReleaseAsset).toHaveBeenCalledWith(
      expect.objectContaining({ asset_id: 456 }),
    );
    expect(repos.uploadReleaseAsset).toHaveBeenCalledTimes(1);
  });

  it("fails clearly when required inputs are missing", async () => {
    setInputs({});

    await run();

    expect(setFailed).toHaveBeenCalledWith("gh-token is required");
  });
});
