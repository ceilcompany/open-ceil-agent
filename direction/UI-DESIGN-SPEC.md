# ceil agent — UI Design Spec

Living document for the ceil agent interface. Maintained by Kimi (UI design + implementation).
The app engine is being built separately (Codex); this document is the source of truth for
**what the UI looks like, what it does, and why each decision was made** — so the reasoning
is never lost when the mockup becomes the real app.

- Mockup (single-file HTML): `D:\Ceil Agent\direction\ceil-agent-ui.html`
- Avatar assets: `D:\Ceil Agent\direction\avatars\agent-1..8.png`
- Owner: koii
- Last updated: 2026-08-25

---

## 1. Product identity

- **Name:** `ceil agent` — always lowercase, monospace, wide letter-spacing.
- **Wordmark treatment:** two-tone — `ceil` in muted gray, `agent` brighter, with a clear
  word gap (wider than the letter-tracking so the space never disappears visually), followed
  by the signature **blinking orange block cursor** inherited from the granular reference.
- **Why:** the reference ("granular") was a single word; "ceil agent" is two, and the owner
  wanted it neat — two tones make the word boundary read instantly without a logo mark.
- **Accent color:** orange `#ff5e1e`, used sparingly (cursor block, active states, meters).

## 2. Surfaces & color

| Token | Value | Used for |
|---|---|---|
| `--bg-page` | `#0f1012` | area outside the app window |
| `--bg-window` / `--bg-panel` | `#151618` | **everything inside the window — one seamless shade** |
| `--bg-raised` | `#1e1f23` | cards, chips, selected rows, input bar |
| `--bg-hover` | `#232428` | hover states |
| `--border` / `--border-soft` | `#27282e` / `#1e1f24` | hairlines |
| accent / green / red | `#ff5e1e` / `#43d07e` / `#f0564f` | actions, success, file links |

**Decisions & why:**
- The base tone `#151618` was sampled pixel-exact from the owner's reference screenshot.
  Pure black was tried and rejected — "too dark"; the target is a *slight grayish, relaxing* tone.
- Background and section surfaces share the **same** shade on purpose. Sections are defined
  by thin rounded borders and gaps, not by shading differences. The owner explicitly asked
  for "one seamless background".
- **No dividing line under the title bar** — an earlier version had one and it was called
  out as ugly. The title bar flows seamlessly into the window.

### Production token contract (milestone 4 item 2 — decision made 2026-08-25, owner-delegated to Kimi)

- **Production adopts Codex's semantic token contract as the token API**: the
  `--ceil-color-*` names and rules in `docs/design/m03/m03-i02-original-design-tokens.md`,
  including its normative accessibility contrast corrections. This spec +
  `ceil-agent-ui.html` remain the **binding visual source of truth** for how the
  interface looks; the contract is how those looks are named and consumed in code.
- **Precedence:** where the two disagree, semantic token names win for implementation,
  mockup values win for appearance. Contrast-corrected pairs supersede any spec literal
  that fails 4.5:1 (normal text) or 3:1 (meaningful control boundaries).
- **Normative corrections adopted verbatim:** muted/disabled text `#9AA2AD` dark /
  `#5E6774` light (≥4.5:1 on every foundation fill); meaningful control boundaries
  `#748398` dark / `#74808E` light (≥3:1 on every foundation fill).
- Known live consequence: the legacy `--background` fill (`#171717`) inside assistant-ui
  breaks the seamless-shade rule — neutralized with a scoped override in
  `ceil-shell.css` (`.ceil-chat .aui-thread-root`, `.ceil-chat .aui-thread-viewport-footer`
  → transparent). Verified by pixel sample: all cards `#151618`.

## 3. Layout — floating detached cards

The window is a row of **four detached cards** with 10px gaps and `12px` corner radius on
**all four corners** of each card:

1. **Icon rail** (62px) — projects / OSes. Cosmic OS (purple diamond) is the demo project;
   Nova, Atlas, Echo sit beside it. Clicking switches the active ring. This is *project
   switching*, not navigation. Rail footer (bottom, after the spacer): an **inset divider**
   (22px, centered, never touches the rail's outer border — owner's standing rule for
   divider lines), then **Roadmap** (hierarchy glyph: one node branching to three —
   echoes the Director→task-team tree), then **Settings** (gear).
2. **Sessions sidebar** (234px) — current project (COSMIC OS), New session, session list.
3. **Chat column** (flexible) — the workspace. See §6.
4. **Browser / preview panel** (336px) — address bar, zoom toolbar, content viewport,
   progress bar. Will host more features later (file search etc.).

**Why:** the owner rejected "attached like the generic designs" — each section must read as
its own rounded card floating on the shared background.

**Production translation (owner, 2026-08-25, revised same-day):** the mockup is a fixed
1240×760 window; the real app runs fullscreen (~1920px). The first pass scaled ALL chrome
×1.3 — owner review: too big, lost the mockup's calm density. The settled rule is a **hybrid
scale**: panel **widths stay 1:1 with the mockup** (icon rail content sized to a 72px rail,
sessions sidebar **234px**, preview panel **336px**) and the flexible chat column absorbs the
extra fullscreen width; the remaining chrome (titlebar, rail, icons, type, gaps) is scaled
**×1.15** for fullscreen legibility (rail 62→72, titlebar 40→46, gaps 10→11, radius 12→13).
The mockup base values remain the design truth; `ceil-shell.css` keeps each base value in a
comment beside its scaled value.

## 4. Panel visibility (title-bar toggles)

- **Left toggle** (panel-left icon, beside the traffic lights): opens/closes **only the
  sessions sidebar**. The icon rail always stays.
- **Right toggle** (panel-right icon, directly beside the `v0.3.30` version number — tight
  gap, per owner): opens/closes **only the preview panel**.
- **The chat column has NO toggle and must always remain visible** — non-negotiable owner
  requirement. Chat is the flexible column; it stretches to fill when panels close.
- A toggle dims when its panel is closed.
- **Window controls:** the title bar carries **real traffic lights** (red = close,
  yellow = minimize, green = maximize/restore) at its far left — the native OS title bar is
  removed entirely (`decorations: false`). On macOS the system overlay lights are used
  instead and the custom dots are not rendered.
- **Expanded mode:** when either panel is closed, the chat content (messages, tool cards)
  drops its narrow reading width and fills the full chat width. When both panels are open,
  content returns to the calm narrow column.

## 5. Sessions sidebar

Row anatomy (left → right): **shape avatar → status icon → session name → #hotkey**

- **Avatars:** blob shapes with eyes, extracted from the owner's reference picker and stored
  as transparent PNGs (`avatars/`). The source system (see picker screenshot) is
  **8 shapes × ~11 colors** (white, brown, red, orange, amber, green, teal, blue, purple,
  pink, gray; pink is the default/selected).
- **Recoloring is programmatic** — shapes are clean fills on transparency, so any shape can
  be rendered in any palette color without new assets.
- **Status markers (semantics — keep):** **dot-matrix loader** = **agent currently working,
  not finished**; **white dot** = **agent completed its work** (2026-08-24: owner changed
  the completed marker from green to white; rendered in the UI's calm off-white
  `--text #e9eaee`, not harsh pure white — same change applied to the Home page
  agent-tile badge).
  (2026-08-24: the 🔥 fire icon was **replaced** — owner judged it generic/borrowed. The
  working marker is now the **dot-matrix variant** from the beui.dev loader set the owner
  provided: 3×3 grid, diagonal wave — opacity 0.2→1→0.2 + scale 0.7→1→0.7, per-cell delay
  = (x+y)/4 × cycle, accent-colored. Ported to pure CSS for the mockup — no JS, no deps;
  `prefers-reduced-motion` falls back to a calm opacity pulse exactly like the source
  component. In production, use the real `Loader` component with `variant="dot-matrix"`.)
- Current assignments: Orchestration = white circle · Designer = purple · Content creator =
  pink · Data analyst = blue · Personal assistant = green · Founder Brain = orange.
  Shapes 7 (flower) and 8 (teardrop) are spare for future sessions.
- Session name size is deliberately small (12.5px) — owner likes it; don't inflate it.

### Sessions management (chat tab bar, right side)

`[ + ]  [ ✏️ ]  [ ▾ current session title ]  [ artifacts ]`

- **Agents are persistent. Sessions are not agents.** The sidebar lists persistent agents
  (Orchestration, Designer, …). Each agent owns its **own isolated set of sessions** — its own
  workspace, memory, and identity. Opening the Designer shows only Designer's sessions,
  never Orchestration's. Isolation is a hard requirement.
- **Session titles are auto-generated** from the conversation (e.g. "Respond to greeting",
  "Business Hierarchy Titles", "OpenHuman Source Import Plan", "Computer Access
  Clarification" — from the owner's Recents reference). The dropdown shows **session names
  only** — no agent names, no avatars.
- The Session button shows the **current session's title**; the chevron sits left of it.
- **+** creates a fresh empty session for the active agent. **✏️** renames the current
  session inline. There is **no archive icon in the tab bar** (owner removed it as
  redundant) — archiving lives in the dropdown.
- **▾ dropdown:** lists the active agent's sessions; the current one is accent-marked;
  each row shows an archive icon on hover. Archiving a session removes it from that
  agent's list instantly and never touches the agent. Switching sessions restores that
  session's chat content.
- **Future (owner-specified):** rapid multi-archive — open the dropdown, click through many
  sessions, each archives and hides instantly. Built for very long session lists.

### "Boss sessions" → superseded

Replaced by the full **Director role — delegation system** (see its own section below).
Promotion is by right-click on any persistent agent; the task team spawns as a sidebar
tree.

## 6. Chat column

- Tabs: **Chat** (active, orange glyph) / **Terminal** (#0 badge, fake `gran` session).
- **Message alignment: user right, agents left.** Agent messages (and tool cards) sit on
  the **left**; the **user's own messages are right-aligned** bubbles. Owner corrected this
  twice (2026-08-24): centered was wrong, then all-left was wrong — the final, explicit
  rule is **user = right, agent = left**. In expanded mode agent messages may go full
  width, but user bubbles keep their capped width so they stay neat on the right.
- Tool cards (higgsfield, publer): logo tile + name + green ✓ status, mono status text.
- File links in red with a play affordance (`cosmic-ugc-ad-v1.mp4 ▸`).
- **Working status line (owner-provided component, 2026-08-24):** while an agent works on
  a reply, a transient status row appears on the agent (left) side: **3×3 pixel-grid
  animation + shimmering label + live elapsed timer** (mono tabular, 100ms ticks). Three
  states, shown in progression per reply: **Thinking** (round dots, chevron wavefront,
  650ms) → **Searching** (comet lapping the grid perimeter, 950ms) → **drive state**
  (square pixels driving right, 650ms). The drive state's **label is drawn at random from
  a word family — Churning / Crunching / Processing / Grinding / Assembling — picked once
  per task turn** (owner, 2026-08-24): the word stays fixed while that status line is
  alive; the next turn rolls a fresh word. Never cycles within one line. Grid cells are
  3.5px (owner asked for the icon a tiny bit smaller than the source's 4px). Ported to
  pure CSS/JS for the mockup (delay tables identical to the source: chevron
  `(c+|r−1|)×90ms`; orbit perimeter order 0,1,2,5,8,7,6,3 ×110ms, center cell static
  dim). Reduced motion freezes the grid dim and stills the shimmer; the timer keeps
  ticking — same as the source. Hitting **stop** clears the status line instantly. In
  production, use the real `loading-state` component (variants `Drive`/`Dots`/`Orbit`).

### Composer

- **Layout is flipped from the reference:** chips row (`+` · Claude · Auto-allow · Auto ·
  ⚡ high) sits **above** the input bar, per owner.
- **Send/stop icon (owner loves this — do not regress):** idle = arrow-up. On send, the
  arrow becomes a small rounded square that **whips backwards once (−180°), then spins
  clockwise continuously**. While spinning it *is* the stop button — clicking cancels the
  pending reply and restores the arrow. No helper text under the bar (the "AI is
  thinking…" pattern from the source component was explicitly rejected).
- Known open item: chip row behavior at narrow widths — owner has a specific fix in mind,
  to be specified.

## 7. Preview panel — "ceil preview panel"

The right panel is named **ceil preview panel** (owner's choice, 2026-08-24). It has six
pages; **Home is the default landing page** when the panel opens.

- **Home** — no address bar or tool strip; a calm header instead: a *small* title
  `ceil preview panel` (10px mono, muted — deliberately quieter than the description,
  owner asked the title to take less attention) + a brighter 12px description below.
  The feature list — **Browser, Terminal, Files, Content, Brain** (Terminal added under
  Browser, owner 2026-08-24) — is vertically centered in the remaining space, not
  attached under the header.
- **Cameras:** the **app-wide screenshot** button lives in the sessions sidebar header
  (left of the window/layout/sliders icons) — captures the whole app and opens it in
  Content for annotation. The **Browser tab has its own camera** (beside Open/Fullscreen)
  that captures only the browser page content. Both route into Content's annotate stage.
- **Browser** — default tab for web + local pages; its own toolbar: back-to-home, address
  bar, reload, zoom out/90%/in, **annotate toggle (pen)**, open, fullscreen. Will show the
  ceil agent landing page by default.
- **Terminal** — **reuses the exact fake terminal from the chat column's Terminal tab**
  (cosmic-os zsh boot mockup: `ceil run orchestration`, runtime boot lines, blinking
  cursor), rendered full-size in the panel (owner: "copy it and put it there… terminal
  should open in the full preview panel just the same"). One source of truth for the
  terminal mockup going forward — keep the two copies in sync until the real engine
  feeds it.
- **Files** — current project's files, read from the project's root on disk; its own
  **file search** bar (search is per-tab, not shared). Placeholder tree for now.
- **Content** — opens local images/videos; the **media workbench**. Placeholder stage.
- **Brain** — project memory & knowledge; will look totally different, already specced
  elsewhere. Placeholder.

**Toolbar rule (owner):** chrome is **contextual per tab** — no shared always-on toolbar.
Each tab gets exactly the tools it needs.

### Annotation (screenshot → markup → chat)

- The **same annotation toolbar lives in both Browser and Content** (owner decision:
  users do web development/design in Browser — "web development needs designing" — so the
  markup tools must be there too).
- Tool set (from the owner's reference): pen, arrow, rectangle, circle, text, blur,
  color dots (red/orange/yellow/green/blue/purple/white), undo, clear.
- **Flow:** camera on Home → captures the app → opens in **Content** with the annotation
  toolbar → user marks it up → attaches to the active agent's chat session. In Browser the
  pen icon toggles the same toolbar over the page.
- **Why Content and not Browser for screenshots:** Browser *views* the world; Content is
  where artifacts get worked on. (Owner asked, we reasoned, owner agreed — and extended the
  tools to Browser as well.)

### Project isolation (hard rule)

The icon rail = separate projects (Cosmic OS, Nova, Atlas, Echo in the demo). **Everything
inside a project is 100% isolated to that project** — sessions, files, content, memory.
No data leaks across projects, ever. Files view reads the selected project's own root on
disk.

### Director role — delegation system (owner-specified 2026-08-24, core feature)

> Terminology (owner's final call, 2026-08-24): the role is **Director**, not "Boss Agent"
> — "Boss Agent" felt borrowed and slightly blunt. Director fits Ceil's business
> structure: **Employees execute work; Directors plan, coordinate, and delegate.**
> Temporary sub-agents are the Director's **task team**. "Orchestration" stays the demo
> Employee's *name*, never a role.

**Model:**

- **"Director" is a role, not a specific agent.** Any persistent agent (Orchestration,
  Designer, Personal assistant, Data analyst — any of them) can be **promoted to
  Director** or **returned to Employee** via **right-click** on the agent in the sidebar.
  Menu labels: **"Promote to Director"** / **"Return to Employee"**.
- **Employee** = executes the work itself. **Director** = never does the work itself — on
  promotion the app instructs the agent: *"You are now a Director. You do not work
  yourself. You delegate all the work to your task team."*
- A Director **plans and talks naturally with the user**. When the user gives the
  go-ahead, the Director **automatically spawns its task team** — the user never has to
  say "delegate this". The Director knows. The design goal: the user always *sees* what's
  happening without micromanaging.
- **Task team members (sub-agents) are temporary**, spawned per task. Each has its **own
  isolated session and context, 100% isolated from the Director** — but the Director can
  communicate with them back and forth normally.
- **Sidebar visualization:** the task team appears beneath the Director's name as a
  **cascading zigzag tree** (owner's refinement, 2026-08-24). Columns alternate in pairs:
  indent sequence is **0, 1, 1, 0, 0, 1, 1, 0 …** — i.e. branch right, run straight,
  branch back left, run straight, repeat ("it doubles by count"). Formally, member *i*
  (1-based) sits in column `floor(i/2) % 2` (0 = left column, 1 = right column, ~13px
  step). Connectors follow the indent delta from the row above: **+1 → step-right**
  (across the gap, drops onto the head), **0 → straight** (vertical drop directly onto
  the head), **−1 → step-left** (mirror). The **first** member keeps the beside-the-head
  elbow descending from the Director's avatar. Names and avatars stay in one vertical
  stack; no diagonal lines (too loud for the calm UI). This makes unmistakably clear
  they are task-team members, **not** the Director's personal sessions.
- **Production persistence:** fully portable — layout is one CSS variable per row
  (`--d` = column) plus one connector class derived from the column delta
  (`step-right` / `straight` / `step-left`); connectors are pure-CSS pseudo-elements.
  In any stack (React/Svelte/etc.) the spawn logic computes `col = floor(i/2) % 2` and
  the class from `col - prevCol`. No canvas, no SVG, nothing stateful.
- **Collapsible tree (owner, 2026-08-24):** a small **caret chip is cut into the middle
  of the Director→first-member line** (chip background = panel background, so the line
  looks genuinely split; same chevron as the Sessions dropdown). **The caret is pinned to
  the line and never moves** — expanded it points `^` (minimize), collapsed it points `v`
  (reopen); owner's explicit refinement: a control must not shift position when used.
  Clicking it **collapses the team**: the members hide and the Director's line
  **reattaches to a `subagents` label** sitting exactly where the first member was.
  Clicking the label (or the caret) **reopens** the list — the label disappears and the
  line reattaches to the first member. Collapsing never hides the tree's existence; the
  label keeps it visible but quiet. Return-to-Employee stays locked whether the tree is
  expanded or collapsed.

**Demo decisions:**

- The sidebar agent formerly called "Boss Agent" is named **Orchestration** (Director is
  a role now, not a name).
- Demo task: "Pull my metrics from every tool into one live dashboard" (reference: the
  granular example with the localhost dashboard preview).
- Task-team members in the demo get **fresh names** — not Designer/Content creator, since
  those are our persistent demo agents.

**Resolved decisions (2026-08-24, after implementation review):**

- **Spawn timing:** the Director plans with the user first; the task team spawns only on
  the user's go-ahead message in chat (e.g. "go ahead and start working"). The Director
  **names its own task team** — it creates the members and hands off the work (owner
  confirmed via the Codex sub-agent analogy).
- **Director visual marker:** a small **gold crown** (`#f7c948`) slanted ~18°, hanging off
  the avatar's top-right corner with a spring-in spawn animation. Production-feasible
  pure CSS. Owner's idea, confirmed.
- **Demo task team:** **Scout** (flower, `agent-7`, col 0), **Builder** (teardrop,
  `agent-8`, col 1 — branches right), **Watcher** (`agent-3` recolored mint, col 1 —
  straight under Builder), **Herald** (`agent-4` recolored sky, col 0 — branches left,
  in line with Scout). Spawned under Orchestration in the demo flow.
- **Return-to-Employee safety (owner's explicit concern — important):** the **"Return to
  Employee" action is disabled/blank while the task team is active** — the Director must
  be stopped by the user before it can return to Employee, so a misclick can never
  destroy active work. The demo enforces this by disabling the action whenever the
  task-team tree exists.
- **⚠ Open design question — return-to-Employee edge cases:** owner flagged residual
  tension as unresolved and tricky: (a) Director idle but task team still working —
  should the action stay locked then too? (b) on return, the task team dissolves — what
  happens to unfinished work? Auto-deleting could lose important work; keeping orphaned
  members is also wrong. Needs a designed resolution (candidate directions: block while
  any member is active; require explicit work-handoff/archive step). Decide before
  production.
- **Context menu scope:** Promote to Director / Return to Employee only — deliberately
  minimal for now; do not overcomplicate. In the mockup, right-click is wired **only on
  Orchestration** per owner.

## 8. Process notes

- The mockup is a **single self-contained HTML file** + `avatars/` PNG folder. No build
  step. This was a deliberate choice for iteration speed; the real app will re-implement
  these decisions in its own stack.
- Owner keeps the file backed up in a GitHub repo (a workspace loss incident on 2026-08-23
  made this a hard requirement — keep it committed after each change round).
- Kimi owns UI design and will implement it in the official app; Codex owns the engine.

## 9. Change log

- **2026-08-22** — Initial mockup from granular reference; pure-black pass (rejected);
  seamless `#151618` pass; floating detached cards; title-bar line removed.
- **2026-08-24** — `ceil agent` wordmark; panel toggles + expanded mode; flipped composer;
  shape avatars + status icons; per-agent avatar colors; animated send/stop icon;
  left-aligned user messages; preview-panel back button; Sessions header controls
  (add / rename / archive / dropdown) in the chat tab bar; this spec created.
- **2026-08-24 (later)** — Corrected the core model: **agents ≠ sessions**; agents are
  persistent with isolated per-agent sessions; session dropdown lists auto-generated
  session titles only; archive icon removed from tab bar (dropdown owns archiving);
  preview back button now opens the overview page (Browser / Files / Content / Brain);
  project isolation rule documented.
- **2026-08-24 (evening)** — Right panel is now **ceil preview panel**: Home is the
  default landing page with title + description header (no shared toolbar); per-tab
  contextual chrome; camera is global on Home and routes captures into Content;
  annotation toolbar (pen/arrow/shapes/text/blur/colors/undo/clear) lives in both
  Browser and Content.
- **2026-08-24 (late)** — Delegation system implemented in the mockup: right-click
  Orchestration → Promote spawns the slanted gold crown marker and opens a
  planning session; the user's go-ahead message spawns task-team members **Scout** and
  **Builder** as a visual tree under the Director (with an orchestration tool card in
  chat); the return action is disabled with the note "Stop active sub-agents first" while
  the tree exists. All resolved decisions + the return-to-Employee edge-case open
  question documented in §Director role.
- **2026-08-24 (latest)** — **Role renamed: "Boss Agent" → "Director"** (owner's call —
  "Boss Agent" felt borrowed and slightly blunt; Director fits Ceil's business
  structure). Menu labels are now **"Promote to Director"** / **"Return to Employee"**;
  sub-agents are the Director's **task team**; "Orchestration" is strictly an agent name,
  not a role. Terminology updated across the mockup and this spec.
- **2026-08-24 (latest, fix)** — **Message alignment corrected (owner's second, explicit
  call): user messages on the RIGHT, agent messages on the left.** The earlier
  "everything left" pass was wrong; spec §6 updated so this can't regress. Expanded mode
  keeps user bubbles width-capped.
- **2026-08-24 (latest, tree)** — Task-team tree changed from straight trunk + side ticks
  to a **cascading family-tree**: each generation indents ~13px further right; first
  member keeps the beside-the-head elbow, later members get a stepped branch that crosses
  the row gap and drops onto the avatar's head. Owner chose the cascade over diagonals
  (too loud for the calm UI) and over the straight trunk (read as "file tree").
- **2026-08-24 (latest, zigzag)** — Tree refined into the **zigzag cascade** (owner):
  columns alternate in pairs (0,1,1,0,0,…); connector per row derives from the indent
  delta (step-right / straight / step-left). Demo team grew to four — **Scout, Builder,
  Watcher, Herald** (Watcher/Herald reuse shape PNGs with CSS hue-rotate tints, proving
  recoloring works). Confirmed the system is pure CSS + one integer per row → trivially
  portable to production.
- **2026-08-24 (latest, collapse)** — Task team is now **collapsible**: a caret chip cut
  into the Director→first-member line (chevron matching the Sessions dropdown)
  hides the team; the Director's line reattaches to a **`subagents` label** in the first
  member's exact spot, which reopens the list on click. The tree's existence is never
  fully hidden. **Caret is pinned to the line — same pixel in both states** (owner:
  a control must never move when used); only its direction flips (`^` / `v`).
- **2026-08-24 (latest, working marker)** — **Fire icon replaced with the dot-matrix
  loader** (owner: fire is generic/borrowed). Ported the provided beui.dev
  `dot-matrix` variant to pure CSS (3×3 diagonal wave, per-cell delay (x+y)/4, accent
  color, reduced-motion opacity fallback); applied to every working agent — the static
  sidebar row and all four task-team members. Production should use the real `Loader`
  component (`variant="dot-matrix"`).
- **2026-08-24 (latest, completed marker)** — **Completed status dot: green → white**
  (owner). Applied to both the sidebar agent rows and the Home page agent-tile badges;
  uses the calm off-white `--text` rather than pure `#fff`. Working marker (dot-matrix)
  unchanged.
- **2026-08-24 (latest, status line)** — Chat gains the **working status line**
  (owner-provided loading-state component, ported to pure CSS/JS): pixel-grid +
  shimmering label + live elapsed timer; states progress **Thinking → Searching →
  Churning** per reply ("churning" = actively crunching the task); stop button clears
  it; reduced-motion fallback mirrors the source.
- **2026-08-24 (latest, churn words)** — Status-line grid shrunk slightly (4px → 3.5px
  cells, owner). Drive-state label is now **random per turn** from the word family
  Churning / Crunching / Processing / Grinding / Assembling — fixed for the life of one
  status line, re-rolled on the next task turn (owner's exact rule).
- **2026-08-24 (latest, terminal tab)** — Preview panel gains a **Terminal** page (tile
  sits directly under Browser on Home, owner). It reuses the chat column's fake terminal
  verbatim (cosmic-os zsh boot mockup) rendered full-size; spec notes the two copies must
  stay in sync until the engine feeds a real one.
- **2026-08-24 (night)** — Rail footer gains the **Roadmap** icon above Settings
  (hierarchy glyph, one node → three), with an **inset divider** above it that never
  touches the rail's outer border (owner's standing divider rule).
- **2026-08-24 (night, repo)** — Project moved to `D:\projects\ceil-agent` (the real
  engine repo); **all UI work now happens there**, the old Documents copy is stale and
  Codex owns its cleanup. Full round committed to `origin/main` as `ed233f6`.
- **2026-08-25 (roadmap rewrite)** — Design/frontend items in
  `openhuman-agent-os-decision-report-roadmap.html` rewritten in place (owner-approved):
  the roadmap previously assumed UI would be designed piecemeal per milestone, but the
  interface was designed holistically via this mockup + spec. **All M03 items
  (I01–I08)** reframed from "create/extract/design" to "ratify/verify against the
  mockup"; **all M04 items (I01–I09)** retargeted to build from the mockup (floating-card
  shell, rail incl. Roadmap icon + inset divider, agent sidebar with Director tree,
  chat/terminal tabs, ceil preview panel); **design-related singles** in M05, M07, M09,
  M11, M13, M14 updated to point here (user-right/agent-left messages, flipped composer,
  status line, agents ≠ sessions, preview contract, Promote to Director menu + locked
  demotion, avatar onboarding, reduced-motion a11y). This spec + `ceil-agent-ui.html`
  are now named the **binding visual source of truth** for those items. Item IDs,
  acceptance rigor, completion flags and all non-design items untouched; the roadmap
  state JSON was not modified.
- **2026-08-25 (M04-I01 implemented)** — The floating-card chassis is now **real code**
  in the app, not just the mockup. New: `app/src/components/layout/shell/CeilShellLayout.tsx`
  + `ceil-shell.css` (§2 tokens scoped as `--ceil-*` vars, ported 1:1 from the mockup).
  `App.tsx` mounts it for all chrome routes; `RootShellLayout` stays in the codebase
  unmounted as the M04-I08 legacy fallback. Shipped: seamless `#151618` window; title bar
  with the two-tone wordmark + blinking cursor (reduced-motion fallback), version, and
  **working panel toggles** (persisted via the `layout` slice — sessions reuses the
  `app-shell` id so the sidebar's own collapse button and mod+B keep working; preview uses
  the new `ceil-preview-panel` id); four cards at spec geometry (rail 62 / sidebar 234 /
  chat flex / preview 336); rail with demo project placeholders, inset divider, Roadmap
  glyph and Settings gear wired to `/settings`; existing `AppSidebar` and routed content
  mounted unchanged inside their frames; preview panel renders the static Home landing
  (agents strip deferred — needs avatar assets + live status). **Decision recorded:**
  no fake traffic-light dots in the title bar — macOS overlays real ones (`ceil-is-mac`
  reserves their space), Windows keeps its native bar; decorative dots would lie.
  `AppBackground` (WebGL mesh) now renders only behind chromeless routes. Verified: tsc
  clean, eslint clean, 29/29 shell unit tests pass. Full detail in the M04-I01 roadmap
  note. **Pending:** owner's first visual run (`pnpm dev:app:win`).
- **2026-08-25 (M04-I01, titlebar + scale)** — Two owner corrections after the first visual
  run. **(1) Native title bar removed:** `decorations: false` in `tauri.conf.json`; the mockup's
  traffic-light dots are now **real window controls** (close / minimize / maximize, wired via
  the existing `tauriCommands/window` wrappers, isTauri-guarded; macOS keeps its overlay lights
  and does not render the custom dots). This reverses the previous "decorative dots would lie"
  decision — the dots are no longer decorative, they are the controls. **(2) Scale fix:** the
  first port used exact mockup pixels, which read too small at fullscreen (mockup is 1240×760,
  the app runs ~1920px) — not an intentional choice. Fixed with the ×1.3 chrome scale (see §3
  Production translation); base values kept as CSS comments. Verified live: tsc + eslint clean,
  window control round-trip (maximize / restore / minimize) confirmed by screenshots, app left
  running for the owner.
- **2026-08-25 (M04-I01, rescale)** — Owner rejected the ×1.3 chrome scale after living with
  it: "everything looks way bigger than it should be... the layout just looks properly placed
  and spaced in the mockup." Scale rule revised to the **hybrid** in §3 Production translation:
  **panel widths 1:1 with the mockup** (sessions 234, preview 336 — owner: "careful scaling
  1:1 to our actual UI HTML"), chat flexes between them; other chrome ×1.15 (rail 72, icons
  44, titlebar 46). The 304px sidebar stretch was also the root cause of the sidebar "dead
  gap / misaligned text" bug the owner boxed in red — back at 1:1 the existing sidebar content
  fills and aligns naturally, no internal sidebar code changed. Shipped via Vite HMR into the
  running dev app (seconds, no rebuild — see the iteration-speed note in the M04-I01 roadmap
  note); tsc + eslint clean; verified by screenshots at near-mockup window size.
- **2026-08-25 (token decision, owner-delegated to Kimi)** — Milestone 4 item 2 decided:
  production adopts Codex's semantic token contract (`--ceil-color-*`,
  `docs/design/m03/m03-i02-original-design-tokens.md`) as the token API, including its
  normative a11y contrast corrections (muted text `#9AA2AD`/`#5E6774`, control boundaries
  `#748398`/`#74808E`); this spec + the mockup stay the visual source of truth. See §2
  Production token contract. Same round: fixed the owner-flagged chat-shade mismatch —
  the legacy assistant-ui `bg-background` fill (`#171717`) painted over the seamless
  `#151618`; scoped transparent override added for the thread root and composer footer,
  pixel-verified across all four cards.
- **2026-08-25 (M05-I02 implemented)** — The project rail is now **real behavior**, not
  placeholders: `CeilProjectRail.tsx` + the presentation-only `ceilProjects` Redux slice
  (persisted per user; id/name/path/color/availability only). Shipped: active-ring project
  switching (presentation context swap — preview footer path follows the active project);
  roving-tabindex keyboard toolbar (arrows/Home/End); ghost "+" add flow through the new
  `services/projectAuthority.ts` adapter (webview folder pick → name-based registration,
  next calm color in the cycle, path marked 'unknown' until the backend can verify);
  overflow = scrolling icon list with pinned footer; missing-path = dimmed dashed-ring
  inert icon, never auto-removed. **Acceptance proven by test:** a store-level test
  dispatches project switches + registration and asserts the thread/chatRuntime/layout
  slices return reference-equal state — visual switching cannot silently mutate OpenHuman
  state. **Pending:** swap the adapter to Codex's Tauri commands when the project service
  lands (M09); demo projects remain until then (owner asked to keep them).
- **2026-08-25 (chat tab bar — M05-I03 prep)** — The sidebar's **Chat nav entry moved into
  the chat column's own tab bar** (owner: the text nav must be "secured elsewhere" before
  the agent sidebar lands; chat first, Terminal/sessions later). New `CeilChatTabBar` at
  the top of the chat card: Chat chip (raised pill when active, orange speech-bubble
  glyph, `tab-chat` walkthrough anchor preserved so the tour keeps working) + the
  **hairline under the bar** (owner-requested — unlike the title bar, which stays
  seamless). Clicking the chip from another route resets to the agent account and
  navigates to /chat, mirroring the old nav row (same analytics event). `NAV_TABS` drops
  the chat entry; sidebar/collapsed-rail/nav tests updated to match. Verified: tsc +
  eslint clean, 95/96 suite tests pass (the one failure is a pre-existing Codex-baseline
  billing-URL assertion, unrelated). Live screenshot deferred — the running desktop app
  was Codex's integration worktree at verify time and the plain-browser path gates on
  runtime connect; visual pass follows on the next main-tree run.
- **2026-08-25 (Employee + Workflows relocation)** — Two more sidebar nav entries moved
  (owner, per-tab destinations): **Human → the chat tab bar, renamed "Employee"**
  ("it will not be called human anymore"; the `/human` route, feature id and i18n key
  stay `human` for now — chip-local display rename; keeps the `tab-human` walkthrough
  anchor; mockup tab order is Chat · Terminal · Employee with Terminal landing later).
  **Workflows → a tile in the ceil preview panel Home list** (placed first — the owner's
  arrow pointed at the top tile) and it is the first LIVE tile: it opens `/flows` in the
  chat column while the preview panel stays on Home. **Connections deliberately NOT
  moved** — destined for Settings, owner wants careful planning (many sub-tabs). Brain
  stays in the sidebar until the owner picks its destination. The conversations list is
  the last thing to move — into the sessions section from the mockup. `NAV_TABS` is now
  just brain + connections. Verified: tsc + eslint clean, 53/54 affected tests pass (same
  pre-existing Codex-baseline billing-URL failure).
- **2026-08-25 (Flows rename + Brain relocation)** — **"Workflows" renamed to "Flows"**
  (owner: "the neat name, not the generic one every app uses") on the preview Home tile.
  **Brain tab moved to the preview panel Home list** per the mockup design — the tile is
  now live (opens `/brain` in the chat column, keeps the `tab-brain` walkthrough anchor);
  owner was explicit: **only the tab moves, the page is untouched**. `NAV_TABS` is down
  to Connections alone — the last sidebar entry, deliberately kept until its Settings
  move is planned. Verified: tsc + eslint clean, affected suites pass (same pre-existing
  billing-URL failure excepted).
