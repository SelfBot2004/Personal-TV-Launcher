# Veylora shared visual system

This specification is shared by the two independent Veylora applications. Keep the identity consistent without forcing the phone app to imitate the television layout.

## Core palette

| Token | Value | Use |
|---|---|---|
| Night | `#07090F` | Main background |
| Deep navy | `#080E17` | Recessed surfaces and overlays |
| Panel | `#121E2B` | Cards, sheets and panels |
| Raised panel | `#182636` | Selected or elevated card surfaces |
| Row | `#101B27` | Lists and secondary rows |
| Cyan | `#5EF6FF` | Brand accent, active state and focus |
| Accent fill | `#17434A` | Selected-state background |
| Primary text | `#F4F8FB` | Main content |
| Muted text | `#91A5B3` | Supporting information |

Do not introduce unrelated bright accent colours. Cyan is an accent, not a background for large areas. Keep gradients subtle and within the navy palette.

## Shared visual language

- Dark navy surfaces, clear contrast and restrained cyan focus.
- Consistent rounded cards and controls; avoid excessive borders, glow or glass effects.
- Clear text hierarchy: one strong heading, concise supporting copy and small uppercase metadata where useful.
- Use motion only to clarify state changes; respect reduced-motion preferences.
- Use the Veylora mark and the same cyan treatment for product identity.
- Keep labels literal and avoid decorative symbols that render inconsistently across devices.

## Different screens, same product

**Veylora TV**
- 10-foot layout, large typography, generous spacing and artwork-first composition.
- Every interactive element must be reachable and understandable with the D-pad and Back key.
- Focus is visible using the cyan accent; do not rely on hover or colour alone.
- Keep panels compact and secondary to the wallpaper and app artwork.

**Veylora Mobile**
- Touch-first Compose layout, compact cards and native Android navigation.
- Preserve comfortable touch targets, readable text and normal phone scrolling.
- Use the same palette, accent and tone, but do not copy TV rows, remote controls or oversized 10-foot spacing.
- Remain useful without the television being paired or powered on.

## Product boundaries

The TV launcher and phone app have separate repositories, application IDs, build pipelines and local storage. They currently share a starter media catalogue and visual identity, not live data synchronisation. Do not imply pairing, remote control, screen viewing or file transfer until those features are implemented and tested.
