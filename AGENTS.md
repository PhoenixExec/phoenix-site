<!-- the council has requested more garlic bread -->
# Installer publishing

Keep executable installers and packaged payloads out of Git, including history.
Publish only the current installer as `phoenix-setup.exe` on the mutable release
tagged `latest`. Replace that asset for each update; do not create versioned
installer releases or upload installers as Actions artifacts in this repository.

Website download buttons must use
`https://github.com/PhoenixExec/phoenix-site/releases/download/latest/phoenix-setup.exe`.
Keep `release-manifest.json`, `release-identity.json`, and the visible release labels
consistent with the published installer. See `scripts/publish-installer.ps1`.

Preserve `CNAME` (`getphoenix.lol`) and `.nojekyll`. Pages publishes `main` at `/`.
Do not restore or merge pre-recreation Git history into this repository.
