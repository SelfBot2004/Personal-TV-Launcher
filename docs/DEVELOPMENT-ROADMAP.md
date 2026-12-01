# Veylora TV development programme — Phases 1–7

This roadmap applies only to the Android TV launcher in this repository. Veylora Mobile is an independent project in [its own repository](https://github.com/SelfBot2004/Tv-launcher-app), with a separate codebase and build workflow.

**Scope boundary:** develop and refine the TV launcher through Phase 7. Final release/signing/publication and installation remain separate work requiring explicit authorisation. Do not merge this branch into `main` as part of this programme.

## Product rules

- Keep the interface clean, legible and content-led: consistent spacing, clear hierarchy, restrained cyan accents and minimal clutter.
- No permanent blur behind wallpapers. Keep artwork sharp; use subtle gradients only where text needs contrast.
- All primary TV flows must work with a D-pad and the Toshiba CT-8555 remote.
- Preserve Home Deck upstream history and licence notices.
- Do not put API keys or other secrets in source, commits, logs or APK constants.
- Do not invent device capabilities, local data, route geometry, departures or incident reports.
- A screen is not a completed feature: implement behaviour, persistence, error/empty/loading states and automated checks; document physical-device checks separately.

## Phase 1 — Stability and remote controls

- Verify cold/warm startup, restart recovery and wake-from-standby behaviour.
- Audit Back, Home, D-pad focus, OK/select, long-press and coloured remote keys.
- Verify red/green/blue shortcuts and yellow SFW/NSFW wallpaper toggle without stealing unrelated key events.
- Verify app launch/return for the apps installed by the user.
- Harden wallpaper cancellation, retries/backoff, bounded pagination/cache, stale results and rotation lifecycle.
- Keep the Wallhaven key encrypted with Android Keystore; migrate older local-only settings safely.
- Clear the currently displayed wallpaper when purity/style changes, preventing stale SFW/NSFW cross-over.
- Guard optional native bridge methods and unavailable network/provider states.
- Add diagnostics without logging API keys or personal data.

Acceptance: primary flows have visible focus; failed requests preserve the previous wallpaper; offline use remains functional; no duplicated timers/listeners; CI passes. Physical remote/device checks are recorded separately.

## Phase 2 — App management

Home Deck already supplies a favourites row, pin/unpin, ordering, grouping, rename/reset-name, hide/unhide and app information/uninstall actions. Verify and refine these rather than duplicating them.

- Verify favourites ordering, app drawer discovery and package-based identity.
- Ensure hidden apps can always be restored and are never uninstalled by hiding.
- Verify recent launches reflect actual launch events.
- Improve empty/unavailable states, missing icons and search/navigation where it materially helps.
- Provide a safe layout reset and persistent user choices.

Acceptance: changes persist; D-pad focus remains predictable after filtering, reordering and returning from an app.

## Phase 3 — Control Centre

- Show device model, Android version, display information and network status where public Android APIs permit.
- Show storage/memory information only where supported and meaningful.
- Add shortcuts to relevant Android system settings (all settings, picture, sound and network).
- Show the device model, Android version and available display dimensions.
- Provide safe refresh/recovery actions with confirmation for disruptive operations.
- Clearly label unsupported or permission-denied information; never simulate a setting change.

Acceptance: displayed values have known sources; settings shortcuts have a safe fallback; no privileged/hidden API dependency.

## Phase 4 — Homepage personalisation

- App-row visibility/order and a small number of layout presets (app spacing presets implemented: compact, standard and spacious).
- Optional clock/date and weather visibility (remaining).
- Accent palette, focus intensity and reduced-motion preference (accent cycling, focus intensity and reduced-motion controls implemented).
- Wallpaper interval, cinematic tag filter, SFW/NSFW purity mode and cache controls (implemented in Wallpaper controls).
- Restore defaults and persist settings safely (persistence implemented for appearance preferences; reset-to-default action remains).

Acceptance: preferences survive restart; focus and readability remain clear at TV distance; artwork remains sharp.

## Phase 5 — Local Hub

- Scunthorpe and North Lincolnshire weather with source and last-updated time. Current Open-Meteo conditions are integrated.
- Link to North Lincolnshire Council's Scunthorpe news page. Do not copy headlines without a permitted feed and attribution.
- Number 4 bus route summary is based on North Lincolnshire Council's published service map; link to the official route map and R2P live information portal rather than inventing departures.
- Keep the homepage entry compact; put detail in the Local Hub.

Acceptance: weather shows source and freshness; offline states are explicit; transport links are clearly external; no invented departures or route details. Live news and road incident feeds remain out of scope until permitted sources are confirmed.

## Phase 6 — RoadWatch

- Link to the council's official highways updates. A live incident feed remains unimplemented until a permitted, attributable data source is available.
- Distinguish official notices, confirmed closures and unverified public reports.
- Show source, age and verification state.
- Keep the homepage conditions strip discreet; provide detail in the Local Hub.
- Do not scrape services that prohibit it or imply all incidents are known.

Acceptance: no unsupported claims; every incident is sourced and timestamped; unknown/stale states are explicit. The current council-news link is not a live incident feed.

## Phase 7 — Device testing and refinement

Test on Toshiba Digihome 50T21UHDA / Android TV 11 with CT-8555 remote.

- Cold start, upgrade over development build, restart, sleep/wake and low storage.
- D-pad-only navigation, app launch/return and all coloured remote buttons.
- Offline, intermittent Wi-Fi, DNS failure, provider timeout, rate limit and expired credentials.
- 4K/display scaling, focus contrast, reduced motion and viewing distance.
- Long sessions, repeated panel opening, wallpaper cache growth, rotation and app switching.
- Permissions denied/revoked and unavailable native bridge functions.

Quality gates:
- CI builds the TV APK and validates JavaScript/catalogue.
- Add tests for wallpaper filtering/cache, persistence, parsing and error states as modules mature.
- Resolve crashers, focus traps, data loss, insecure behaviour and misleading status.
- Record CI-tested, device-tested and not-yet-tested status separately.

## Phase tracking

Update this roadmap and README after meaningful changes. Do not mark phases complete until acceptance criteria are met. Phase 7 is the endpoint of this authorisation; final release work remains separate.
