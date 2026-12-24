# Releasing NineDeck

## Every release

1. Set the same version in `wails.json` (`productVersion`), `internal/appinfo/appinfo.go`,
   `frontend/package.json` and `website/config.json` (with its `releaseDate`). Add the changes to
   `website/src/pages/changelog.html`, then commit and push.
2. Optional: GitHub › Actions › Release › **Run workflow** builds and tests without publishing.
3. Push the tag:

   ```bash
   git tag v1.0.0 && git push origin v1.0.0
   ```

`.github/workflows/release.yml` then:

- builds and tests on Windows and macOS
- installs, starts, upgrades and uninstalls the Windows installer silently on a Windows runner
- publishes `NineDeck-Setup.exe`, `NineDeck.exe`, `NineDeck-macOS.zip` and `SHA256SUMS.txt`
- commits the new `Casks/ninedeck.rb`, `bucket/ninedeck.json` and `packaging/winget/` to `main`

Homebrew and Scoop users get the update as soon as that commit lands, because this repository is
both the Homebrew tap and the Scoop bucket. If a build or test fails, nothing is published.

To try a release without publishing it, push the commit to a branch named `release-check/<anything>`.
That runs the same builds and tests, including replacing NumDeck 1.0.0 (the old name) on Windows.

## WinGet

WinGet packages live in [microsoft/winget-pkgs](https://github.com/microsoft/winget-pkgs), and
each version is a pull request that Microsoft reviews.

1. On Windows, allow local manifests once, in an administrator terminal:

   ```powershell
   winget settings --enable LocalManifestFiles
   ```

2. In a normal PowerShell window, uninstall NineDeck if it's there, then test the published files:

   ```powershell
   $d = "$env:TEMP\ninedeck-winget"; New-Item -ItemType Directory -Force $d | Out-Null
   "", ".installer", ".locale.en-US" | ForEach-Object { Invoke-WebRequest "https://raw.githubusercontent.com/Brijesh-09/NineDeck/main/packaging/winget/Brijesh-09.NineDeck$_.yaml" -OutFile "$d\Brijesh-09.NineDeck$_.yaml" -UseBasicParsing }
   winget validate --manifest $d
   winget install --manifest $d
   ```

3. Put the three files in `manifests/b/Brijesh-09/NineDeck/<version>/` in a fork, with nothing else,
   and open a pull request titled `New package: Brijesh-09.NineDeck version <version>` (later:
   `Update: Brijesh-09.NineDeck to <version>`). Sign Microsoft's contributor agreement if its bot asks.

Once it is merged, `winget install Brijesh-09.NineDeck` works. Add it to the README and website
then, not before.

## Signing

Package managers don't replace signing.

- **macOS:** without an Apple Developer ID, every install needs Open Anyway, and every update
  needs the Accessibility permission again.
- **Windows:** [SignPath Foundation](https://signpath.org/terms) signs open-source projects for
  free. It requires an existing release, an OSI-approved licence without commercial
  dual-licensing, no proprietary components, and a code signing policy on the website. NineDeck is
  free and MIT-licensed, so it can apply once the policy page exists.
