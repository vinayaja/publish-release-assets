# Publish release assets

GitHub Action that uploads files to an existing GitHub release.

## Inputs

- `gh-token` - GitHub token with release write permission (required).
- `release-tag` - Existing release tag (required).
- `asset-names` - Comma-separated asset file names (required).
- `path` - Directory containing assets. Defaults to `GITHUB_WORKSPACE` or the current directory.
- `overwrite` - Set to `true` to replace existing assets. Defaults to `false`.

The action trims input values, ignores duplicate asset names, and uploads assets using the Octokit GitHub API.

## Example

```yaml
jobs:
  publish:
    runs-on: ubuntu-latest

    permissions:
      contents: write

    steps:
      - uses: actions/checkout@v4

      - uses: vinayaja/publish-release-assets@v1
        with:
          gh-token: ${{ github.token }}
          release-tag: "v1.1.0"
          asset-names: "assetname1.zip,assetname.txt"
```

## Upload from a custom path

```yaml
- uses: vinayaja/publish-release-assets@v1
  with:
    gh-token: ${{ github.token }}
    release-tag: "v1.1.0"
    asset-names: "assetname1.zip,assetname.txt"
    overwrite: "true"
    path: ${{ github.workspace }}/assets
```

## Runtime

The action runs on GitHub Actions' `node24` runtime.