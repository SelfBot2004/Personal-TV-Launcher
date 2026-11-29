# Veylora implementation notes

## Product identity

Veylora is an artwork-first Android TV launcher with a separate native Android companion app.

- Product: Veylora Launcher
- Tagline: A cinematic home screen for Android TV.
- TV target: Digihome 50T21UHDA, Android TV 11.
- Phone test target: Samsung Galaxy A15.
- Development branch: `halation/home-deck-foundation`.
- Keep `main` untouched.

## Cohesive visual system

Both editions use the same design language:

- Deep charcoal / blue-black surfaces.
- Cyan as the single active/focus accent.
- Sharp cinematic artwork; no whole-screen blur.
- Restrained gradients only where text needs contrast.
- Rounded cards and app artwork with consistent spacing.
- Clear typography and quiet secondary labels.
- D-pad focus on TV and native touch controls on phone.

The TV edition preserves Home Deck's working layout and navigation rather than replacing the launcher wholesale. The phone edition is a separate Kotlin / Jetpack Compose application, not a WebView.

## Upstream foundation and licence

Use [Home Deck](https://github.com/glidiandev/home-deck) as the Android TV foundation, preserving its working app discovery, D-pad navigation, HDMI inputs, settings, music information and screensaver behaviour wherever possible.

Home Deck is distributed under the MIT License. Retain its upstream copyright and licence notice. Its bundled app-logo artwork is fan art of third-party marks and is not covered by the MIT licence. Individual fonts are under SIL OFL 1.1 with licence files beside the font assets.

Home Deck's credits acknowledge Glidian's earlier KIDŌ project, Gathin's cleanyourtv, fixes by dineshalphaque, four SIL OFL typefaces and Open-Meteo weather data.

## Existing project safety

- The original `main` branch remains separate.
- Work is isolated on `halation/home-deck-foundation`.
- Home Deck is pinned as a Git submodule; do not remove or rewrite its history.
- Do not force-push, overwrite `main` or discard existing work.
- The user's installed TV development build stays in place until the final release is ready.

## Wallpaper and media catalogue

The shared machine-readable title list and search policy are in `halation/catalog/wallhaven-catalog.json`. The mobile app bundles the same catalogue in `app/src/main/assets/wallhaven-catalog.json`; the TV build copies the source catalogue into Home Deck's web assets.

Policy:
- Wallhaven search endpoint.
- General category, SFW, exact 3840×2160 and 16:9.
- Paginate results and deduplicate by Wallhaven ID.
- Progressive metadata discovery; do not bulk-download every image on first launch.
- Load full-resolution images only when selected.
- Shuffle across selected titles and rotate every 15 minutes by default.
- Cache metadata with a bounded index; preserve retry/backoff for provider throttling.
- Keep saved personal media separate from watched history and streaming progress.

The current engine has progressive search, pagination, retries, a bounded metadata index, filters and rotation controls. Live API behaviour, browser access, image cache behaviour and long-running performance still require device testing.

## Local Hub

The Local Hub should be an understated strip on the TV homepage with a small panel behind it, not a large dashboard or constant notification system.

Planned content:
- Number 4 bus route and useful stop information.
- Bus departures / timetable when a reliable source is available.
- A simple route map.
- Recent road incidents and roadworks from permitted, attributable sources.
- Scunthorpe / North Lincolnshire headlines and weather.

No train information is planned. The current TV panel is only a layout preview: live bus, news and incident feeds are not connected. Do not invent stops, live departures, crash reports or route geometry. Distinguish reported incidents from confirmed accidents. Waze partner data requires approved access; do not scrape Waze or reuse restricted feeds.

## Mobile companion

The mobile module uses Kotlin and Jetpack Compose. Its current foundation includes:
- Native bottom navigation: Home, Browse, Library and Settings.
- Shared 148-title film / TV starter catalogue.
- Search and type filters.
- Local saved library using app-private preferences.
- Normal Android Back behaviour.
- No Home-screen intent filter and no attempt to take over the phone's Home button.

The mobile app does not stream media or sync watch progress. Build and test on the Galaxy A15 before calling the mobile edition complete.

## CT-8555 remote shortcuts and Media Centre

The Veylora TV feature layer recognises Android TV coloured programme key codes (PROG_RED 183, PROG_GREEN 184, PROG_YELLOW 185, PROG_BLUE 186): red is assigned to SmartTube, blue to Stremio, green to Live TV, and yellow opens the Veylora Media Centre tab. The Media Centre tab links to the saved library, catalogue, wallpapers, Local Hub and appearance controls. App launch uses the optional native `NATIVE.launchApp` bridge when present and a package-targeted Android intent fallback for apps with known package IDs. Live TV package identification and actual CT-8555 key delivery still need confirmation on the target television; do not mark the shortcuts device-verified until tested. The phone remote / Wi-Fi pairing remains a follow-on feature, with authenticated local-network pairing required.

## Android home-screen remote widget

The mobile companion should provide a resizable, full-screen-sized Android home-screen widget (targeting approximately a 4 × 5 launcher footprint, while allowing launcher resizing), visually modelled on the Google TV app remote. It should be a dedicated remote surface rather than a decorative app shortcut. Planned controls: clear D-pad with central OK, Back, Home, volume up/down/mute, playback controls and a visible connection state. Keep the primary controls large and thumb-friendly; a swipe/touchpad mode can be considered for the in-app remote, while the widget prioritises immediately tappable controls. Show a persistent, honest connection state (paired / connecting / offline); do not make controls appear operational before a TV connection exists.

The widget and in-app remote must share one authenticated local-network pairing and command transport. Pairing should be initiated in the phone app (QR code or short PIN), use a per-device secret, and avoid an unauthenticated open control port. The widget should reconnect gracefully, provide clear feedback when the TV is unreachable, and avoid requiring the companion app to remain visibly open. Investigate Android AppWidget / Jetpack Glance support and background-execution limits before choosing the final implementation. The TV-side receiver/transport must be identified and validated for the Digihome Android TV 11 device; do not assume generic Android TV remote protocols are available.

Widget is a planned feature, not yet implemented or device-tested.

## Build and validation

- JDK 17 and Android SDK platforms 34 / 35.
- Run `python3 scripts/validate-catalog.py`.
- Run `node --check halation/wallhaven.js`.
- Run `node --check halation/veylora-features.js`.
- Build the TV APK with `bash scripts/build-halation.sh`.
- Build the mobile APK with `./third_party/home-deck/gradlew --no-daemon -p . :app:assembleDebug`.
- GitHub Actions builds and uploads separate TV and mobile debug APKs.

CI success is necessary but not sufficient: test remote focus, app launching, Back, sleep/wake, network loss, wallpaper rotation, memory use, phone navigation and fresh/upgrade installs on actual devices.

## Roadmap

1. TV foundation and stability.
2. Cohesive cinematic homepage.
3. App tiles, favourites and navigation.
4. Wallpaper search, cache, rotation and personal media library.
5. Control Centre, personalisation and discreet Local Hub.
6. Native mobile companion app.
7. Device testing and refinement.
8. Final release and APK publication.

Only mark features complete after implementation and relevant device testing.
