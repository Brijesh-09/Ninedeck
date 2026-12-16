cask "numdeck" do
  version "1.0.0"
  sha256 "63319f6e9c58613194db7950265cdeab9a58be35677790732bba0ec38010b031"

  url "https://github.com/Brijesh-09/Numdeck/releases/download/v#{version}/NumDeck-macOS.zip"
  name "NumDeck"
  desc "Turn the numeric keypad into a shortcut deck"
  homepage "https://brijesh-09.github.io/Numdeck/"

  depends_on :macos

  app "NumDeck.app"

  uninstall quit: "app.numdeck"

  zap launchctl: "app.numdeck.launcher",
      trash:     [
        "~/Library/Application Support/NumDeck",
        "~/Library/LaunchAgents/app.numdeck.launcher.plist",
      ]

  caveats <<~EOS
    NumDeck is not notarized by Apple yet, so macOS blocks the first launch.
    Open it once, then choose "Open Anyway" in
      System Settings > Privacy & Security

    The keypad needs NumDeck switched on under
      System Settings > Privacy & Security > Accessibility
    After an upgrade, remove NumDeck from that list and add it again.
  EOS
end
