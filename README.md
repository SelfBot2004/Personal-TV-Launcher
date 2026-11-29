# Veylora

**A cinematic Android TV home screen built around your apps and the films and series you love.**

Veylora is a personal Android TV launcher project focused on turning the television's home screen into a clean, remote-friendly cinematic space. The aim is to combine a practical launcher with a rotating 4K backdrop catalogue, while keeping navigation fast and usable from a standard TV remote.

The project has two Android editions: **Veylora TV**, targeting a Digihome 50T21UHDA running Android TV 11, and **Veylora Mobile**, a normal touch-operated phone app. The TV edition is built on [Home Deck](https://github.com/glidiandev/home-deck), an existing open-source Android TV launcher by **Glidian**. Veylora is an independent project and is not an official Home Deck release.

> **Development status:** early foundation. The first automated Android debug build has succeeded. The Home Deck source is currently pinned as a Git submodule; the Veylora branding is applied by the build script. The Wallhaven catalogue configuration exists, but its search, download, cache and timed-rotation engine still needs implementing. See [Current status](#current-status).

## Direction

Veylora is intended to feel more like a cinematic front end than a conventional grid of app icons:

- Full-screen cinematic artwork, with a restrained cyan accent and subtle glow treatment.
- Large, legible interface elements designed for a television viewed from across a room.
- Reliable D-pad and OK/Back navigation.
- Favourites and installed-app discovery, with quick access to HDMI inputs and TV settings.
- A configurable wallpaper catalogue for selected films and television series.
- A lightweight screensaver and sensible performance on modest Android TV hardware.

The visual direction is deliberately restrained: the artwork should do most of the work, while the interface remains readable and responsive.

## Wallpaper catalogue

The catalogue currently contains **121 films and 27 television series**. The selected titles and Wallhaven search settings are recorded in [wallhaven-catalog.json](halation/catalog/wallhaven-catalog.json). The TV build includes a progressive Wallhaven engine and a Veylora controls panel. The panel searches the film/TV catalogue, lets you save titles to a local library, shows recently added saved titles, and provides wallpaper rotation/filter controls plus Android quick-settings access. Wallpaper metadata is cached and images crossfade into the full-screen background.

The intended search policy is:

| Setting | Target |
|---|---|
| Source | [Wallhaven](https://wallhaven.cc/) |
| Results | All available results for each selected title |
| Resolution | Exact 3840 × 2160 only |
| Aspect ratio | 16:9 |
| Category | General only |
| Purity | SFW only |
| Rotation | Shuffle across the selected titles |
| Change interval | Every 15 minutes |
| Fallback | No lower-resolution fallback |
| Cache strategy | Metadata first, then progressive downloads |

The full implementation must paginate through every result page, deduplicate by Wallhaven image ID, and download in controlled batches. It must not attempt to download the entire catalogue on first launch. Cache limits, retry/backoff, storage visibility and a way to manage downloads are part of the planned implementation.

**Important:** the engine is integrated into the TV build, but its live API behaviour and image rotation still require testing on the Digihome television. Wallpaper images remain the property of their respective creators and are subject to each image's licence and usage terms. Wallhaven is a discovery source, not the copyright owner of every image.

## Build

### Requirements

- JDK 17
- Android SDK and platform tools
- Git with submodule support

### Clone the project

```bash
git clone --recurse-submodules https://github.com/SelfBot2004/Personal-TV-Launcher.git
cd Personal-TV-Launcher
git checkout halation/home-deck-foundation
```

If you already cloned without submodules:

```bash
git submodule update --init --recursive
```

### Build a debug APK

From the repository root:

```bash
bash scripts/build-halation.sh
```

The TV build applies Veylora branding to the checked-out Home Deck source and produces its APK under `third_party/home-deck/app/build/outputs/apk/debug/`.

The phone app is built from the root `app/` module, using the same Gradle wrapper:

```bash
./third_party/home-deck/gradlew --no-daemon -p . :app:assembleDebug
```

Its APK is produced under `app/build/outputs/apk/debug/`. The two editions use different Android application IDs, so they can be installed side by side. The mobile edition is a regular app, not a phone home-screen replacement; Android Back exits it normally.

[GitHub Actions](https://github.com/SelfBot2004/Personal-TV-Launcher/actions) builds both APKs on each development-branch push and uploads separate `veylora-tv-debug-apk` and `veylora-mobile-debug-apk` artifacts.

## Current status

- [x] Development branch created; the original `main` branch is kept separate.
- [x] Home Deck pinned as an upstream Git submodule.
- [x] Initial 148-title Wallhaven catalogue and search policy recorded.
- [x] Automated Android TV and mobile APK build workflow added.
- [x] Separate Android application IDs for TV and phone editions.
- [x] Mobile edition opens as a normal app and does not register as a phone Home launcher.\n- [x] Validate catalogue structure, required wallpaper settings and duplicate titles before building.\n- [x] Make the build fail clearly if expected upstream branding anchors change.
- [x] First debug APK built successfully in GitHub Actions.
- [x] Apply Veylora branding to the Home Deck app name, interface title, update links and visual accent during the build.\n- [ ] Decide whether to replace the inherited Home Deck Android application ID before a public release.
- [ ] Implement Wallhaven API search and pagination for every catalogue title.
- [ ] Implement metadata persistence, deduplication and progressive image downloads.
- [ ] Implement cache management and 15-minute shuffled wallpaper rotation.
- [ ] Test the new library panel, wallpaper controls, D-pad behaviour, app launching, HDMI inputs, sleep/wake and performance on the Digihome TV.
- [ ] Finish and test mobile-specific navigation and features beyond the initial app shell.
- [ ] Produce and test release APKs on the target television and phone.

The project is not yet a finished replacement launcher. Features are marked complete only after they are implemented and tested.

## Upstream project and acknowledgements

Veylora builds on the work of other developers. The following credits are retained in recognition of that work:

- **[Home Deck](https://github.com/glidiandev/home-deck) — Glidian.** The Android TV launcher foundation used by this project. Home Deck is distributed under the MIT License; its original copyright and licence notice must be retained with the upstream source.
- **[KIDŌ](https://github.com/glidiandev/kido) — Glidian.** Home Deck's README credits KIDŌ as an earlier project in its lineage.
- **[cleanyourtv](https://github.com/Gathin23/cleanyourtv) — Gathin.** Also credited by Home Deck as an earlier influence in that project lineage.
- **[dineshalphaque](https://github.com/dineshalphaque).** Home Deck credits their v0.2 fixes for WebView recovery, focus glow/fading, reduced reloads and app-list scrolling.
- **[Michroma](https://fonts.google.com/specimen/Michroma), [Rajdhani](https://fonts.google.com/specimen/Rajdhani), [Saira](https://fonts.google.com/specimen/Saira) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono).** Typeface work credited by Home Deck; the fonts are distributed under the SIL Open Font License. Their individual licence files remain with the font assets.
- **[Open-Meteo](https://open-meteo.com/).** Weather service credited by Home Deck for its optional weather feature.
- **[Wallhaven](https://wallhaven.cc/).** Intended wallpaper discovery source for Veylora. Wallhaven and the individual wallpaper creators are independent of this project.

### Third-party artwork and trademarks

Home Deck's bundled app tiles are described by its author as fan-made artwork based on third-party app logos. Those logos and brand names belong to their respective owners and are **not** covered by Home Deck's MIT licence. They do not imply endorsement or affiliation. Wallpaper images found through Wallhaven likewise remain subject to their creators' rights and terms. Veylora should not redistribute third-party artwork unless the relevant licence or permission allows it.

## Licensing

The linked Home Deck project is licensed under the **MIT License**. See [third_party/HOME-DECK-LICENSE](third_party/HOME-DECK-LICENSE) and the [upstream licence](https://github.com/glidiandev/home-deck/blob/main/LICENSE).

That MIT licence applies to Home Deck's covered source; it does not automatically apply to third-party logos, fonts under their own licences, or wallpaper images. The original Personal TV Launcher prototype and Veylora-specific contributions do not yet have a separate repository-wide licence declaration.

## Independence and trademarks

Veylora is an independent community project. It is not affiliated with, endorsed by, or sponsored by Glidian, the Home Deck project, Wallhaven, Google, Android, or any streaming service. Product names, app names and logos are the property of their respective owners.
