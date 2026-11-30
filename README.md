# Veylora TV

**A cinematic, artwork-first launcher for Android TV.**

Veylora turns the television home screen into a personal cinematic space: prominent wallpapers, organised apps, a consistent dark-and-cyan interface, and navigation designed around a TV remote.

It is being developed for the **Toshiba Digihome 50T21UHDA running Android TV 11**, with remote compatibility and performance on real hardware treated as important acceptance checks.

Veylora is an independent project built on the open-source [Home Deck](https://github.com/glidiandev/home-deck) foundation by Glidian. It is not an official Home Deck release. The separate [Veylora Mobile app](https://github.com/SelfBot2004/Tv-launcher-app) has its own repository and development track.

## Credits and third-party assets

Veylora TV builds on **Home Deck by Glidian** and retains upstream acknowledgements for **KIDŌ (Glidian)**, **cleanyourtv (Gathin)** and **dineshalphaque**. Home Deck also credits the **Michroma, Rajdhani, Saira and Share Tech Mono** typefaces. Weather data is provided by **[Open-Meteo](https://open-meteo.com/)**; wallpaper discovery uses **[Wallhaven](https://wallhaven.cc/)**.

Individual wallpapers remain the property of their respective creators, and third-party app logos remain the property of their owners. Credits do not replace permission or licence requirements.

**[Read the full credits and asset register](https://github.com/SelfBot2004/Personal-TV-Launcher/blob/halation/home-deck-foundation/docs/CREDITS-AND-ASSETS.md)**

## What Veylora is designed to do

- Provide an artwork-led TV homepage with clear, organised app rows.
- Offer fast, predictable D-pad and remote navigation.
- Discover and rotate film and television wallpapers through Wallhaven.
- Keep a local saved-media library separate from watch history and streaming services.
- Provide a discreet Local Hub for Scunthorpe and North Lincolnshire, including weather, Service 4 route information and links to official local services.
- Keep the interface consistent, readable and restrained, with dark surfaces and cyan focus accents.

Veylora is a launcher and media organiser. It does **not** provide films, television episodes or streaming content.

## Project status

<badge>Active development</badge>

The TV implementation is being developed on the `halation/home-deck-foundation` branch. The public `main` branch is kept separate; the development branch contains the current implementation, technical documentation and build instructions.

**[View the active TV development branch](https://github.com/SelfBot2004/Personal-TV-Launcher/tree/halation/home-deck-foundation)**

The active branch includes work on:

- Home Deck integration and Veylora branding.
- Wallpaper search, filtering, caching and encrypted API-key storage.
- Remote shortcuts and D-pad navigation.
- Control Centre, settings and Local Hub features.
- Automated validation and Android TV debug builds.

Features remain subject to testing on the target television. A successful automated build does not by itself confirm real-device compatibility.

## Device and remote

- **Target television:** Toshiba Digihome 50T21UHDA
- **Operating system:** Android TV 11
- **Remote:** Toshiba CT-8555

The four coloured remote keys are assigned to shortcuts in the development build: red for SmartTube, green for the native Live TV app, yellow to switch wallpaper purity modes, and blue for Stremio. App shortcuts depend on the relevant app being installed.

## Development and build information

The active branch contains the detailed [development roadmap](https://github.com/SelfBot2004/Personal-TV-Launcher/blob/halation/home-deck-foundation/docs/DEVELOPMENT-ROADMAP.md), [Veylora design system](https://github.com/SelfBot2004/Personal-TV-Launcher/blob/halation/home-deck-foundation/docs/VEYLORA-DESIGN-SYSTEM.md), build scripts and implementation notes.

The project uses GitHub Actions to validate project data and JavaScript and build the Android TV debug APK. The build instructions and requirements are maintained in the [development README](https://github.com/SelfBot2004/Personal-TV-Launcher/blob/halation/home-deck-foundation/README.md).

## Independence and licensing

Veylora is an independent community project. It is not affiliated with, endorsed by or sponsored by Glidian, Home Deck, Wallhaven, Google, Android or any streaming service. Product names, app names and logos are the property of their respective owners.

The Home Deck foundation is distributed under the MIT License. That licence does not automatically cover third-party logos, fonts under their own licences or wallpaper images. See the [full credits and asset register](https://github.com/SelfBot2004/Personal-TV-Launcher/blob/halation/home-deck-foundation/docs/CREDITS-AND-ASSETS.md) for attribution boundaries and outstanding checks.

---

*This repository's default branch is a public project overview. The active implementation remains on `halation/home-deck-foundation`; it has not been merged into `main` or declared a final release.*
