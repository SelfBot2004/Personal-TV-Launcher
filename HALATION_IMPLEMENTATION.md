# Halation implementation notes

## Selected base

Use [Home Deck](https://github.com/glidiandev/home-deck) as the Android TV launcher foundation, then rebrand and extend it as Halation. Preserve its app discovery, D-pad navigation, HDMI inputs, settings, music information and screensaver behaviour wherever possible.

Home Deck is distributed under the MIT License. Its upstream copyright and license notice must remain with substantial copied portions. Its bundled app-logo artwork is separately described by the upstream project and is not covered by the MIT license.

## Existing project safety

- The existing `main` branch is the untouched Personal TV prototype.
- Work is isolated on `halation/home-deck-foundation`.
- Do not replace `main` or discard existing project files.
- Keep the first working build bootable before adding the wallpaper service.

## Halation direction

- Product name: Halation.
- Android TV 11 target: Digihome 50T21UHDA.
- Cinematic full-screen artwork, cyan-accented focus treatment and restrained halation/CRT styling.
- Keep remote/D-pad navigation first-class.
- Preserve Home Deck's core launcher features.

## Wallhaven catalogue

The machine-readable title list and search policy live in `halation/catalog/wallhaven-catalog.json`.

- Search every available result for each selected title, paginating until Wallhaven reports the final page.
- General category only; SFW only.
- Exact 3840×2160 resolution and 16:9 ratio only; never fall back to smaller images.
- Shuffle across the selected titles; rotate every 15 minutes.
- Deduplicate by Wallhaven ID.
- Discover metadata first and download progressively in controlled batches. Never start a 32-title bulk download on first launch.
- Keep cache size/storage management and retry/backoff in the eventual downloader.

## Implementation order

1. Establish a safe Home Deck source import into this repository, retaining upstream attribution and required font licences.
2. Confirm the imported Android project builds before visual changes.
3. Rebrand package/app labels and apply the Halation visual system without removing working launcher features.
4. Add Wallhaven search, pagination and metadata persistence.
5. Add progressive image caching, deduplication, storage controls and 15-minute rotation.
6. Build and test on Android TV 11, especially D-pad focus, HOME handling and app launch.

## Current status

The development branch and initial Wallhaven catalogue configuration are in place. The Home Deck source has been inspected, but has not yet been copied into this repository. The GitHub connector cannot directly reuse blobs from another repository, so the source import needs a transfer route that preserves binary assets and the upstream project structure.
