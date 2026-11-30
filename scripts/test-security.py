from pathlib import Path

root = Path(__file__).resolve().parents[1]
build = (root / "scripts/build-halation.sh").read_text(encoding="utf-8")
workflow = (root / ".github/workflows/halation-build.yml").read_text(encoding="utf-8")
wallpaper = (root / "halation/wallhaven.js").read_text(encoding="utf-8")
# The submodule source is intentionally not checked out by this standalone test;
# the build script itself applies these hardening controls and fails on anchor drift.
checks = [
    "AndroidKeyStore", "AES/GCM/NoPadding",
    "isLaunchablePackage(pkg)", "isUserLaunchablePackage(pkg)", "isHdmiInput(id)", "boolean letter = (c >= ",
    "uri.getUserInfo() != null", "key.length() > 256",
    "setAllowContentAccess(false)",
    "setAllowFileAccessFromFileURLs(false)", "setAllowUniversalAccessFromFileURLs(false)",
    "setSafeBrowsingEnabled(true)", "WebSettings.MIXED_CONTENT_NEVER_ALLOW",
    "inline_script_count != 2", "script-src 'self'; script-src-attr 'none';",
    "isAllowedNetworkHost", "Content-Security-Policy",
    "usesCleartextTraffic", "api.open-meteo.com", "w.wallhaven.cc",
    'data-port="${esc(p.id)}"', 'data-port="${esc(LIVE.p.id)}"',
    "&#39;", "replace(/[^A-Z0-9]/gi",
]
missing = [item for item in checks if item not in build]
if missing:
    raise SystemExit("Missing TV security hardening: " + ", ".join(missing))
wallpaper_checks = [
    "WALLHAVEN_ENDPOINT = 'https://wallhaven.cc/api/v1/search'",
    "fetch(WALLHAVEN_ENDPOINT + '?'",
    "function safeImageUrl(value)",
    "raw.includes('<')",
    "catalogue.endpoint !== WALLHAVEN_ENDPOINT",
]
missing_wallpaper = [item for item in wallpaper_checks if item not in wallpaper]
if missing_wallpaper:
    raise SystemExit("Missing wallpaper URL protections: " + ", ".join(missing_wallpaper))
if "persist-credentials: false" not in workflow or "permissions:" not in workflow or "contents: read" not in workflow:
    raise SystemExit("TV CI permissions/checkout hardening missing")
for line in workflow.splitlines():
    if "uses:" in line and "@" in line:
        ref = line.rsplit("@", 1)[1].strip()
        if len(ref) != 40 or any(c not in "0123456789abcdef" for c in ref.lower()):
            raise SystemExit("CI action is not pinned to a full commit SHA: " + line.strip())
import re

secret_patterns = [
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"github_pat_[A-Za-z0-9_]{20,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"AIza[0-9A-Za-z_-]{35}"),
    re.compile(r"xox[baprs]-[A-Za-z0-9-]{20,}"),
    re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----"),
    re.compile(r"""(?:api[_-]?key|access[_-]?token|client[_-]?secret)\s*[:=]\s*[\'"][A-Za-z0-9_./+-]{24,}[\'"]""", re.IGNORECASE),
]
text_extensions = {".kt", ".java", ".js", ".json", ".xml", ".gradle", ".kts", ".properties", ".yml", ".yaml", ".sh", ".py", ".md", ".txt"}
for file in root.rglob("*"):
    if not file.is_file() or file.suffix.lower() not in text_extensions or ".git" in file.parts:
        continue
    try:
        source = file.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        continue
    for secret_pattern in secret_patterns:
        if secret_pattern.search(source):
            raise SystemExit("Possible hard-coded credential found in " + str(file.relative_to(root)))

print("TV security configuration checks passed.")
