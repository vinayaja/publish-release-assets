import { jest } from "@jest/globals";

export const context = {
  repo: { owner: "owner", repo: "repo" },
};

export const getOctokit = jest.fn();
