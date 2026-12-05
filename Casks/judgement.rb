cask "judgement" do
  version "2.0.0"
  sha256 "703d1cd22a80ed6337df7f5e56ca58a59cf2469428feaa67390b61307b830f74"

  url "https://github.com/jordanpapaleo/judgement/releases/download/v#{version}/Judgement_#{version}_aarch64.dmg"
  name "Judgement"
  desc "Menu-bar store of engineering guidance for coding agents"
  homepage "https://github.com/jordanpapaleo/judgement"

  depends_on macos: :big_sur
  app "Judgement.app"
  binary "#{appdir}/Judgement.app/Contents/MacOS/judgement-cli", target: "judgement"
end
