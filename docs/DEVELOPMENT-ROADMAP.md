# Veylora development programme — through Phase 7

This is the active delivery plan for the development branch. It covers both applications while keeping them separate: Veylora TV remains a remote-first launcher; Veylora Mobile remains an independent, touch-first utility and media hub.

**Scope boundary:** work through Phase 7 (device testing and refinement). Phase 8 (final release, signing, publication and installation of the final build) is deliberately out of scope until explicitly authorised. Do not merge this branch into `main` as part of this programme.

## Product rules

- Keep the interface clean, legible and content-led. Prefer whitespace, consistent spacing, restrained cyan accents and a small number of clear actions.
- No permanent blur behind TV wallpapers. Keep artwork sharp; use only subtle gradients where text needs contrast.
- TV controls must be usable with a D-pad and the Toshiba CT-8555 remote. Phone controls must be touch-first and accessible.
- Do not make the phone app a scaled-down TV launcher. Share branding and authenticated connection services, not screen layouts.
- Do not invent data, availability, route geometry or device capabilities. Show source, freshness and uncertainty for live information.
- Respect Android permissions, scoped storage, DRM, capture consent, background limits and third-party licences.
- A feature is not complete because a screen exists. It needs a working implementation, error/empty/loading states, persistence where appropriate, automated checks and a documented device test.
- Preserve Home Deck upstream history and licence notices. Keep Wallhaven credentials out of source, commits, build logs and APK constants.

## Phase 1 — TV foundation and stability

**Goal:** make the current launcher dependable before adding more homepage complexity.

Work:
- Verify cold start, warm start, restart recovery and behaviour after the TV wakes from standby.
- Audit Back, Home, D-pad focus, OK/select, long-press and coloured remote-button mappings.
- Confirm the red/green/blue shortcuts and yellow SFW/NSFW toggle do not steal unrelated keys or leave focus lost.
- Verify app launch and return behaviour for the apps already installed by the user.
- Audit wallpaper request cancellation, retry/backoff, metadata-cache bounds, stale cache handling and rotation timers.
- Add defensive handling for missing native bridge methods and unavailable network/API services.
- Add structured diagnostics that do not log API keys or personal data.

Acceptance:
- No keyboard trap or invisible focus state in primary flows.
- A failed wallpaper request leaves the previous wallpaper visible and provides a recoverable state.
- Launcher remains usable offline and after a failed provider request.
- No repeated timers/listeners after reopening panels.
- CI passes; physical remote and TV checks are recorded separately.

## Phase 2 — App management

**Goal:** make installed apps easy to find and organise without cluttering the home screen.

Existing foundation: the pinned Home Deck source already provides a seven-slot favourites row, pin/unpin, D-pad reordering within favourites and app groups, package-keyed order persistence, rename/reset-name, hide/unhide, app information and uninstall actions. Phase 2 should verify and refine these inherited controls rather than duplicate them.

Work:
- Verify the existing compact favourites row with pin/unpin and deterministic ordering.
- A complete app drawer with predictable grouping and a quick way to find installed apps; add search only if the existing Jump To/app navigation does not already cover it.
- User-controlled reorder, hide/show and optional small groups/categories.
- Recently launched apps based on actual launch events, clearly separate from saved media (Home Deck already tracks recent launches; validate this on-device).
- Preserve app identity by package name rather than display label.
- Empty, loading, unavailable and uninstall states; hidden apps remain accessible in management.
- Safe defaults and a reset-layout action.

Acceptance:
- Changes persist across launcher restart.
- Hidden apps are not uninstalled and can always be restored.
- D-pad navigation remains predictable after filtering, reordering and returning from an app.
- App discovery is resilient to missing icons and renamed labels.

## Phase 3 — Control Centre

**Goal:** provide a small, reliable entry point to device information and Android settings.

Work:
- Device model, Android version, display resolution and current network status where Android exposes them.
- Storage overview and memory information only where supported by public APIs.
- Direct shortcuts to relevant Android system settings.
- Refresh/recovery actions with confirmation for disruptive operations.
- Clear unavailable/permission-denied states; do not pretend to change settings when Android blocks it.

Acceptance:
- Every displayed value has a known source and is labelled unavailable if it cannot be read.
- Settings shortcuts open the intended system page or a safe general settings fallback.
- No privileged or hidden API dependency.

## Phase 4 — TV homepage personalisation

**Goal:** let users tune the home screen without turning settings into a second launcher.

Work:
- App-row visibility/order and a small number of layout presets.
- Clock/date and optional weather visibility.
- Accent palette, focus intensity and reduced-motion preference.
- Wallpaper interval, content mix, cinematic tag filter, purity mode and cache controls.
- Restore defaults and persist preferences safely.

Acceptance:
- Preferences survive restart and are applied consistently.
- Readability and focus contrast remain adequate for a television viewed at distance.
- No visual setting reduces D-pad clarity or causes artwork blur.

## Phase 5 — Local Hub and RoadWatch

**Goal:** offer useful local context without dominating the TV homepage.

Work:
- Scunthorpe and North Lincolnshire weather with attribution and last-updated time.
- Local headlines from permitted feeds with source, timestamp and duplicate handling.
- Number 4 bus information and a route map, after validating the actual route and stop sequence from authoritative transport data.
- RoadWatch route conditions for relevant roadworks and reported incidents only when a permitted, attributable source exists.
- Clearly distinguish confirmed closures, official notices and unverified public reports.
- Compact homepage strip; details live in the Local Hub.

Acceptance:
- Every live item shows source and freshness.
- No unsupported claim that all incidents are known or that a report is confirmed.
- Route geometry and stops are verified before publication.
- Stale/offline data is labelled; no invented departures or incident reports.
- No scraping of services that prohibit it.

## Phase 6 — Independent native mobile hub

**Goal:** turn the current catalogue scaffold into a useful Android app even when the TV is off.

Delivery order:
1. Independent dashboard, navigation, settings, offline states and accessibility.
2. Useful local-first tools: notes, share/text utilities, QR tools, file information and device/network diagnostics.
3. Effects Studio foundation: image import, non-destructive ordered effect stack, per-effect controls, bypass/reorder/remove, before/after, undo/redo and saved presets.
4. CRT/VHS/film/glitch/colour effects implemented with original shaders or correctly licensed dependencies. Record source, exact version, licence, attribution and modifications for each imported effect.
5. Authenticated TV pairing (QR or expiring PIN, explicit confirmation on both devices), encrypted local-network transport, revocation and device identity.
6. Touch remote and resizable home-screen widget using the same transport.
7. Secure file transfer with progress, queue, cancel/retry and explicit folder/file selection.
8. Optional TV screen view only after TV-side capture consent and hardware validation; DRM-protected surfaces must be reported as unsupported.
9. Media tools and power tools in a prioritised, permission-respecting set: batch rename/copy, archive handling, image resize, PDF merge/split, document scan/OCR, media metadata, subtitle organisation and duplicate review.

Acceptance:
- Phone UI remains independent from TV UI and works with no paired TV.
- Notes, presets and preferences persist locally.
- Effect controls modify the preview and export consistently; unsupported operations are not presented as working.
- Pairing is authenticated, revocable and encrypted; no open unauthenticated LAN server.
- File operations require user selection and never silently delete or overwrite.
- TV viewing has an explicit capture permission flow and honest DRM limitations.
- Imported code/assets have a recorded compatible licence and attribution.

## Phase 7 — Testing, accessibility and refinement

**Goal:** make both development builds stable on the actual devices and in normal daily use.

Test matrix:
- Toshiba Digihome 50T21UHDA / Android TV 11 with CT-8555 remote.
- Android phone, including the user's Galaxy A15 target.
- Cold install, upgrade over an earlier development build, restart, sleep/wake and low-storage conditions.
- Offline, intermittent Wi-Fi, DNS failure, provider timeout, API rate limit and expired credentials.
- D-pad-only TV navigation; touch, back gesture, keyboard and screen-reader basics on mobile.
- Large text, display scaling, portrait/landscape and reduced-motion settings.
- Long sessions, repeated panel opening, image cache growth, transfer interruption and app process recreation.
- Permissions denied/revoked, unavailable TV, revoked pairing and capture cancellation.

Quality gates:
- CI builds both APKs and runs JavaScript/catalogue validation.
- Add unit tests for parsers, persistence, effect-stack operations, route/data freshness and pairing protocol as those modules arrive.
- Add UI/instrumentation tests for core navigation and critical error states where practical.
- No secrets in repository history, logs or generated artifacts.
- Record device-tested, CI-tested and not-yet-tested status separately.
- Resolve crashers, focus traps, data loss, insecure transport and misleading status before calling a milestone complete.

## Phase tracking

Keep a concise checklist in project notes and update the README status after each meaningful implementation. Do not mark a phase complete until its acceptance criteria are met. Phase 7 is the endpoint of this authorisation; Phase 8 release work remains separate.
