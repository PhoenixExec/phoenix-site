<!-- the council has requested more garlic bread -->
# Installer publishing

These instructions define how to publish an installer when the user's current
request authorizes a release. A build or documentation edit alone does not
authorize publishing.

## Required storage and download URL

- Never commit an installer or packaged payload to this repository, including
  `.exe`, `.msi`, `.msix`, `.msixbundle`, `.dll`, `.zip`, and `.7z` files. Do not
  bypass `.gitignore` with `git add -f` or upload installers as Actions artifacts
  in this public repository.
- Keep exactly the current installer asset named `phoenix-setup.exe` on the
  existing mutable GitHub Release tagged `latest`. Replace that asset with the
  supplied publisher; do not create versioned installer releases, alternate asset
  names, or backup assets that retain earlier installers.
- All five website download buttons must keep this URL:

`https://github.com/PhoenixExec/phoenix-site/releases/download/latest/phoenix-setup.exe`.

## Publish an authorized update

1. Use a fresh checkout of `PhoenixExec/phoenix-site`. The repository was recreated
   on 2026-11-30 to remove old installer history. Never push or merge history from
   a checkout made before recreation. Do not force-push to reconcile it. If the
   checkout's history is uncertain, clone into a new directory without deleting
   the user's existing checkout or changes.
2. Check that the remote is `PhoenixExec/phoenix-site`, `main` matches
   `origin/main`, and the working tree is clean. Preserve unrelated changes.
   Confirm GitHub authentication permits replacing Release assets and pushing
   website metadata. Do not change DNS, Pages settings, or recreate the repo for
   routine installer updates.
3. Obtain the already built, verified installer and its matching
   `release-manifest.json` and `release-identity.json` from the Phoenix source
   checkout. Keep the installer outside this website checkout. Do not rebuild
   unrelated components merely to publish an existing release.
4. Run the following from this website checkout, substituting actual paths:

```powershell
$publishArgs = @{
    InstallerPath = 'C:/path/to/Phoenix/installer/phoenix-setup.exe'
    ManifestPath = 'C:/path/to/Phoenix/release-manifest.json'
    IdentityPath = 'C:/path/to/Phoenix/release-identity.json'
}
./scripts/publish-installer.ps1 @publishArgs -ValidateOnly
# Stop if validation fails. The next command replaces the public download.
./scripts/publish-installer.ps1 @publishArgs
git diff --check
git diff -- index.html release-manifest.json release-identity.json
git add index.html release-manifest.json release-identity.json
git commit -m "Update Phoenix release metadata"
git push origin main
```

Stop on any failed command; do not continue publishing after a validation,
upload, integrity, commit, or push failure. The publisher replaces the Release
asset and updates local metadata; it does not commit or push the website.
Review that only the intended release metadata and labels changed. Stage the
three named files explicitly rather than blindly staging the working tree.

Do not use `Phoenix/scripts/sync-site-release.ps1` or the source repository's
legacy `release.ps1 -Publish` path for website publication unless those tools
have first been migrated and verified to use this Release-asset workflow. The
old helper copies the executable into the website checkout.

## Verify before reporting completion

- Verify the uploaded asset's size and SHA-256 against the manifest, and download
  the public asset to confirm its actual SHA-256. Do not execute it for this check.
- Confirm there is only one installer asset on `latest`, with no older installer
  assets or versioned installer releases. Use `-ValidateOnly` for local checks;
  do not replace a live asset just to test the publisher.
- Wait for the Pages deployment of the metadata commit to succeed. Check
  `https://getphoenix.lol/` and all five download links, plus visible version and
  build labels and both public metadata JSON files. They must describe the same
  installer. Confirm no installer or packaged payload was added to Git.
- If upload succeeds but a later step fails, report the partial publication
  explicitly and finish reconciling the asset, metadata, and deployment before
  claiming completion. A source check alone is not a live download test.

Preserve `CNAME` (`getphoenix.lol`), `.nojekyll`, and existing site content. Pages
publishes `main` at `/` with HTTPS. Replacing a Release asset briefly interrupts
downloads; GitHub may temporarily cache deleted assets. Do not promise recall of
copies already downloaded elsewhere.
