#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UPSTREAM="$ROOT/third_party/home-deck"

if [[ ! -f "$UPSTREAM/gradlew" ]]; then
  echo "Home Deck submodule is missing. Run: git submodule update --init --recursive"
  exit 1
fi

python3 - "$UPSTREAM" "$ROOT" <<'PY'
from pathlib import Path
import sys

upstream = Path(sys.argv[1])
root = Path(sys.argv[2])

strings = upstream / "app/src/main/res/values/strings.xml"
text = strings.read_text(encoding="utf-8")
text = text.replace("<string name=\"app_name\">Home Deck</string>",
                    "<string name=\"app_name\">Cineglint</string>")
text = text.replace("Home Deck music bar", "Cineglint music bar")
text = text.replace("Home Deck Home button", "Cineglint Home button")
text = text.replace("open Home Deck", "open Cineglint")
strings.write_text(text, encoding="utf-8")

page = upstream / "app/src/main/assets/www/index.html"
text = page.read_text(encoding="utf-8")
text = text.replace("api.github.com/repos/glidiandev/home-deck/releases/latest",
                    "api.github.com/repos/SelfBot2004/Personal-TV-Launcher/releases/latest")
text = text.replace("glidian.dev/home-deck", "github.com/SelfBot2004/Personal-TV-Launcher")
text = text.replace("glidian.dev", "CINEGLINT")
text = text.replace("Home Deck", "Cineglint")
link = '<link rel="stylesheet" href="halation.css">' + chr(10)
if "halation.css" not in text:
    text = text.replace("</head>", link + "</head>", 1)
page.write_text(text, encoding="utf-8")

catalogue = root / "halation/catalog/wallhaven-catalog.json"
destination = upstream / "app/src/main/assets/www/halation/wallhaven-catalog.json"
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_bytes(catalogue.read_bytes())
PY

cat > "$UPSTREAM/app/src/main/assets/www/halation.css" <<'CSS'
/* Cineglint visual layer. Home Deck's native focus system and D-pad geometry remain intact. */
:root {
  --acc: #5ef6ff;
  --acc-rgb: 94, 246, 255;
  --acc-dim: #56a3a2;
}
.brand__mark {
  letter-spacing: .075em;
  text-shadow: 0 0 18px rgba(94, 246, 255, .22);
}
CSS

chmod +x "$UPSTREAM/gradlew"
cd "$UPSTREAM"
./gradlew --no-daemon :app:assembleDebug
