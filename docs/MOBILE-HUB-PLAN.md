# Veylora Mobile — All-in-One Hub Plan

## Product direction

Veylora Mobile is an independent, all-in-one Android utility and media hub. It is not a phone-sized copy of Veylora TV. It should remain useful when the television is switched off or unavailable. Shared branding and selected data are welcome; matching screens, navigation and feature parity are not requirements.

The phone app is a normal Android application. It must not replace the Android Home screen or intercept the system Home button.

## Proposed mobile sections

1. **Home** — configurable shortcuts, recent transfers, last-used tools, TV connection status and useful device summaries.
2. **TV Remote** — authenticated pairing, touch/D-pad control, OK, Back, Home, volume, mute, playback and text input. A resizable full-screen home-screen widget should use the same connection layer.
3. **TV View** — view the TV screen on the phone when the TV receiver and capture permission are active. Clearly distinguish screen viewing from remote control. Expect local-network latency; do not promise capture of DRM-protected streaming apps or protected surfaces.
4. **Files & Transfer** — browse permitted phone files, upload/download between phone and paired TV, transfer progress, queue, cancel/retry, folder selection and clear device identity. Use explicit user selection and authenticated encrypted transport; never expose an unauthenticated file server.
5. **Effects Studio** — an organised, searchable effects library with preview, favourites, adjustable controls and presets. Categories should include:
   - CRT: scanlines, phosphor mask, curvature, bloom, vignette, barrel distortion, RGB convergence and flicker.
   - VHS/analogue: tape noise, tracking errors, chroma bleed, colour drift, head-switching noise and time-base wobble.
   - Film: grain, gate weave, dust, scratches, halation, fade and projector flicker.
   - Glitch/digital: RGB split, pixel sorting, block corruption, datamosh-style transitions and pixelation.
   - Colour/lens: monochrome, sepia, bleach bypass, saturation, contrast, hue, posterise, chromatic aberration, fisheye and blur.
   - Display: aspect ratio, crop, stretch, sharpness and simulated display profiles.
6. **Media & Library** — local media playback, media organisation, saved items and watchlists, separate from any claim to provide streaming content.
7. **Utilities** — useful small tools such as QR scanning for pairing, clipboard/text send to TV, network/device diagnostics, storage overview, media metadata and optional local notes.
8. **Everyday power tools** — a privacy-first toolbox for tasks that usually require several separate apps:
   - Universal share-in/share-out hub, share history and quick actions.
   - Clipboard organiser with pinned snippets, text cleanup, QR generation and one-tap send to paired TV (clipboard access remains permission- and Android-version-aware).
   - Batch file tools: rename, move, copy, compress/extract common archives, image resize/compress, PDF merge/split and file hashing.
   - Duplicate-file finder with a review step before deletion; never auto-delete.
   - Private local vault for user-selected files, protected by device authentication and encrypted storage.
   - Document scanner with crop, perspective correction, OCR and searchable PDF export.
   - Media tools: metadata inspector, subtitle file organiser, audio extraction/conversion where formats and licences permit, and video trim/compress.
   - Local network toolkit: device discovery with consent, ping/latency checks, Wi-Fi details where Android permits, QR-based Wi-Fi sharing and transfer speed test.
   - App shortcuts, Android Quick Settings tile and share-sheet target for common Veylora actions.
   - Optional offline notes, temporary file drop and secure one-time sharing on the local network.
   - Accessibility helpers: text size preview, image colour sampling, contrast check and read-aloud for selected text.

These are candidates, not a commitment to ship every tool at once. Prioritise reliable, offline-capable features that can be implemented with normal Android permissions. Avoid pretending Veylora can silently read all clipboard contents, inspect other apps, alter system-wide audio or bypass Android scoped-storage and privacy restrictions.

Navigation and the final grouping should be settled after a usable feature inventory and screen-flow design, not by copying the TV tabs.

## Effects sourcing and technical rules

Build an effects catalogue from a broad range of reputable open-source projects and original shaders. Research projects such as AndroidX Media3, GPU shader examples and established image/video processing libraries. Do not copy code or assets merely because they are publicly visible.

For every imported effect or shader, record its upstream URL, author, exact version/commit, licence, required attribution, modifications and compatibility notes. Prefer permissive licences compatible with redistribution; isolate incompatible or unclear material and do not ship it until reviewed. The catalogue should support original Veylora effects as well as properly attributed third-party contributions.

### Effect stacks and editing controls

Effects are non-destructive, stackable nodes in an ordered processing chain. Users must be able to:

- Add multiple effects and reorder them with drag-and-drop; processing order must be visible and predictable.
- Enable/disable each effect with a bypass switch, remove it, duplicate it and reset its parameters.
- Adjust each effect independently using clearly labelled sliders, toggles, numeric values and colour pickers where appropriate.
- Set per-effect opacity/intensity, blend mode where supported, and optional masks/regions so an effect can target only part of the image.
- Expand an effect to reveal simple controls first, with advanced controls available on demand.
- Compare before/after, bypass the whole stack, solo/preview a single effect, and undo/redo changes.
- Save named stacks as presets, favourite them, duplicate/rename/delete them, and import/export portable preset files.
- Apply a stack to a still image or video, and optionally save reusable looks for live camera input where supported.
- Show estimated performance cost and warn when a stack is too demanding; offer draft/standard/high preview quality and render at the best supported export quality.
- Keep project state autosaved, with a clear reset-to-original action.

The editor should offer both a quick mode (choose a look, adjust strength) and an advanced mode (ordered effect stack and detailed controls). Keyframe animation of supported parameters is a later capability, not a prerequisite for the first usable release.

Effects should have human-readable names, short descriptions, category tags, preview thumbnails, adjustable parameters, performance cost and supported input/output types. The stack model should be data-driven so new effects can be added without redesigning the editor. Keep effect metadata separate from shader implementation.

Use AndroidX Media3 for playback and export where appropriate, with a custom GPU/shader pipeline for effects not covered by built-ins. Media3 supports ordered video-effect sequences and previewing effects through ExoPlayer; custom GL shader programs can provide bespoke CRT/VHS looks. Keep preview and export behaviour aligned where possible. Mark unsupported sources honestly: DRM-protected playback, external players and arbitrary third-party apps cannot be assumed to expose frames to Veylora.

## TV viewing and connection architecture

The TV needs a companion receiver/service before the phone can control it, receive files or view its screen. Design one authenticated pairing and transport layer shared by the in-app remote, widget, transfer and TV-view features.

Pair using a QR code or short-lived PIN with explicit confirmation on both devices. Authenticate every session, encrypt traffic, restrict commands and file operations to paired devices, expire/revoke pairings, and avoid open LAN endpoints. Keep the service lifecycle and Android TV background-execution limits in mind.

Screen viewing requires an explicit TV-side capture flow and a streaming transport with adaptive quality, pause/stop controls and clear connection state. Android MediaProjection/capture consent and TV firmware support must be validated. DRM-protected apps and secure surfaces may be unavailable; this is a platform restriction, not a bug Veylora can promise to bypass.

## Delivery order

### Stage A — Product foundation
- [x] Replace the catalogue-first landing screen with an independent mobile dashboard and navigation.
- [x] Keep the catalogue and saved-media list as one part of the app rather than its entire purpose.
- [x] Add a local autosaving scratchpad that works offline without a TV connection.
- [ ] Add settings, permission explanations, error states and broader offline behaviour.

### Stage B — Connection and remote
- Implement TV receiver discovery and QR/PIN pairing.
- Implement authenticated command transport.
- Build the in-app remote and reusable connection layer.
- Add the full-size Android home-screen widget using that same layer.

### Stage C — File transfer
- Add phone file picker, paired-TV destination picker, transfer queue and progress.
- Add TV-to-phone download and clear transfer history controls.
- Validate interruption, retry, large files, storage permissions and device removal.

### Stage D — Effects Studio
- Create the effect catalogue schema and licence register.
- Build preview player and shader pipeline.
- Add CRT, VHS, film, glitch and colour effects in labelled groups.
- Implement ordered, editable effect stacks: drag reorder, per-effect bypass, duplicate/remove/reset, intensity, blend mode and masks where supported.
- Add before/after, single-effect preview, undo/redo, autosave and named stack presets.
- Add sliders/toggles, favourites and export.
- Add image and video workflows first; camera/live input only where supported.
- Benchmark on the user's phone; provide low/medium/high quality modes.

### Stage E — TV View and utilities
- Implement TV-side capture consent and receiver.
- Stream to the phone with adaptive quality and visible latency/quality state.
- Add QR, clipboard/text send, diagnostics and other useful utilities based on actual demand.
- Add selected everyday power tools: batch file operations, archive support, duplicate review, document scanning/OCR, media metadata and local network diagnostics.
- Add Android share-sheet and Quick Settings integrations where useful and permitted.

### Stage F — integration and validation
- Test on the user's Android phone and Toshiba Android TV 11.
- Test pairing security, reconnects, background behaviour, permissions, transfer integrity, DRM limitations, thermal load, battery and accessibility.
- Keep TV and phone APKs separate. Do not merge to main or call the work release-ready before device testing.

## Current implementation status

The native Compose phone app now has an independent everyday-hub dashboard, catalogue, saved-media list and an offline autosaving scratchpad. The wider all-in-one hub, TV receiver, authenticated pairing, file transfer, TV screen viewing, stackable Effects Studio, power tools and widget remain planned and are not implemented. Do not describe them as working until code and target-device tests confirm them.
