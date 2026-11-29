# Cineglint implementation notes

## Project identity

Cineglint is the product name for this Android TV launcher. The development branch remains `halation/home-deck-foundation` for continuity; it does not change the product name.

## Foundation

Use [Home Deck](https://github.com/glidiandev/home-deck) as the Android TV launcher foundation, preserving its working app discovery, D-pad navigation, HDMI inputs, settings, music information and screensaver behaviour wherever possible.

Home Deck is distributed under the MIT License. Retain its upstream copyright and licence notice. Its bundled app-logo artwork is fan art of third-party marks and is not covered by the MIT licence. The individual fonts are under the SIL Open Font License 1.1 with licence files beside them.

Home Deck's own credits acknowledge Glidian's earlier KIDŌ project, Gathin's cleanyourtv, fixes by dineshalphaque, four SIL OFL typefaces, and Open-Meteo weather data.

## Existing project safety

- The original `main` branch remains the Personal TV prototype.
- Work is isolated on `halation/home-deck-foundation`.
- Home Deck is pinned as a Git submodule; do not remove or rewrite its history.
- Do not overwrite `main` or discard any existing work.

## Wallhaven catalogue

The machine-readable title list and search policy are in `halation/catalog/wallhaven-catalog.json`.

- Search all available results for every selected title, paginating to the final page.
- General category only; SFW only.
- Exact 3840×2160 and 16:9 only; no lower-resolution fallback.
- Shuffle across selected titles and rotate every 15 minutes.
- Deduplicate by Wallhaven ID.
- Fetch metadata first, then download progressively in controlled batches.
- Do not launch a 32-title bulk download on first app start.
- Implement cache size controls, storage visibility and retry/backoff.

## Implementation order

1. Import/build the pinned Home Deck foundation safely.
2. Apply the Cineglint identity while preserving working launcher functions.
3. Confirm the Android project builds.
4. Implement Wallhaven search, pagination and metadata persistence.
5. Add progressive caching, deduplication, storage controls and 15-minute rotation.
6. Test on Android TV 11, especially D-pad focus, HOME handling, app launch, HDMI inputs and performance.

## Current status

The development branch, pinned upstream submodule, Wallhaven catalogue configuration and GitHub Actions build workflow are in place. The first debug APK build succeeded. The Wallhaven API search, complete pagination, download queue, cache manager and wallpaper rotation are not yet implemented or tested.
