# Design tokens

All interface colors, radii, spacing behavior and shadows are defined in `src/app/globals.css`; screens use semantic tokens rather than component-level hex values. The official logo and accent color remain unconfirmed.

| Token                             | Light                                             | Dark                                  | Use                                                   |
| --------------------------------- | ------------------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| Canvas                            | `#EBF0F4`                                         | `#0B0D10`                             | Main workspace background                             |
| Card                              | `#FFFFFF`                                         | `#14171C`                             | Floating panels and surfaces                          |
| Muted                             | `#F3F6F9`                                         | `#1C2026`                             | Inner tiles, table header and quiet controls          |
| Ink / primary / brand             | `#101114` / `#010001`                             | `#F5F7FA`                             | Main text and high-contrast pill actions              |
| Muted foreground                  | `#616B78`                                         | `#9AA4B2`                             | Supporting copy; checked against canvas/card surfaces |
| Accent (provisional)              | HHYS reference orange `#F95B15`                   | `#F95B15`                             | Focus ring, progress, charts and restrained emphasis  |
| Hero gradient                     | `#FE9968` → `#ED5515`                             | `#FE9968` → `#ED5515`                 | One KPI hero card per screen only                     |
| Success / Warning / Danger / Info | `#0F6B3E` / amber / red / blue semantic variables | `#4ADE80` / accessible semantic tones | Always pair color with icon/text                      |
| Border                            | `#E3E8EE`                                         | `#2A3038`                             | Quiet hairlines; rely mostly on spacing               |

## Shape, spacing and typography

The shell uses a 40px radius; cards use 24–28px; inner tiles use 16–20px; controls and badges are fully rounded. Shadows are intentionally soft (`--shadow-soft`, `--shadow-lift`). Spacing follows the 4px rhythm, with 20–24px between major content cards. Use 150–250ms ease-out motion and honor `prefers-reduced-motion`. Comfortable density is the default; compact density reduces table row height and font size globally through `data-density`.

Geist is loaded through `next/font`; page titles use bold, tight tracking, card titles are semibold, helper text is muted and table text is compact. Money and quantity values use tabular numerals. INR formatting follows editable locale settings and Indian lakh/crore grouping.

## Component and icon rules

Use the shadcn-style Radix primitives in `src/components/ui`; do not add a second component system. Import semantic icons through `src/lib/icons.ts`, with only Radix-based primitives permitted to use the map internally. Use named Lucide imports, 1.75 stroke and `currentColor`; 16px in controls/cells, 20px in navigation/topbar and 24px+ in empty states/page headings. Icon-only controls require accessible labels and shadcn Tooltip; decorative icons are `aria-hidden`. Status indicators include icon and text. Orange is a fill/focus/large-value accent, not small text on white. Keyboard focus uses the orange ring token.
