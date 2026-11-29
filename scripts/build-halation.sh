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

# Give Veylora its own install identity while retaining Home Deck's Java namespace.
gradle = upstream / "app/build.gradle"
gradle_text = gradle.read_text(encoding="utf-8")
old_id = "applicationId 'dev.glidian.homedeck'"
new_id = "applicationId 'com.ollysharp.veylora.tv'"
if old_id in gradle_text:
    gradle_text = gradle_text.replace(old_id, new_id)
elif new_id not in gradle_text:
    raise SystemExit("Could not find Home Deck applicationId to rebrand")
gradle_text = gradle_text.replace("versionCode 4", "versionCode 1")
gradle_text = gradle_text.replace("versionName '0.3'", "versionName '0.1.0'")
gradle.write_text(gradle_text, encoding="utf-8")

# Store the Wallhaven credential encrypted with an Android Keystore AES-GCM key.
bridge = upstream / "app/src/main/java/dev/glidian/homedeck/Bridge.java"
bridge_text = bridge.read_text(encoding="utf-8")
imports = """import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
"""
import_anchor = "import android.webkit.JavascriptInterface;\n"
if "android.security.keystore.KeyGenParameterSpec" not in bridge_text:
    if import_anchor not in bridge_text:
        raise SystemExit("Bridge import anchor changed")
    bridge_text = bridge_text.replace(import_anchor, import_anchor + imports, 1)
secure_methods = """
    // ---------------------------------------------------------------- Veylora secure wallpaper credential
    private static final String WALLHAVEN_PREFS = "veylora_wallhaven_secure";
    private static final String WALLHAVEN_ALIAS = "veylora_wallhaven_aes";

    private SecretKey wallhavenSecretKey() throws Exception {
        KeyStore store = KeyStore.getInstance("AndroidKeyStore");
        store.load(null);
        if (store.containsAlias(WALLHAVEN_ALIAS)) {
            return ((KeyStore.SecretKeyEntry) store.getEntry(WALLHAVEN_ALIAS, null)).getSecretKey();
        }
        KeyGenerator generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        generator.init(new KeyGenParameterSpec.Builder(WALLHAVEN_ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build());
        return generator.generateKey();
    }

    @JavascriptInterface
    public String wallhavenApiKey() {
        try {
            String stored = context.getSharedPreferences(WALLHAVEN_PREFS, Context.MODE_PRIVATE)
                    .getString("ciphertext", "");
            if (stored.isEmpty()) return "";
            byte[] packed = Base64.decode(stored, Base64.NO_WRAP);
            if (packed.length <= 12) return "";
            byte[] iv = Arrays.copyOfRange(packed, 0, 12);
            byte[] ciphertext = Arrays.copyOfRange(packed, 12, packed.length);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.DECRYPT_MODE, wallhavenSecretKey(), new GCMParameterSpec(128, iv));
            return new String(cipher.doFinal(ciphertext), StandardCharsets.UTF_8);
        } catch (Exception ignored) {
            return "";
        }
    }

    @JavascriptInterface
    public boolean setWallhavenApiKey(String value) {
        String key = value == null ? "" : value.trim();
        android.content.SharedPreferences prefs =
                context.getSharedPreferences(WALLHAVEN_PREFS, Context.MODE_PRIVATE);
        if (key.isEmpty()) {
            prefs.edit().remove("ciphertext").commit();
            try {
                KeyStore store = KeyStore.getInstance("AndroidKeyStore");
                store.load(null);
                if (store.containsAlias(WALLHAVEN_ALIAS)) store.deleteEntry(WALLHAVEN_ALIAS);
            } catch (Exception ignored) {}
            return true;
        }
        try {
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, wallhavenSecretKey());
            byte[] iv = cipher.getIV();
            byte[] encrypted = cipher.doFinal(key.getBytes(StandardCharsets.UTF_8));
            byte[] packed = new byte[iv.length + encrypted.length];
            System.arraycopy(iv, 0, packed, 0, iv.length);
            System.arraycopy(encrypted, 0, packed, iv.length, encrypted.length);
            return prefs.edit().putString("ciphertext", Base64.encodeToString(packed, Base64.NO_WRAP)).commit();
        } catch (Exception ignored) {
            return false;
        }
    }

"""
method_anchor = "    // ---------------------------------------------------------------- apps\n"
if "public String wallhavenApiKey()" not in bridge_text:
    if method_anchor not in bridge_text:
        raise SystemExit("Bridge method anchor changed")
    bridge_text = bridge_text.replace(method_anchor, secure_methods + method_anchor, 1)

device_marker = '        put(o, "name", name != null ? name : android.os.Build.MODEL);\n'
device_add = '''        put(o, "manufacturer", android.os.Build.MANUFACTURER);
        put(o, "model", android.os.Build.MODEL);
        put(o, "androidVersion", android.os.Build.VERSION.RELEASE);
        put(o, "sdk", android.os.Build.VERSION.SDK_INT);
'''
if 'put(o, "androidVersion", android.os.Build.VERSION.RELEASE);' not in bridge_text:
    if device_marker not in bridge_text:
        raise SystemExit("Home Deck device bridge anchor changed")
    bridge_text = bridge_text.replace(device_marker, device_marker + device_add, 1)

external_method = """
    // Opens only verified public information sources used by the Local Hub.
    @JavascriptInterface
    public boolean openExternalUrl(String value) {
        try {
            Uri uri = Uri.parse(value);
            String host = uri.getHost();
            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null) return false;
            Set<String> allowed = new HashSet<>(Arrays.asList(
                    "www.northlincs.gov.uk", "northlincs.gov.uk",
                    "northlincsbus.r2p.com", "www.traveline.info", "traveline.info",
                    "hornsbytravel.co.uk", "www.hornsbytravel.co.uk"));
            if (!allowed.contains(host.toLowerCase(Locale.ROOT))) return false;
            Intent intent = new Intent(Intent.ACTION_VIEW, uri);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            context.startActivity(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException | IllegalArgumentException ignored) {
            return false;
        }
    }

"""
if "public boolean openExternalUrl(" not in bridge_text:
    bridge_text = bridge_text.replace("    // ---------------------------------------------------------------- apps\n", external_method + "    // ---------------------------------------------------------------- apps\n", 1)
bridge.write_text(bridge_text, encoding="utf-8")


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
tv_icon.write_bytes((root / "halation/veylora-tv-banner.xml").read_bytes())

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
feature_style = '<link rel="stylesheet" href="veylora-features.css">' + chr(10)
if "veylora-features.css" not in text:
    text = text.replace("</head>", feature_style + "</head>", 1)
script = '<script src="wallhaven.js"></script>' + chr(10)
if "wallhaven.js" not in text:
    text = text.replace('<script src="saver.js"></script>', '<script src="saver.js"></script>' + chr(10) + script, 1)
feature_script = '<script src="veylora-features.js"></script>' + chr(10)
if "veylora-features.js" not in text:
    text = text.replace("</body>", feature_script + "</body>", 1)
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
features = root / "halation/veylora-features.js"
(upstream / "app/src/main/assets/www/veylora-features.js").write_bytes(features.read_bytes())
native = root / "halation/native.js"
(upstream / "app/src/main/assets/www/native.js").write_bytes(native.read_bytes())
PY

# Apply the Veylora TV visual assets.
cp "$ROOT/halation/veylora-features.css" "$UPSTREAM/app/src/main/assets/www/veylora-features.css"
cp "$ROOT/halation/veylora-home.css" "$UPSTREAM/app/src/main/assets/www/halation.css"

cat > "$UPSTREAM/app/src/main/assets/www/veylora-features.css" <<'CSS'
/* Veylora's additional library and controls panel */
.vpanel{position:fixed;inset:0;z-index:1000;color:#eef4f7;font-family:inherit}
.vpanel[hidden]{display:none}
.vpanel__shade{position:absolute;inset:0;background:rgba(2,5,10,.84);backdrop-filter:blur(12px)}
.vpanel__box{position:absolute;inset:6% 7%;padding:34px 42px;background:linear-gradient(145deg,#111c29f5,#080d16f8);border:1px solid #5ef6ff42;box-shadow:0 25px 90px #000b;display:flex;flex-direction:column;min-height:0}
.vpanel__head{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #ffffff20;padding-bottom:22px}
.vpanel__eyebrow,.vp-kind,.vpanel footer{font:12px/1.4 monospace;letter-spacing:.16em;color:#5ef6ff}
.vpanel__head h2{font-size:38px;letter-spacing:.02em;margin:8px 0 0;color:#f4f8fb}
.vp-close,.vp-tabs button,.vp-filter button,.vp-item button{background:#142331;border:1px solid #ffffff24;color:#dce8ed;padding:12px 18px;font:600 14px/1.2 inherit;letter-spacing:.08em}
.vp-tabs{display:flex;gap:10px;padding:18px 0}
.vp-tabs button.on,.vp-filter button.on{border-color:#5ef6ff;color:#5ef6ff;background:#5ef6ff15}
.vp-search{display:flex;align-items:center;gap:18px;padding-bottom:18px}
.vp-search input{flex:1;min-width:0;background:#080e17;border:1px solid #ffffff30;color:white;padding:16px 18px;font:20px inherit;outline:none}
.vp-filter{display:flex;gap:8px}
.vp-content{overflow:auto;min-height:0;flex:1}
.vp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;padding:4px}
.vp-item{min-height:132px;padding:18px;background:linear-gradient(145deg,#172637,#0d1520);border:1px solid #ffffff18;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.vp-item strong{font-size:21px;line-height:1.2;flex:1}
.vp-item button{margin-top:auto}
.vp-item .vp-kind{font-size:10px;color:#8aa1ad}
.vp-empty,.vp-note{color:#9baebb;font-size:17px;line-height:1.5}
.vp-controls .vp-item{min-height:165px}
.vpanel footer{display:flex;justify-content:space-between;padding-top:18px;margin-top:12px;border-top:1px solid #ffffff20;font-size:10px;color:#8ca0ad}
.vpanel button.vp-focus,.vpanel input.vp-focus{outline:3px solid #5ef6ff;outline-offset:3px;box-shadow:0 0 22px #5ef6ff40}
@media(max-width:1100px){.vpanel__box{inset:3%;padding:22px}.vp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.vp-tabs{flex-wrap:wrap}}
CSS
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

/* Phase 2: sharp, artwork-led home screen. Keep the image clear and use only restrained shading. */
.wallhaven-layer { filter: none; }
.wallhaven-layer.is-visible { opacity: 1; }

/* Phase 3: consistent app artwork with restrained rounded corners and clear remote focus. */
.tiles--apps { column-gap: 18px; row-gap: 18px; }
.art { border-radius: 18px; }
.art img {
  border-radius: 18px;
  object-fit: contain;
  background: rgba(8, 12, 19, .32);
  outline: 1px solid rgba(255, 255, 255, .10);
  outline-offset: -1px;
}
.art.is-focus img {
  opacity: 1;
  filter: drop-shadow(0 0 16px rgba(94, 246, 255, .30));
}
CSS

# Replace legacy inline CSS with the checked-in shared Veylora styles.
cp "$ROOT/halation/veylora-features.css" "$UPSTREAM/app/src/main/assets/www/veylora-features.css"
cp "$ROOT/halation/veylora-home.css" "$UPSTREAM/app/src/main/assets/www/halation.css"

chmod +x "$UPSTREAM/gradlew"
cd "$UPSTREAM"
./gradlew --no-daemon :app:assembleDebug
