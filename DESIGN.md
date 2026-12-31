---
world: epochdraft-instrument-panel
mode: operate
---

# EpochDraft design system

## Visual thesis

EpochDraft is a scientific computing workbench with the calm precision of a lab log: pale mineral surfaces, ink-like text, crisp rules, and restrained signal colors. The page should feel like an instrument being read, not a marketing dashboard being admired.

## Composition

- Desktop-first instrument shell: a narrow workflow rail, a flexible build surface, and contextual side panels.
- The workspace moves through five explicit steps: Dataset, Preprocessing, Model Studio, Code Preview, and Export.
- Use full-width regions and bordered separators instead of stacks of floating cards.
- The primary action is selection and comparison; secondary controls stay close to the data they modify.

## Color tokens

| Token | Value | Use |
| --- | --- | --- |
| `--canvas` | `#eef2ef` | app background |
| `--surface` | `#f8faf7` | workspace surfaces |
| `--surface-strong` | `#ffffff` | focused controls and selected rows |
| `--ink` | `#17221f` | primary text |
| `--muted` | `#5e6d67` | supporting text |
| `--line` | `#d5dfda` | dividers and borders |
| `--line-strong` | `#b6c5be` | focused boundaries |
| `--accent` | `#1769d1` light / `#69a8ff` dark | selected state, primary action, scientific signal |
| `--accent-soft` | `#e1edff` light / `#1c3962` dark | selected state tint |
| `--accent-2` | `#4149b8` light / `#9298ff` dark | secondary model/flow signal |
| `--signal` | `#d66c22` light / `#f09255` dark | attention, output edge, caution |
| `--success` | `#187d5a` light / `#63d4a3` dark | ready state and validated configuration |
| `--danger` | `#bd3d42` light / `#ff8a8f` dark | parse errors and blocked configuration |

## Type

- UI and prose: `IBM Plex Sans`, `Segoe UI`, `system-ui`, sans-serif.
- Data and code: `ui-monospace`, `SFMono-Regular`, `Cascadia Code`, monospace.
- Display headings use strong weight and tight tracking; numbers use tabular numerals.
- Labels are sentence case. Uppercase is reserved for tiny metadata and status markers.

## Shape and depth

- Radius: 10px for panels, 7px for controls, full pill only for compact status markers.
- One elevation language: 1px rules define most surfaces; a single low, soft shadow is reserved for the compare tray.
- Avoid gradients, glass, decorative blur, and hard-offset shadows.

## Interaction language

- Signal color is semantic: blue means selected/configured, indigo means secondary structure, orange means attention, red means failure.
- Hover is a subtle surface tint and line shift. Focus uses a 2px blue ring with an offset.
- Charts are information-bearing: selection changes the chart and inspector; they are not decoration.
- Motion is short and functional; reduced motion preserves the state change without transitions.

## Responsive rules

- At 1050px the two-column studio collapses its visual side panels.
- At 780px the rail becomes a compact top bar, generated files become a horizontal list, and build surfaces stack.
- At 480px configuration fields become one column and editor actions reduce to icon-first controls.
- Touch targets remain at least 44px high.

## Content rules

- Say what the control does: `Add to compare`, `Export snapshot`, `Open run logs`.
- Call out the synthetic nature of the sample dataset in the shell and empty/error states.
- Never invent customer, benchmark, or production telemetry claims.
