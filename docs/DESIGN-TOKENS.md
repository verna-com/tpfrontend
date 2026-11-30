# Design tokens

All interface colors, radii, spacing behavior and shadows are defined in `src/app/globals.css`; screens use semantic tokens rather than component-level hex values. The brand follows the TP Group identity: deep teal with white lettering (confirmed from the company logo), white as the neutral.

| Token                             | Light                                             | Dark                                  | Use                                                   |
| --------------------------------- | ------------------------------------------------- | ------------------------------------- | ----------------------------------------------------- |
| Canvas                            | `#EBF0F4`                                         | `#404040`                             | Main workspace background                             |
| Card                              | `#FFFFFF`                                         | `#525252`                             | Floating panels and surfaces                          |
| Muted                             | `#F3F6F9`                                         | `#5F5F5F`                             | Inner tiles, table header and quiet controls          |
| Ink / primary / brand             | `#101114` / brand teal `#004D5A`                  | `#FAFAFA` / `#004D5A`                 | Main text; teal brand on pills, marks and highlights  |
| Muted foreground                  | `#616B78`                                         | `#DEDEDE`                             | Supporting copy; checked against canvas/card surfaces |
| Accent (teal)                     | `#2E7D88`                                         | `#2E7D88`                             | Focus ring, progress, charts and restrained emphasis  |
| Teal ink (foreground)             | brand `#004D5A` / accent `#2E7D88`                | `#8FD4DE`                             | Icons, links and labels sitting on surfaces           |
| Hero gradient                     | `#6FC2CE` → `#2E7D88`                             | `#6FC2CE` → `#2E7D88`                 | One KPI hero card per screen only                     |
| Success / Warning / Danger / Info | `#0F6B3E` / amber / red / blue semantic variables | `#4ADE80` / accessible semantic tones | Always pair color with icon/text                      |
| Border                            | `#E3E8EE`                                         | `#707070`                             | Quiet hairlines; rely mostly on spacing               |

Dark mode uses a **medium-light neutral grey ramp** (Tailwind `neutral` scale, equal RGB, no tint): canvas `#404040` → shell `#4A4A4A` → card `#525252` → muted `#5F5F5F`. Brand/accent **fills** are identical in both themes (`#004D5A` / `#2E7D88`). Foreground teal uses separate ink tokens (`--brand-ink`, `--accent-ink`) that lighten to `#8FD4DE` on dark grey surfaces so icons, links and labels stay legible. Body text `#FAFAFA` on card keeps ~7:1 contrast; muted copy `#DEDEDE` keeps ~4.5:1.

The login brand panel uses the deep-teal `#003843` canvas with light-teal `#8FD4DE` highlights, mirroring the logo tile (dark teal board, white lettering).

## Shape, spacing and typography

The shell uses a 40px radius; cards use 24–28px; inner tiles use 16–20px; controls and badges are fully rounded. Shadows are intentionally soft (`--shadow-soft`, `--shadow-lift`). Spacing follows the 4px rhythm, with 20–24px between major content cards. Use 150–250ms ease-out motion and honor `prefers-reduced-motion`. Comfortable density is the default; compact density reduces table row height and font size globally through `data-density`.

Geist is loaded through `next/font`; page titles use bold, tight tracking, card titles are semibold, helper text is muted and table text is compact. Money and quantity values use tabular numerals. INR formatting follows editable locale settings and Indian lakh/crore grouping.

## Component and icon rules

Use the shadcn-style Radix primitives in `src/components/ui`; do not add a second component system. Import semantic icons through `src/lib/icons.ts`, with only Radix-based primitives permitted to use the map internally. Use named Lucide imports, 1.75 stroke and `currentColor`; 16px in controls/cells, 20px in navigation/topbar and 24px+ in empty states/page headings. Icon-only controls require accessible labels and shadcn Tooltip; decorative icons are `aria-hidden`. Status indicators include icon and text. Teal is a fill/focus/large-value accent, not small text on white. Keyboard focus uses the teal ring token.
