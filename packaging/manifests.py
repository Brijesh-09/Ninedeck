#!/usr/bin/env python3
"""Package-manager manifests for a NineDeck release (standard library only).

  manifests.py check 1.0.0
      Fail unless wails.json, appinfo.go and package.json all say 1.0.0.

  manifests.py render 1.0.0 --dist dist --out .
      Hash the files in dist and write:
        dist/SHA256SUMS.txt
        <out>/Casks/ninedeck.rb        Homebrew (this repo is the tap)
        <out>/bucket/ninedeck.json     Scoop (this repo is the bucket)
        <out>/packaging/winget/*.yaml WinGet (submitted to microsoft/winget-pkgs)

The release workflow runs both. Don't edit the generated files by hand.
"""
import argparse
import datetime
import hashlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REPO = "https://github.com/Brijesh-09/NineDeck"
SITE = "https://ninedeck.vercel.app/"
DESC = "Turn the numeric keypad into a shortcut deck"
EXE, SETUP, MAC = "NineDeck.exe", "NineDeck-Setup.exe", "NineDeck-macOS.zip"
WINGET_ID = "Brijesh-09.NineDeck"
WINGET_SCHEMA = "1.28.0"


def check(version):
    go = (ROOT / "internal/appinfo/appinfo.go").read_text()
    found = {
        "wails.json": json.loads((ROOT / "wails.json").read_text())["info"]["productVersion"],
        "internal/appinfo/appinfo.go": re.search(r'Version = "([^"]+)"', go).group(1),
        "frontend/package.json": json.loads((ROOT / "frontend/package.json").read_text())["version"],
        "website/config.json": json.loads((ROOT / "website/config.json").read_text())["version"],
    }
    wrong = {f: v for f, v in found.items() if v != version}
    if wrong:
        sys.exit(f"release {version} does not match: {wrong}")
    print(f"version {version} matches everywhere")


def cask(version, sha, url):
    return f'''cask "ninedeck" do
  version "{version}"
  sha256 "{sha}"

  url "{url}"
  name "NineDeck"
  desc "{DESC}"
  homepage "{SITE}"

  depends_on :macos

  app "NineDeck.app"

  uninstall quit: "app.ninedeck"

  zap launchctl: "app.ninedeck.launcher",
      trash:     [
        "~/Library/Application Support/NineDeck",
        "~/Library/LaunchAgents/app.ninedeck.launcher.plist",
      ]

  caveats <<~EOS
    NineDeck is not notarized by Apple yet, so macOS blocks the first launch.
    Open it once, then choose "Open Anyway" in
      System Settings > Privacy & Security

    The keypad needs NineDeck switched on under
      System Settings > Privacy & Security > Accessibility
    After an upgrade, remove NineDeck from that list and add it again.
  EOS
end
'''


def scoop(version, sha, base):
    stop = "Stop-Process -Name NineDeck -Force -ErrorAction SilentlyContinue"
    run_key = r"HKCU:\Software\Microsoft\Windows\CurrentVersion\Run"
    return json.dumps({
        "version": version,
        "description": DESC + ".",
        "homepage": SITE,
        "license": "MIT",
        "notes": [
            "NineDeck needs the Microsoft Edge WebView2 runtime (included with Windows 11).",
            "Profiles are stored in %LOCALAPPDATA%\\NineDeck and are kept when you uninstall.",
        ],
        "architecture": {"64bit": {"url": f"{base}/{EXE}", "hash": sha}},
        "pre_install": stop,
        "shortcuts": [[EXE, "NineDeck"]],
        "uninstaller": {"script": [
            stop,
            # Scoop also runs this on update, when start at sign-in must survive.
            f"if ($cmd -eq 'uninstall') {{ Remove-ItemProperty -Path '{run_key}' -Name NineDeck -ErrorAction SilentlyContinue }}",
        ]},
        "checkver": {"github": REPO},
        "autoupdate": {
            "architecture": {"64bit": {"url": f"{REPO}/releases/download/v$version/{EXE}"}},
            "hash": {"url": "$baseurl/SHA256SUMS.txt"},
        },
    }, indent=4) + "\n"


def winget(version, sha, base):
    def doc(kind, body):
        return (f"# yaml-language-server: $schema=https://aka.ms/winget-manifest.{kind}.{WINGET_SCHEMA}.schema.json\n\n"
                f"PackageIdentifier: {WINGET_ID}\nPackageVersion: {version}\n{body}"
                f"ManifestType: {kind}\nManifestVersion: {WINGET_SCHEMA}\n")
    return {
        f"{WINGET_ID}.yaml": doc("version", "DefaultLocale: en-US\n"),
        f"{WINGET_ID}.installer.yaml": doc("installer", f"""Platform:
- Windows.Desktop
MinimumOSVersion: 10.0.17763.0
InstallerType: nullsoft
Scope: user
UpgradeBehavior: install
ProductCode: NineDeckNineDeck
ReleaseDate: {datetime.date.today().isoformat()}
Dependencies:
  PackageDependencies:
  - PackageIdentifier: Microsoft.EdgeWebView2Runtime
Installers:
- Architecture: x64
  InstallerUrl: {base}/{SETUP}
  InstallerSha256: {sha.upper()}
"""),
        f"{WINGET_ID}.locale.en-US.yaml": doc("defaultLocale", f"""PackageLocale: en-US
Publisher: NineDeck
PublisherUrl: {SITE}
PublisherSupportUrl: {REPO}/issues
PackageName: NineDeck
PackageUrl: {SITE}
License: MIT
LicenseUrl: {REPO}/blob/main/LICENSE
ShortDescription: {DESC}.
Description: Keypad keys 1-9 open apps and websites, control media, type text or run multi-step workflows. Profiles, global hotkeys and a small deck that floats on the screen edge.
Moniker: ninedeck
Tags:
- keyboard
- macro
- numpad
- productivity
- shortcuts
ReleaseNotesUrl: {REPO}/releases/tag/v{version}
"""),
    }


def render(version, dist, out, base):
    base = base or f"{REPO}/releases/download/v{version}"
    sums = {n: hashlib.sha256((dist / n).read_bytes()).hexdigest() for n in (EXE, SETUP, MAC)}
    (dist / "SHA256SUMS.txt").write_bytes("".join(f"{h}  {n}\n" for n, h in sums.items()).encode())
    # The cask keeps #{version} in its URL, as Homebrew's style expects.
    mac_url = f"{base}/{MAC}".replace(f"v{version}", "v#{version}")
    files = {
        "Casks/ninedeck.rb": cask(version, sums[MAC], mac_url),
        "bucket/ninedeck.json": scoop(version, sums[EXE], base),
        **{f"packaging/winget/{n}": t for n, t in winget(version, sums[SETUP], base).items()},
    }
    for name, text in files.items():
        path = out / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(text.encode())
        print("wrote", name)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("check").add_argument("version")
    r = sub.add_parser("render")
    r.add_argument("version")
    r.add_argument("--dist", type=pathlib.Path, default=ROOT / "dist")
    r.add_argument("--out", type=pathlib.Path, default=ROOT)
    r.add_argument("--base-url", help="download location, for testing with local files")
    a = ap.parse_args()
    if not re.fullmatch(r"\d+\.\d+\.\d+", a.version):
        sys.exit(f"version must look like 1.2.3, got {a.version!r}")
    check(a.version) if a.cmd == "check" else render(a.version, a.dist, a.out, a.base_url)


if __name__ == "__main__":
    main()
