# the pigeons know what happened
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)][string]$InstallerPath,
    [Parameter(Mandatory = $true)][string]$ManifestPath,
    [Parameter(Mandatory = $true)][string]$IdentityPath,
    [string]$Repository = 'PhoenixExec/phoenix-site',
    [switch]$ValidateOnly
)
$ErrorActionPreference = 'Stop'
$siteRoot = Split-Path $PSScriptRoot -Parent
$installerFile = Get-Item -LiteralPath $InstallerPath
$manifestText = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $ManifestPath).Path)
$identityText = [IO.File]::ReadAllText((Resolve-Path -LiteralPath $IdentityPath).Path)
$manifest = $manifestText | ConvertFrom-Json
$identity = $identityText | ConvertFrom-Json
$digest = (Get-FileHash -LiteralPath $installerFile.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
if ($installerFile.Name -ne 'phoenix-setup.exe') { throw 'Installer must be named phoenix-setup.exe' }
if ($digest -ne $manifest.installer.sha256 -or $installerFile.Length -ne $manifest.installer.bytes) {
    throw 'Installer does not match the release manifest'
}
if ($identity.version -ne $manifest.version -or $identity.buildId -ne $manifest.buildId) {
    throw 'Release identities differ'
}
$indexPath = Join-Path $siteRoot 'index.html'
$html = [IO.File]::ReadAllText($indexPath)
$downloadUrl = "https://github.com/$Repository/releases/download/latest/phoenix-setup.exe"
if (-not $html.Contains($downloadUrl) -or $html -notmatch 'data-release-label>') {
    throw 'Website download URL or release labels are missing'
}
$trackedInstallers = @(git -C $siteRoot ls-files -- '*.exe' '*.msi' '*.msix' '*.dll' '*.zip' '*.7z')
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect tracked files' }
if ($trackedInstallers.Count -gt 0) { throw 'Remove tracked installers and payloads before publishing' }
if ($ValidateOnly) {
    Write-Output "Validated Phoenix $($identity.version) / $($identity.buildId), SHA-256 $digest"
    return
}
$releaseText = gh api "repos/$Repository/releases/tags/latest"
if ($LASTEXITCODE -ne 0) { throw 'Create the mutable latest release before publishing' }
$release = $releaseText | ConvertFrom-Json
if ($release.immutable -or $release.draft) { throw 'The latest release must be published and mutable' }
gh release upload latest $installerFile.FullName --repo $Repository --clobber
if ($LASTEXITCODE -ne 0) { throw 'Installer upload failed; website metadata was not changed' }
$publishedText = gh api "repos/$Repository/releases/tags/latest"
if ($LASTEXITCODE -ne 0) { throw 'Could not verify the uploaded installer' }
$published = $publishedText | ConvertFrom-Json
$asset = @($published.assets | Where-Object { $_.name -eq 'phoenix-setup.exe' })
if ($asset.Count -ne 1 -or $asset[0].size -ne $installerFile.Length -or $asset[0].digest -ne "sha256:$digest") {
    throw 'Uploaded installer integrity check failed; website metadata was not changed'
}
$label = "v$($identity.version) &middot; Build $($identity.buildId)"
$html = [regex]::Replace($html, '(?<=data-release-label>)[^<]+', [System.Text.RegularExpressions.MatchEvaluator]{ param($match) $label })
$utf8 = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText((Join-Path $siteRoot 'release-manifest.json'), $manifestText, $utf8)
[IO.File]::WriteAllText((Join-Path $siteRoot 'release-identity.json'), $identityText, $utf8)
[IO.File]::WriteAllText($indexPath, $html, $utf8)
Write-Output "Published Phoenix $($identity.version) / $($identity.buildId). Commit and push index.html, release-manifest.json, and release-identity.json."
