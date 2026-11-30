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
import re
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

# Treat every value crossing the JavaScript bridge as untrusted.
def replace_bridge_once(old, new, label):
    global bridge_text
    if old not in bridge_text:
        raise SystemExit("Bridge security patch anchor changed: " + label)
    bridge_text = bridge_text.replace(old, new, 1)

replace_bridge_once(
    """    public boolean launch(String pkg) {
        PackageManager pm = context.getPackageManager();""",
    """    public boolean launch(String pkg) {
        if (!isLaunchablePackage(pkg)) return false;
        PackageManager pm = context.getPackageManager();""",
    "launch package validation")
replace_bridge_once(
    """    public String appInfo(String pkg) {
        JSONObject o = new JSONObject();""",
    """    public String appInfo(String pkg) {
        JSONObject o = new JSONObject();
        if (!isLaunchablePackage(pkg)) { put(o, "missing", true); return o.toString(); }""",
    "app info package validation")
replace_bridge_once(
    """    public boolean uninstall(String pkg) {
        try {""",
    """    public boolean uninstall(String pkg) {
        if (!isUserLaunchablePackage(pkg) || pkg.equals(context.getPackageName())) return false;
        try {""",
    "uninstall package validation")
replace_bridge_once(
    """            context.startActivity(new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + pkg))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (ActivityNotFoundException e) {""",
    """            context.startActivity(new Intent(Intent.ACTION_DELETE, Uri.parse("package:" + pkg))
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {""",
    "uninstall exception handling")
replace_bridge_once(
    """    byte[] iconPng(String pkg) {
        PackageManager pm = context.getPackageManager();""",
    """    byte[] iconPng(String pkg) {
        if (!isLaunchablePackage(pkg)) return null;
        PackageManager pm = context.getPackageManager();""",
    "icon package validation")
replace_bridge_once(
    """    public boolean switchInput(String id) {
        Uri uri =""",
    """    public boolean switchInput(String id) {
        if (!isHdmiInput(id)) return false;
        Uri uri =""",
    "HDMI input validation")
replace_bridge_once(
    """            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null) return false;""",
    """            if (!"https".equalsIgnoreCase(uri.getScheme()) || host == null
                    || uri.getUserInfo() != null || (uri.getPort() != -1 && uri.getPort() != 443)) return false;""",
    "external URL validation")
replace_bridge_once(
    """        String key = value == null ? "" : value.trim();""",
    """        String key = value == null ? "" : value.trim();
        if (key.length() > 256) return false;
        for (int i = 0; i < key.length(); i++) if (Character.isISOControl(key.charAt(i))) return false;""",
    "API key size validation")

helper_methods = """
    private boolean isLaunchablePackage(String pkg) {
        if (pkg == null || pkg.length() > 255 || pkg.indexOf('.') <= 0 || pkg.endsWith(".")) return false;
        boolean segmentStart = true;
        for (int i = 0; i < pkg.length(); i++) {
            char c = pkg.charAt(i);
            if (c == '.') {
                if (segmentStart) return false;
                segmentStart = true;
            } else {
                boolean letter = (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z');
                boolean digit = c >= '0' && c <= '9';
                if (!(letter || digit || c == '_')) return false;
                if (segmentStart && !letter) return false;
                segmentStart = false;
            }
        }
        if (segmentStart) return false;
        PackageManager pm = context.getPackageManager();
        return pm.getLeanbackLaunchIntentForPackage(pkg) != null || pm.getLaunchIntentForPackage(pkg) != null;
    }

    private boolean isUserLaunchablePackage(String pkg) {
        if (!isLaunchablePackage(pkg)) return false;
        try {
            ApplicationInfo info = context.getPackageManager().getApplicationInfo(pkg, 0);
            return (info.flags & ApplicationInfo.FLAG_SYSTEM) == 0;
        } catch (PackageManager.NameNotFoundException ignored) {
            return false;
        }
    }

    private boolean isHdmiInput(String id) {
        if (id == null || id.isEmpty() || id.length() > 512) return false;
        TvInputManager manager = context.getSystemService(TvInputManager.class);
        if (manager == null) return false;
        try {
            for (TvInputInfo input : manager.getTvInputList()) {
                if (id.equals(input.getId()) && input.isPassthroughInput()
                        && input.getType() == TvInputInfo.TYPE_HDMI) return true;
            }
        } catch (RuntimeException ignored) {}
        return false;
    }

"""
if "private boolean isUserLaunchablePackage(" not in bridge_text:
    helper_anchor = "    // ---------------------------------------------------------------- helpers\n"
    if helper_anchor not in bridge_text:
        raise SystemExit("Bridge helper insertion anchor changed")
    bridge_text = bridge_text.replace(helper_anchor, helper_methods + helper_anchor, 1)

bridge.write_text(bridge_text, encoding="utf-8")

# Forward Android TV's four coloured remote keys explicitly to the WebView.
home_activity = upstream / "app/src/main/java/dev/glidian/homedeck/HomeActivity.java"
activity_text = home_activity.read_text(encoding="utf-8")
menu_case = '''            case KeyEvent.KEYCODE_MENU:
                key = "ContextMenu";
                break;
'''
colour_cases = '''            case KeyEvent.KEYCODE_PROG_RED:
                key = "ColorF0Red";
                break;
            case KeyEvent.KEYCODE_PROG_GREEN:
                key = "ColorF1Green";
                break;
            case KeyEvent.KEYCODE_PROG_YELLOW:
                key = "ColorF2Yellow";
                break;
            case KeyEvent.KEYCODE_PROG_BLUE:
                key = "ColorF3Blue";
                break;
'''
if "KeyEvent.KEYCODE_PROG_RED" not in activity_text:
    if menu_case not in activity_text:
        raise SystemExit("HomeActivity remote-key switch anchor changed")
    activity_text = activity_text.replace(menu_case, menu_case + colour_cases, 1)
key_event_anchor = ''',repeat:" + (e.getRepeatCount() > 0) + ",bubbles:true,cancelable:true}))", null);'''
key_event_replacement = ''',keyCode:" + e.getKeyCode() + ",which:" + e.getKeyCode()
                        + ",repeat:" + (e.getRepeatCount() > 0) + ",bubbles:true,cancelable:true}))", null);'''
if "keyCode:" not in activity_text:
    if key_event_anchor not in activity_text:
        raise SystemExit("HomeActivity KeyboardEvent anchor changed")
    activity_text = activity_text.replace(key_event_anchor, key_event_replacement, 1)

# Harden the local WebView: no file/content access, mixed content, popups or unapproved remote hosts.
activity_text = activity_text.replace(
    """        s.setAllowContentAccess(false);
        s.setSupportZoom(false);""",
    """        s.setAllowContentAccess(false);
        s.setAllowFileAccessFromFileURLs(false);
        s.setAllowUniversalAccessFromFileURLs(false);
        s.setJavaScriptCanOpenWindowsAutomatically(false);
        s.setSupportMultipleWindows(false);
        s.setGeolocationEnabled(false);
        s.setSafeBrowsingEnabled(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);""",
    1)
old_request = """            if (HOST.equals(u.getHost()) && path != null && path.startsWith("/native/icon/")) {
                byte[] png = bridge.iconPng(path.substring("/native/icon/".length()));
                return png != null ? new WebResourceResponse("image/png", null, new ByteArrayInputStream(png)) : notFound();
            }
            return asset(HomeActivity.this, u);"""
new_request = """            if (HOST.equals(u.getHost())) {
                if (path != null && path.startsWith("/native/icon/")) {
                    byte[] png = bridge.iconPng(path.substring("/native/icon/".length()));
                    return png != null ? new WebResourceResponse("image/png", null, new ByteArrayInputStream(png)) : notFound();
                }
                return asset(HomeActivity.this, u);
            }
            if ("https".equalsIgnoreCase(u.getScheme()) && isAllowedNetworkHost(u.getHost())) return null;
            return notFound();"""
if old_request not in activity_text:
    raise SystemExit("HomeActivity request interception anchor changed")
activity_text = activity_text.replace(old_request, new_request, 1)
host_guard = """
    private static boolean isAllowedNetworkHost(String host) {
        if (host == null) return false;
        switch (host.toLowerCase(Locale.ROOT)) {
            case "wallhaven.cc":
            case "w.wallhaven.cc":
            case "api.open-meteo.com":
            case "geocoding-api.open-meteo.com":
            case "api.github.com":
                return true;
            default:
                return false;
        }
    }

"""
if "private static boolean isAllowedNetworkHost(" not in activity_text:
    activity_anchor = "    /** Serves the page's files and the apps' icons."
    if activity_anchor not in activity_text:
        raise SystemExit("HomeActivity host-guard insertion anchor changed")
    activity_text = activity_text.replace(activity_anchor, host_guard + activity_anchor, 1)
home_activity.write_text(activity_text, encoding="utf-8")


# Apply Veylora's TV banner/icon without modifying the pinned upstream submodule.
tv_manifest = upstream / "app/src/main/AndroidManifest.xml"
tree = ET.parse(tv_manifest)
application = tree.getroot().find("application")
if application is None:
    raise SystemExit("Home Deck manifest has no application element")
android_ns = "{http://schemas.android.com/apk/res/android}"
application.set(android_ns + "icon", "@drawable/veylora_tv_banner")
application.set(android_ns + "banner", "@drawable/veylora_tv_banner")
application.set(android_ns + "usesCleartextTraffic", "false")
tree.write(tv_manifest, encoding="utf-8", xml_declaration=True)

tv_icon = upstream / "app/src/main/res/drawable/veylora_tv_banner.xml"
tv_icon.parent.mkdir(parents=True, exist_ok=True)
tv_icon.write_bytes((root / "halation/veylora-tv-banner.xml").read_bytes())

page = upstream / "app/src/main/assets/www/index.html"
text = page.read_text(encoding="utf-8")

# Escape HDMI input IDs before placing them into HTML attributes; the TV/CEC names are external device data.
for old, new in {
    'data-port="${p.id}"': 'data-port="${esc(p.id)}"',
    'data-port="${LIVE.p.id}"': 'data-port="${esc(LIVE.p.id)}"',
}.items():
    if old in text:
        text = text.replace(old, new)
    elif new not in text:
        raise SystemExit("Expected HDMI attribute escape point not found: " + old)


csp = """<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; script-src-attr 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' https://wallhaven.cc https://w.wallhaven.cc data: blob:; connect-src 'self' https://wallhaven.cc https://api.open-meteo.com https://geocoding-api.open-meteo.com https://api.github.com; font-src 'self' data:; object-src 'none'; frame-src 'none'; child-src 'none'; base-uri 'none'; form-action 'none'">"""
if "Content-Security-Policy" not in text:
    text = text.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n' + csp, 1)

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

# Escape both quote styles and restrict initials generated from installed-app labels.
old_esc = """const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));"""
new_esc = """const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));"""
if old_esc in text:
    text = text.replace(old_esc, new_esc, 1)
elif new_esc not in text:
    raise SystemExit("Expected HTML escape helper not found")
backslash = chr(92)
old_initials = "const initials = n => n.split(/" + backslash + "s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();"
new_initials = "const initials = n => n.split(/" + backslash + "s+/).map(w => w[0]).join('').replace(/[^A-Z0-9]/gi, '').slice(0, 2).toUpperCase() || '?';"
if old_initials in text:
    text = text.replace(old_initials, new_initials, 1)
elif new_initials not in text:
    raise SystemExit("Expected app initials helper not found")

# Move both inline scripts into bundled same-origin files so CSP can forbid inline JavaScript.
inline_script_count = 0
def externalise_inline_script(match):
    global inline_script_count
    attrs, source = match.group(1), match.group(2)
    if re.search(r"\bsrc\s*=", attrs, re.IGNORECASE) or not source.strip():
        return match.group(0)
    inline_script_count += 1
    filename = f"veylora-inline-{inline_script_count}.js"
    target = upstream / "app/src/main/assets/www" / filename
    target.write_text(source, encoding="utf-8")
    return f'<script src="{filename}"></script>'

text = re.sub(r"<script\b([^>]*)>([\s\S]*?)</script\s*>", externalise_inline_script, text, flags=re.IGNORECASE)
if inline_script_count != 2:
    raise SystemExit(f"Expected 2 inline scripts to externalise, found {inline_script_count}")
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

# The checked-in Veylora CSS files above are the sole source of truth.

chmod +x "$UPSTREAM/gradlew"
cd "$UPSTREAM"
./gradlew --no-daemon :app:assembleDebug
