# Veylora

**A cinematic Android TV launcher.**

Veylora is an artwork-first launcher project for Android TV. It is designed to make the television feel like a personal cinematic space: full-screen, focused artwork; a calm, organised home screen; familiar apps; and navigation that feels natural with a TV remote.

The visual direction takes cues from the clarity and organisation of launchers such as Projectivy, while putting the artwork itself first. Wallpapers stay sharp and prominent, with restrained gradients and a consistent dark-and-cyan interface rather than a permanently blurred backdrop.

Veylora TV is a remote-friendly Android TV launcher, currently based on the open-source [Home Deck](https://github.com/glidiandev/home-deck) project by Glidian. The separate [Veylora Mobile](https://github.com/SelfBot2004/Tv-launcher-app) project has its own repository, Android app, build workflow and roadmap.

Veylora is an independent project and is not an official Home Deck release.

## Credits and third-party assets

Veylora TV builds on **Home Deck by Glidian** and retains upstream acknowledgements for **KIDŌ (Glidian)**, **cleanyourtv (Gathin)** and **dineshalphaque**. Home Deck also credits the **Michroma, Rajdhani, Saira and Share Tech Mono** typefaces. Weather data is provided by **[Open-Meteo](https://open-meteo.com/)**; wallpaper discovery uses **[Wallhaven](https://wallhaven.cc/)**. Individual wallpapers remain the property of their respective creators, and third-party app logos remain the property of their owners. Credits do not replace permission or licence requirements. The full register, including outstanding verification and release checks, is in **[docs/CREDITS-AND-ASSETS.md](docs/CREDITS-AND-ASSETS.md)**.

## What Veylora is aiming to be

- A cinematic, artwork-led TV homepage with clear, readable app rows.
- A clear, consistent Veylora visual identity.
- Fast, predictable D-pad navigation and reliable app launching.
- A curated film and television wallpaper catalogue, with progressive discovery and rotation.
- A personal saved-media library that stays separate from watch history and streaming services.
- A discreet Local Hub for Scunthorpe and North Lincolnshire information, including the Number 4 bus and an optional route-conditions view.


Veylora is a launcher and media organiser, not a streaming service. It does not provide films or television episodes.

## Current development status

The TV launcher is under active development on the `halation/home-deck-foundation` branch. The original `main` branch is being kept separate. Mobile development takes place only in [the separate Veylora Mobile repository](https://github.com/SelfBot2004/Tv-launcher-app).

| Area | Current position |
|---|---|
| TV foundation | Home Deck integration, independent Veylora application ID and automated TV build are in place; physical-device checks remain ongoing |
| Homepage design | Artwork-led styling, restrained shading and consistent app-tile treatment are being refined |
| Apps and navigation | Existing Home Deck app discovery and remote navigation are retained; Veylora-specific styling is being layered on top |
| Wallpaper engine | Wallhaven search, bounded pagination, metadata caching, 4K filtering, rotation and Android Keystore-backed API-key storage are integrated; live API behaviour and long-running TV performance still need device testing |
| Media library | TV-side local library controls are present |
| Local Hub | Current Scunthorpe weather is fetched from Open-Meteo; Service 4 route details are based on North Lincolnshire Council information, with official live-bus and route-map links. Council news and highways updates open at their official sources; no unsupported live incident feed is claimed |


The wallpaper catalogue currently contains 148 film and television titles. It is a wallpaper-discovery catalogue, not a record of watched films or a synced streaming watchlist.

The exact shared palette and cross-device design rules are documented in [the Veylora design system](docs/VEYLORA-DESIGN-SYSTEM.md).

## Visual direction

Veylora TV uses a restrained visual system:

- Deep charcoal and blue-black surfaces.
- Restrained cyan accents for focus, active controls and status.
- Sharp, full-screen artwork with subtle edge gradients only where text needs contrast.
- Consistent rounded app artwork, spacing and typography.
- Motion that supports navigation rather than distracting from the content.
- Reduced-motion handling where practical.

The TV layout is designed around a 1920 × 1080 logical stage and scales to the display.

## Toshiba remote shortcuts

The four coloured keys are mapped in the Android activity and forwarded to the launcher WebView:
- Red: SmartTube
- Green: the TV's native Live TV app
- Yellow: toggle between SFW-only and NSFW-only wallpaper results
- Blue: Stremio

The D-pad moves focus, OK selects, and Back closes Veylora panels. App shortcuts depend on the corresponding app being installed on the television.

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

The engine uses paginated API searches, retries transient failures, deduplicates by Wallhaven image ID and caps its local metadata index. The default cinematic-only mode adds Wallhaven's `cinematic` tag as a required search tag, while an optional all-styles mode restores broader results. The Wallhaven API key is encrypted at rest using an Android Keystore AES-GCM key and is never embedded in source or the APK. This is a metadata/tag filter, not an AI visual classifier, so coverage depends on how uploaders tag their images. It does not intentionally download every full-resolution image on first launch.

Wallhaven API availability, browser access, provider limits, image caching and long-running rotation still need to be verified on the target television. Wallhaven is a discovery source; individual wallpapers remain the property of their creators and are subject to their own licences and terms.

## Local Hub and RoadWatch

The Local Hub is intended to sit quietly on the TV homepage rather than becoming another large dashboard. The planned information includes:

- Local headlines and weather for Scunthorpe and North Lincolnshire.
- Number 4 bus information, with useful stops and directions.
- A simple map of the route.
- Recent reported accidents, roadworks and other relevant road incidents.

The Local Hub now displays current weather for Scunthorpe and the verified Service 4 route summary, and provides links to North Lincolnshire Council's official live bus portal, route maps, local news and highways updates. Live departures and route geometry are supplied by the council's external transport service rather than copied into Veylora. News and highways pages open at their source; Veylora does not claim to have a live incident feed. No train information is planned. Incident reports will need a permitted, attributable data source; they must not be presented as confirmed crashes when they are unverified reports.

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

### Automated builds

[GitHub Actions](https://github.com/SelfBot2004/Personal-TV-Launcher/actions) validates the catalogue and JavaScript, builds only the TV launcher and uploads its debug APK. Veylora Mobile has a separate workflow in its own repository. A successful CI build is not a substitute for testing on the Digihome television.

## Development roadmap

The active delivery programme, work breakdown and acceptance criteria for Phases 1–7 are maintained in [docs/DEVELOPMENT-ROADMAP.md](docs/DEVELOPMENT-ROADMAP.md). Phase 8 final-release work is separate and is not part of the current development scope.

1. **TV foundation and stability** — startup, D-pad navigation, Back behaviour, app launch, scaling and performance.
2. **Cinematic homepage** — sharp artwork, cohesive typography, layout, subtle transitions and focus treatment.
3. **Apps and navigation** — app tiles, favourites, app drawer, organisation and reliable launch behaviour.
4. **Wallpapers and media library** — API pagination, metadata cache, image loading, rotation, filters and local library refinement.
5. **Veylora features and Local Hub** — Control Centre, personalisation, homepage layout controls, local bus/news/weather information and optional RoadWatch.
6. **TV integration and resilience** — reliable offline behaviour, settings fallbacks, error handling, cache recovery, focus restoration and accessible controls.
7. **Testing and refinement** — target TV, fresh installs, upgrades, offline use, performance and crashes.
8. **Final release** — branding, licensing, release builds, installation checks and published APKs.

Features are marked complete only when implemented and tested. The current development builds are not final releases. The TV package ID is `com.ollysharp.veylora.tv` and its development version starts at `0.1.0`.

## Upstream project and acknowledgements

The maintained [credits and asset register](docs/CREDITS-AND-ASSETS.md) records known contributors, fonts, services, artwork boundaries and release attribution checks.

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
