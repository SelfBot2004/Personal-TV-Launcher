# Veylora TV — credits and asset register

This register identifies known upstream work and the rules for third-party material. It is deliberately explicit where the exact creator or licence has not yet been verified.

## Software and upstream contributions

- **Home Deck — Glidian:** Android TV launcher foundation, included as the `third_party/home-deck` Git submodule. Source: https://github.com/glidiandev/home-deck. The upstream MIT licence and copyright notice must remain with the source and any distribution containing covered portions.
- **KIDŌ — Glidian:** named by Home Deck as an earlier project in its lineage. Credit is retained as upstream acknowledgement; do not imply that KIDŌ code is necessarily bundled separately.
- **cleanyourtv — Gathin:** named by Home Deck as an earlier influence. Credit is retained as upstream acknowledgement; do not imply that its code or artwork is bundled separately.
- **dineshalphaque:** Home Deck credits fixes for WebView recovery, focus glow/fading, reduced reloads and app-list scrolling. These are upstream credits, not a claim that every such change is present in Veylora.
- **Veylora-specific changes:** maintained in this repository by its project maintainer. Keep upstream changes distinguishable from Veylora modifications.

## Fonts

Home Deck credits the following typefaces: [Michroma](https://fonts.google.com/specimen/Michroma), [Rajdhani](https://fonts.google.com/specimen/Rajdhani), [Saira](https://fonts.google.com/specimen/Saira) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono). Their fonts are under the SIL Open Font License 1.1; retain each font's own licence and copyright text alongside the font files. Verify which font files are actually shipped in the pinned submodule before producing a release inventory.

## Services and remotely supplied material

- **Wallhaven:** wallpaper search/API provider, https://wallhaven.cc/. Wallhaven is a source/platform, not necessarily the copyright owner of images hosted there.
- **Individual wallpaper creators:** every image remains the work of its individual uploader/creator or other rights holder. A search result is not proof of permission to redistribute. If Veylora displays an image, the UI should expose its creator/uploader name and a direct source-page link where the API provides them. Do not package, mirror, or redistribute wallpaper files unless the creator's licence or permission allows that use.
- **Open-Meteo:** weather data service, https://open-meteo.com/. Follow its current attribution and usage requirements wherever weather data is displayed.
- **North Lincolnshire Council:** official route, bus, news and highways information linked from the Local Hub. The council remains the source; Veylora is not the publisher of those pages.

## Logos, app tiles and trademarks

Home Deck describes its bundled app tiles as fan-made artwork based on third-party app logos. Those logos and marks belong to their respective owners and are not covered by Home Deck's MIT licence. Retain any upstream notices, do not imply endorsement, and do not redistribute those assets independently unless permission or a suitable licence allows it. App shortcuts should use installed-app information rather than copying third-party logos into new Veylora artwork wherever practical.

## Veylora-created assets

The Veylora name, visual system, layout styling and Veylora-specific vector artwork are project assets unless a file-level notice says otherwise. Do not claim third-party trademarks, logos, poster art or wallpapers as Veylora-owned.

## Release gate

Before a public/release APK is distributed:
1. Inventory every shipped image, font, icon, sound, code library and bundled binary, including the pinned Home Deck submodule contents.
2. Record creator, original source URL, exact licence/permission, required attribution wording and whether redistribution/modification is allowed.
3. Keep required licence texts and notices in the repository and in the distributed app where required.
4. Remove or replace assets with unknown provenance or incompatible terms; a generic credit is not a substitute for permission.
5. Verify live wallpaper creator attribution is visible and the source link works, or disable wallpaper distribution until it is implemented.
6. Re-check third-party app marks and all assets whenever the submodule or dependencies change.

This file is a working attribution register, not a legal opinion or proof that every bundled asset has been cleared.
