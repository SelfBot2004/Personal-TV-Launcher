# Veylora

**A cinematic Android TV launcher and an independent all-in-one Android mobile hub.**

Veylora is an artwork-first launcher project for Android TV. It is designed to make the television feel like a personal cinematic space: full-screen, focused artwork; a calm, organised home screen; familiar apps; and navigation that feels natural with a TV remote.

The visual direction takes cues from the clarity and organisation of launchers such as Projectivy, while putting the artwork itself first. Wallpapers stay sharp and prominent, with restrained gradients and a consistent dark-and-cyan interface rather than a permanently blurred backdrop.

Veylora is being developed as two separate Android applications:

- **Veylora TV** — a remote-friendly Android TV launcher, currently based on the open-source [Home Deck](https://github.com/glidiandev/home-deck) project by Glidian.
- **Veylora Mobile** — a separate native Kotlin and Jetpack Compose all-in-one hub planned to combine TV control and viewing, secure file transfer, a stackable CRT/video-effects studio with per-effect controls and presets, media tools and practical phone utilities.

Veylora is an independent project and is not an official Home Deck release.

## What Veylora is aiming to be

- A cinematic, artwork-led TV homepage with clear, readable app rows.
- A clean and cohesive visual language across the TV and phone editions.
- Fast, predictable D-pad navigation and reliable app launching.
- A curated film and television wallpaper catalogue, with progressive discovery and rotation.
- A personal saved-media library that stays separate from watch history and streaming services.
- A discreet Local Hub for Scunthorpe and North Lincolnshire information, including the Number 4 bus and an optional route-conditions view.
- An independent all-in-one phone hub with TV remote, optional TV viewing, secure file transfer, media tools, CRT/video effects and practical utilities; it does not replace the Android Home screen or take over the Home button.
- A full-screen-sized Android home-screen remote widget, so TV controls are available without opening the companion app.

Veylora is a launcher and media organiser, not a streaming service. It does not provide films or television episodes.

## Current development status

The project is under active development on the `halation/home-deck-foundation` branch. The original `main` branch is being kept separate.

| Area | Current position |
|---|---|
| TV foundation | Home Deck integration and automated TV build are in place; physical-device checks remain ongoing |
| Homepage design | Artwork-led styling, restrained shading and consistent app-tile treatment are being refined |
| Apps and navigation | Existing Home Deck app discovery and remote navigation are retained; Veylora-specific styling is being layered on top |
| Wallpaper engine | Wallhaven search, pagination, metadata caching and rotation code is integrated; live API behaviour and long-running TV performance still need device testing |
| Media library | TV-side local library controls are present; the phone edition has a native catalogue browser and saved list |
| Local Hub | A discreet homepage entry and an initial panel layout are present; live bus, news and incident feeds are not connected yet |
| Mobile | Native Compose dashboard, catalogue, saved list and offline autosaving scratchpad are implemented; the wider independent hub is being built in [docs/MOBILE-HUB-PLAN.md](docs/MOBILE-HUB-PLAN.md) |
| Phone remote, TV view and file transfer | Planned: authenticated pairing and a shared transport for remote commands, optional TV screen viewing and file transfer. TV receiver and transport are not implemented yet |

The wallpaper catalogue currently contains 148 film and television titles. It is a wallpaper-discovery catalogue, not a record of watched films or a synced streaming watchlist.

## Visual direction

Veylora's interface uses a shared visual system across both editions:

- Deep charcoal and blue-black surfaces.
- Restrained cyan accents for focus, active controls and status.
- Sharp, full-screen artwork with subtle edge gradients only where text needs contrast.
- Consistent rounded app artwork, spacing and typography.
- Motion that supports navigation rather than distracting from the content.
- Reduced-motion handling where practical.

The TV layout is designed around a 1920 × 1080 logical stage and scales to the display. The phone edition uses native Android Compose components and a touch-first layout.

## Wallpapers

The shared catalogue and search policy are in [wallhaven-catalog.json](halation/catalog/wallhaven-catalog.json).

The current intended policy is:

| Setting | Target |
|---|---|
| Source | [Wallhaven](https://wallhaven.cc/) |
| Resolution | Exact 3840 × 2160 |
| Aspect ratio | 16:9 |
| Categories | General |
| Purity | SFW |
| Rotation | Shuffled across selected titles |
| Default interval | 15 minutes |
| Fallback | No lower-resolution fallback |
| Discovery | Progressive metadata search |
| Image downloads | Load only when an image is selected |

The engine uses paginated API searches, retries transient failures, deduplicates by Wallhaven image ID and caps its local metadata index. The default cinematic-only mode adds Wallhaven's `cinematic` tag as a required search tag, while an optional all-styles mode restores broader results. This is a metadata/tag filter, not an AI visual classifier, so coverage depends on how uploaders tag their images. It does not intentionally download every full-resolution image on first launch.

Wallhaven API availability, browser access, provider limits, image caching and long-running rotation still need to be verified on the target television. Wallhaven is a discovery source; individual wallpapers remain the property of their creators and are subject to their own licences and terms.

## Local Hub and RoadWatch

The Local Hub is intended to sit quietly on the TV homepage rather than becoming another large dashboard. The planned information includes:

- Local headlines and weather for Scunthorpe and North Lincolnshire.
- Number 4 bus information, with useful stops and directions.
- A simple map of the route.
- Recent reported accidents, roadworks and other relevant road incidents.

The current Local Hub is an interface preview only. Live bus departures, verified route geometry, local news feeds and road-incident data have not been connected. No train information is planned. Incident reports will need a permitted, attributable data source; they must not be presented as confirmed crashes when they are unverified reports.

## Build

### Requirements

- JDK 17
- Android SDK (platforms 34 and 35; build tools 34 and 35)
- Git with submodule support

### Clone

```bash
git clone --recurse-submodules https://github.com/SelfBot2004/Personal-TV-Launcher.git
cd Personal-TV-Launcher
git checkout halation/home-deck-foundation
```

If the project was cloned without submodules:

```bash
git submodule update --init --recursive
```

### Android TV debug APK

From the repository root:

```bash
bash scripts/build-halation.sh
```

The build script applies Veylora branding and web assets to the pinned Home Deck submodule without rewriting the upstream submodule history. The TV APK is produced under:

```
third_party/home-deck/app/build/outputs/apk/debug/
```

### Native mobile debug APK

The phone edition is a separate Gradle module:

```bash
./third_party/home-deck/gradlew --no-daemon -p . :app:assembleDebug
```

The mobile APK is produced under:

```
app/build/outputs/apk/debug/
```

The two editions have separate application IDs and can be installed side by side. The phone app is a normal app, not a Home-screen replacement.

### Automated builds

[GitHub Actions](https://github.com/SelfBot2004/Personal-TV-Launcher/actions) validates the catalogue and JavaScript, builds both Android editions and uploads separate TV and mobile debug APK artifacts. A successful CI build is not a substitute for testing the APKs on the Digihome television and Galaxy A15.

## Development roadmap

The active delivery programme, work breakdown and acceptance criteria for Phases 1–7 are maintained in [docs/DEVELOPMENT-ROADMAP.md](docs/DEVELOPMENT-ROADMAP.md). Phase 8 final-release work is separate and is not part of the current development scope.

1. **TV foundation and stability** — startup, D-pad navigation, Back behaviour, app launch, scaling and performance.
2. **Cinematic homepage** — sharp artwork, cohesive typography, layout, subtle transitions and focus treatment.
3. **Apps and navigation** — app tiles, favourites, app drawer, organisation and reliable launch behaviour.
4. **Wallpapers and media library** — API pagination, metadata cache, image loading, rotation, filters and local library refinement.
5. **Veylora features and Local Hub** — Control Centre, personalisation, homepage layout controls, local bus/news/weather information and optional RoadWatch.
6. **All-in-one native mobile hub** — independent mobile dashboard, authenticated TV remote and full-size widget, optional TV screen viewing, secure phone↔TV file transfer, media tools, an Effects Studio with clearly labelled CRT/VHS/film/glitch/colour effects, and useful utilities. See [the mobile hub plan](docs/MOBILE-HUB-PLAN.md).
7. **Testing and refinement** — target TV, phone, fresh installs, upgrades, offline use, performance and crashes.
8. **Final release** — branding, licensing, release builds, installation checks and published APKs.

Features are marked complete only when implemented and tested. The current development builds are not final releases.

## Upstream project and acknowledgements

Veylora builds on the work of other developers. The following credits are retained:

- **[Home Deck](https://github.com/glidiandev/home-deck) — Glidian.** The Android TV launcher foundation. Home Deck is distributed under the MIT License; retain its original copyright and licence notice with the upstream source.
- **[KIDŌ](https://github.com/glidiandev/kido) — Glidian.** Credited by Home Deck as an earlier project in its lineage.
- **[cleanyourtv](https://github.com/Gathin23/cleanyourtv) — Gathin.** Also credited by Home Deck as an earlier influence.
- **[dineshalphaque](https://github.com/dineshalphaque).** Home Deck credits fixes for WebView recovery, focus glow/fading, reduced reloads and app-list scrolling.
- **[Michroma](https://fonts.google.com/specimen/Michroma), [Rajdhani](https://fonts.google.com/specimen/Rajdhani), [Saira](https://fonts.google.com/specimen/Saira) and [Share Tech Mono](https://fonts.google.com/specimen/Share+Tech+Mono).** Typeface work credited by Home Deck; these fonts are distributed under the SIL Open Font License. Their individual licence files remain with the font assets.
- **[Open-Meteo](https://open-meteo.com/).** Weather service credited by Home Deck for its optional weather feature.
- **[Wallhaven](https://wallhaven.cc/).** Intended wallpaper discovery source. Wallhaven and individual wallpaper creators are independent of Veylora.

### Third-party artwork and trademarks

Home Deck's bundled app tiles are described by its author as fan-made artwork based on third-party app logos. Those logos and brand names belong to their respective owners and are not covered by Home Deck's MIT licence. They do not imply endorsement or affiliation. Wallpapers found through Wallhaven likewise remain subject to their creators' rights and terms. Veylora should not redistribute third-party artwork unless the relevant licence or permission allows it.

## Licensing

The linked Home Deck project is licensed under the MIT License. See [third_party/HOME-DECK-LICENSE](third_party/HOME-DECK-LICENSE) and the [upstream licence](https://github.com/glidiandev/home-deck/blob/main/LICENSE).

That MIT licence applies to Home Deck's covered source; it does not automatically apply to third-party logos, fonts under their own licences or wallpaper images. Veylora-specific contributions do not yet have a separate repository-wide licence declaration.

## Independence and trademarks

Veylora is an independent community project. It is not affiliated with, endorsed by or sponsored by Glidian, Home Deck, Wallhaven, Google, Android or any streaming service. Product names, app names and logos are the property of their respective owners.
