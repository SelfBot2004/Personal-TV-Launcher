# Security Policy

## Supported versions

Security fixes are made on the active development branches:

- Veylora TV: `halation/home-deck-foundation`
- Veylora Mobile: `main`

Debug APKs are development builds, not production security releases.

## Reporting a vulnerability

Please do not publish exploit instructions, credentials, personal data or a working attack in a public issue.

Use GitHub's private vulnerability reporting for the relevant repository if it is enabled. Otherwise, contact the repository owner privately through GitHub and include:
- The affected app and version/commit
- The impact and conditions required
- Reproduction steps that do not expose real credentials or personal data
- Any suggested mitigation

Do not test against other people's devices or accounts.

## Security design notes

- The mobile app is local-first and currently requests no Android permissions or network access.
- The TV app uses a local bundled WebView, an allowlist for its remote data providers, Android Keystore-backed encryption for the optional Wallhaven key, and explicit Android permission prompts for privileged features.
- The two apps do not currently pair or synchronise personal data.
- No debug APK should be treated as tamper-proof or as a signed production release.
