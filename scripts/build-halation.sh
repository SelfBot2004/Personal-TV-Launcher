#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
UPSTREAM="$ROOT/third_party/home-deck"

if [[ ! -f "$UPSTREAM/gradlew" ]]; then
  echo "Home Deck submodule is missing. Run: git submodule update --init --recursive"
  exit 1
fi

# Fail before touching the submodule if the catalogue is malformed or has drifted.
python3 "$ROOT/scripts/validate-catalog.py"

python3 - "$UPSTREAM" "$ROOT" <<'PY'
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

upstream = Path(sys.argv[1])
root = Path(sys.argv[2])

strings = upstream / "app/src/main/res/values/strings.xml"
text = strings.read_text(encoding="utf-8")
string_replacements = {
    '<string name="app_name">Home Deck</string>': '<string name="app_name">Veylora</string>',
    "Home Deck music bar": "Veylora music bar",
    "Home Deck Home button": "Veylora Home button",
    "open Home Deck": "open Veylora",
}
for old, new in string_replacements.items():
    if old in text:
        text = text.replace(old, new)
    elif new not in text:
        raise SystemExit(f"Expected upstream branding text not found: {old}")
strings.write_text(text, encoding="utf-8")
ET.parse(strings)  # Catch malformed XML before Gradle does.

# Apply Veylora's TV banner/icon without modifying the pinned upstream submodule.
tv_manifest = upstream / "app/src/main/AndroidManifest.xml"
tree = ET.parse(tv_manifest)
application = tree.getroot().find("application")
if application is None:
    raise SystemExit("Home Deck manifest has no application element")
android_ns = "{http://schemas.android.com/apk/res/android}"
application.set(android_ns + "icon", "@drawable/veylora_tv_banner")
application.set(android_ns + "banner", "@drawable/veylora_tv_banner")
tree.write(tv_manifest, encoding="utf-8", xml_declaration=True)

tv_icon = upstream / "app/src/main/res/drawable/veylora_tv_banner.xml"
tv_icon.parent.mkdir(parents=True, exist_ok=True)
tv_icon.write_bytes((root / "app/src/main/res/drawable/veylora_tv_banner.xml").read_bytes())

page = upstream / "app/src/main/assets/www/index.html"
text = page.read_text(encoding="utf-8")
page_replacements = {
    "api.github.com/repos/glidiandev/home-deck/releases/latest":
        "api.github.com/repos/SelfBot2004/Personal-TV-Launcher/releases/latest",
    "glidian.dev/home-deck": "github.com/SelfBot2004/Personal-TV-Launcher",
    "glidian.dev": "VEYLORA",
    "Home Deck": "Veylora",
}
for old, new in page_replacements.items():
    if old in text:
        text = text.replace(old, new)
    elif new not in text:
        raise SystemExit(f"Expected upstream page text not found: {old}")
link = '<link rel="stylesheet" href="halation.css">' + chr(10)
if "halation.css" not in text:
    text = text.replace("</head>", link + "</head>", 1)
script = '<script src="wallhaven.js"></script>' + chr(10)
if "wallhaven.js" not in text:
    text = text.replace('<script src="saver.js"></script>', '<script src="saver.js"></script>' + chr(10) + script, 1)
start_call = '  window.WallhavenBackground?.start();'
if start_call not in text:
    text = text.replace('  TV.start();', '  TV.start();' + chr(10) + start_call, 1)
page.write_text(text, encoding="utf-8")

catalogue = root / "halation/catalog/wallhaven-catalog.json"
destination = upstream / "app/src/main/assets/www/halation/wallhaven-catalog.json"
destination.parent.mkdir(parents=True, exist_ok=True)
destination.write_bytes(catalogue.read_bytes())

engine = root / "halation/wallhaven.js"
(upstream / "app/src/main/assets/www/wallhaven.js").write_bytes(engine.read_bytes())
PY

cat > "$UPSTREAM/app/src/main/assets/www/halation.css" <<'CSS'
/* Veylora visual layer. Home Deck's native focus system and D-pad geometry remain intact. */
:root {
  --acc: #5ef6ff;
  --acc-rgb: 94, 246, 255;
  --acc-dim: #56a3a2;
}
.brand__mark {
  letter-spacing: .075em;
  text-shadow: 0 0 18px rgba(94, 246, 255, .22);
}
.wallhaven-layer {
  position: absolute;
  inset: 0;
  z-index: -1;
  opacity: 0;
  pointer-events: none;
  background-color: #07090f;
  background-position: center;
  background-repeat: no-repeat;
  background-size: cover;
  transition: opacity 1100ms ease;
  will-change: opacity;
}
.wallhaven-layer.is-visible { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .wallhaven-layer { transition: none; }
}
CSS

chmod +x "$UPSTREAM/gradlew"
cd "$UPSTREAM"
./gradlew --no-daemon :app:assembleDebug
