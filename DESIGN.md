# ResumeAI Design System

## Direction

ResumeAI uses a **Folded Materials Desk** visual world: a bright applicant-facing workbench where reusable experience material is treated like paper that can be folded toward a specific JD. The UI should feel practical, calm, and memorable: warm paper surfaces, visible creases, compact material sheets, clear confirmation states, and a workflow that never hides source truth behind AI output.

## Audience And Mode

- Audience: job seekers preparing reusable resume material and role-specific versions.
- Mode: Operate. The paper/fold metaphor supports orientation, but controls, state, and scanability outrank decoration.
- Core path: information library -> JD crease -> rewrite fold -> resume sheet.

## Palette

- Paper: `#fff8ef`
- Panel: `#fffdf8`
- Ink: `#1c1714`
- Vermilion action: `#c72413`
- Clay accent: `#c99573`
- Washi note: `#f2d9c8`
- Success: `#008766`
- Warning: `#a15c00`
- Muted text: `#7a6457`
- Crease line: `#d6b39b`
- Soft page field: `#f7efe5`

Use vermilion for primary action and active fold state, success only for saved/confirmed states, clay for secondary emphasis and chips, and warm ink for body text. Avoid blue-dominant admin UI, colored glow, decorative grid backgrounds, resume scoring visuals, or invented outcome proof.

## Type

Use a readable system-adjacent stack headed by `Avenir Next`, with `Noto Sans SC` for Chinese text. Headings should feel like strong paper labels rather than marketing headlines. Labels stay compact and direct. Avoid decorative all-caps eyebrow patterns.

## Components

- App shell: a narrow dark-ink rail with folded step markers and a warm paper top bar on mobile.
- Panels: 12-16px radius, warm paper background, single crease border, neutral soft offset shadow.
- Material sheets: subtle diagonal crease, source/state footer, and compact chips for skills, tags, pending claims, or counts.
- Inputs: white paper fill, crease border, 12px radius, vermilion focus ring.
- Primary buttons: vermilion fill, white text, 10px radius.
- Secondary buttons: white paper fill, crease border, warm ink text.
- Chips: warm washi pills with clay text; use success chips only for confirmed/saved state.
- Empty states: dashed crease border with calm helper copy and a clear next action.

## Route Guidance

- `/login` and `/register`: show the product as a folded-material workflow, not a generic auth card.
- `/library`: main material desk. Make profile, import, and experience blocks feel like editable sheets with source status.
- `/match`: treat the pasted JD as the crease guide; recommended experiences should explain why they fold toward the role.
- `/rewrite/[id]`: distinguish original snapshot, AI suggestion, pending claims, and user-confirmed text as separate paper states. Never imply resume scoring.
- `/resume/[id]`: preserve the A4 white-paper preview; editor chrome becomes the folding/assembly bench.
- `/settings`: quiet paper settings with destructive actions clearly separated in red.

## Constraints

Do not introduce resume scoring. Do not invent performance claims, hiring outcomes, or external proof. Product trust comes from clear material organization, truthful confirmation, and editable outputs.
