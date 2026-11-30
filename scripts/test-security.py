from pathlib import Path

root = Path(__file__).resolve().parents[1]
build = (root / "scripts/build-halation.sh").read_text(encoding="utf-8")
workflow = (root / ".github/workflows/halation-build.yml").read_text(encoding="utf-8")
manifest = (root / "third_party/home-deck/app/src/main/AndroidManifest.xml")
# The submodule source is intentionally not checked out by this standalone test;
# the build script itself applies these hardening controls and fails on anchor drift.
checks = [
    "AndroidKeyStore", "AES/GCM/NoPadding",
    "isLaunchablePackage(pkg)", "isUserLaunchablePackage(pkg)", "isHdmiInput(id)",
    "uri.getUserInfo() != null", "key.length() > 256",
    "setAllowFileAccess(false)", "setAllowContentAccess(false)",
    "setAllowFileAccessFromFileURLs(false)", "setAllowUniversalAccessFromFileURLs(false)",
    "setSafeBrowsingEnabled(true)", "WebSettings.MIXED_CONTENT_NEVER_ALLOW",
    "isAllowedNetworkHost", "Content-Security-Policy",
    "usesCleartextTraffic", "api.open-meteo.com", "w.wallhaven.cc",
]
missing = [item for item in checks if item not in build]
if missing:
    raise SystemExit("Missing TV security hardening: " + ", ".join(missing))
if "persist-credentials: false" not in workflow or "permissions:\\n  contents: read" not in workflow:
    raise SystemExit("TV CI permissions/checkout hardening missing")
for line in workflow.splitlines():
    if "uses:" in line and "@" in line:
        ref = line.rsplit("@", 1)[1].strip()
        if len(ref) != 40 or any(c not in "0123456789abcdef" for c in ref.lower()):
            raise SystemExit("CI action is not pinned to a full commit SHA: " + line.strip())
print("TV security configuration checks passed.")
