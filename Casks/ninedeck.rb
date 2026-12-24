cask "ninedeck" do
  version "1.1.0"
  sha256 "f83499ef3a5bc19d2f5d8ce45a128c80323d4ac41a2992bebec2484f5114dcef"

  url "https://github.com/Brijesh-09/NineDeck/releases/download/v#{version}/NineDeck-macOS.zip"
  name "NineDeck"
  desc "Turn the numeric keypad into a shortcut deck"
  homepage "https://ninedeck.vercel.app/"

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
