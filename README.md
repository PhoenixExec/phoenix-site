# phoenix-site

Landing page for [getphoenix.lol](https://getphoenix.lol), served from
GitHub Pages.

Pure HTML — no build step. `index.html` carries the whole thing with
inline styles. `docs.html` is the user guide; `previews/` contains screenshots rendered from the current app with sample data. `phoenix-mark.png` matches the app logo. `CNAME` binds the custom domain; `.nojekyll` stops Pages
from running the content through Jekyll.

## DNS

Point `getphoenix.lol` at GitHub Pages. In the registrar's DNS panel:

```
A      @    185.199.108.153
A      @    185.199.109.153
A      @    185.199.110.153
A      @    185.199.111.153
AAAA   @    2606:50c0:8000::153
AAAA   @    2606:50c0:8001::153
AAAA   @    2606:50c0:8002::153
AAAA   @    2606:50c0:8003::153
CNAME  www  phoenixexec.github.io
```

Then in this repo's **Settings → Pages**:

- Source: deploy from branch `main` / `/` (root).
- Custom domain: `getphoenix.lol`.
- Enforce HTTPS: on (wait a few minutes after DNS propagates — GitHub
  provisions a Let's Encrypt cert automatically).

The `demo/` directory runs the current frontend as a browser preview with a sample-data bridge. Desktop actions are simulated; no real accounts or executor backend are connected. Feature screenshots use the full content width.

## Installer updates

Agents must read [AGENTS.md](AGENTS.md) before publishing. It contains the required
preflight, exact commands, and live verification steps.

The installer is a GitHub Release asset, not a tracked website file. All download
buttons point to the `phoenix-setup.exe` asset on the mutable `latest` release.
Only the current installer is retained there. GitHub may temporarily cache a
deleted asset, and downloads already saved elsewhere cannot be recalled.

From a fresh checkout of this repository, publish an already built and verified
release with PowerShell:

```powershell
./scripts/publish-installer.ps1 -InstallerPath C:/path/to/Phoenix/installer/phoenix-setup.exe -ManifestPath C:/path/to/Phoenix/release-manifest.json -IdentityPath C:/path/to/Phoenix/release-identity.json
git add index.html release-manifest.json release-identity.json
git commit -m "Update Phoenix release metadata"
git push origin main
```

The publisher validates the manifest's size and SHA-256, replaces the existing
Release asset, verifies GitHub's uploaded digest, and updates the website's
release labels and metadata. `-ValidateOnly` performs local validation without
uploading or writing files. Replacing an asset briefly interrupts downloads.

Do not use `git add -f` to add an installer, commit build output, create versioned
installer assets, or restore the old repository history. The old source-side
`sync-site-release.ps1` copied installers into the checkout; use this publisher
instead. The source-side `release.ps1 -Publish` route is also legacy until it has
been migrated and verified to use this workflow. Re-clone after repository
recreation rather than pushing an old clone. Routine updates do not require
repository deletion, DNS changes, or changes to Pages settings.
