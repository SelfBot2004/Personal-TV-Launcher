# Veylora TV implementation notes

## Product identity
- Product: Veylora TV.
- Tagline: A cinematic home screen for Android TV.
- Target device: Toshiba Digihome 50T21UHDA, Android TV 11.
- Target remote: Toshiba CT-8555.
- Development branch: `halation/home-deck-foundation`.
- The original `main` branch remains separate until the user explicitly approves integration.
- The independent phone app lives in [Veylora Mobile](https://github.com/SelfBot2004/Tv-launcher-app); it is not built from this repository.

## TV product rules
- Artwork-first, clean, legible, restrained cyan accents and sharp wallpapers.
- No permanently blurred wallpaper backgrounds.
- D-pad-first navigation with visible focus and predictable Back behaviour.
- Keep Home Deck's working app discovery, remote navigation, HDMI inputs, settings, media information and screensaver behaviour.
- Preserve Home Deck's source and MIT licence history.
- No unverified claims about device capabilities, live bus times, road incidents or local conditions.

## Upstream foundation
Home Deck is pinned as a Git submodule at `third_party/home-deck`. Do not rewrite its history or commit build-time branding changes to the submodule. `scripts/build-halation.sh` applies Veylora branding, package identity, web assets and Android bridge extensions to the submodule in the build workspace.

The built application uses the independent package ID `com.ollysharp.veylora.tv`, app label Veylora and version 0.1.0. The upstream Java namespace remains unchanged to avoid a broad refactor of its native classes.

## Wallpaper engine
- Wallhaven search endpoint with exact 3840×2160, 16:9, General category and SFW default.
- Cinematic mode uses the `cinematic` tag; it is a tag filter, not image recognition.
- Yellow remote key toggles between SFW-only and NSFW-only. NSFW mode requires the user's Wallhaven API key.
- Red launches SmartTube, green requests Android Live TV, blue launches Stremio.
- Search metadata is fetched progressively with a bounded page scan, request spacing, retry handling and a bounded local index.
- Full-resolution images are loaded only when selected; no lower-resolution fallback is requested.
- The API key is encrypted at rest with an AES-GCM key held by Android Keystore. It is not embedded in the repository or APK.
- Switching purity/style clears the currently displayed image and invalidates pending image loads so an image from the previous mode cannot remain visible.
- Physical testing is still required for Wallhaven availability, WebView caching, provider throttling and long-running rotation.

## Local Hub
- Current Scunthorpe weather uses Open-Meteo with an attribution and last-updated time.
- Service 4 route summary is based on North Lincolnshire Council's published rural bus information.
- Live bus information and official route maps open the council's R2P transport portal and map page.
- Local news and highways updates open North Lincolnshire Council's own pages.
- No unverified live bus departures, local-news scraping or live crash/incident feed is claimed.
- No train information is planned.

## Build and validation
- JDK 17 and Android SDK platforms 34/35.
- `python3 scripts/validate-catalog.py`
- `node --check halation/wallhaven.js`
- `node --check halation/veylora-features.js`
- `node --check halation/native.js`
- `bash scripts/build-halation.sh`
- GitHub Actions builds and uploads the TV debug APK.

CI success is not physical-device validation. The Digihome 50T21UHDA and CT-8555 remote still need cold-start, app-launch, coloured-key, D-pad, Back, sleep/wake, offline, wallpaper and long-session testing.

## Licensing
Home Deck is distributed under the MIT License. Retain its copyright and licence. Bundled third-party logos and wallpaper images are not covered by that licence. Veylora does not redistribute Wallhaven images as part of the repository.
