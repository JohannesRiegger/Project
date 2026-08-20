---
name: bmg-goal-analysis
description: "Build a self-contained, A4-printable HTML report that explains a single goal (or non-goal big chance) from a Bundesliga match using event + tracking data, including a 25 Hz D3 animation of the buildup. Always resolves IDs to player names + shirt numbers and uses BMG design tokens. WHEN: 'analyse this goal', 'goal anatomy', 'how was the Nth-minute goal scored', 'wie ist das Tor in der NN. Minute gefallen', 'big chance analysis', 'why did X miss', 'animate this attack', 'reconstruct the goal'. DO NOT USE FOR: full match reports (use matchreport agent), pre-match briefings (use prematch-report agent), player season dossiers (use player-dossier agent)."
license: MIT
metadata:
  author: clemensv
  version: "0.1.0"
---

# BMG Goal Analysis

Produces a single self-contained HTML file in `tmp/` that explains one event
(goal or big chance) from event + 25 Hz tracking data, with an embedded D3
animation, freeze-frame table, build-up table and "preventable points"
narrative — fully styled with BMG design tokens and print-ready.

If `tmp/goal_analysis_fca_bmg_md33_min23.html` is present, use it as an
optional structural reference. A scaffolded report must not assume that
example exists; the mandatory sections and rules below are authoritative.

## Input contract

The user gives one of:
- a **matchId + minute** (e.g. "DFL-MAT-J0422B, 23rd minute")
- a **matchId + player + minute** ("Augsburg's first goal", "the 23rd-min goal")
- a **goal eventId** directly

Resolve to a single `Goal` (or `Shot`) eventId in step 1.

## Procedure — execute in this order

### 1. Resolve the event

```gql
MATCH (g:Goal) FILTER g.matchId = '<MATCH_ID>'
RETURN g.eventId, g.player_name, g.team_name, g.game_clock, g.section,
       g.xG, g.x_position, g.y_position, g.x_attacking, g.y_attacking,
       g.distance_to_goal, g.angle_to_goal, g.defenders_in_line,
       g.type_of_shot, g.source_type, g.assist_player_name, g.assist_action,
       g.match_label, g.match_path
ORDER BY g.game_clock
```

Pick the row matching the requested minute / scorer. Save `eventId`,
`game_clock` (the shot moment), team, scorer.

For non-goal big chances substitute `(s:Shot)` with `FILTER s.xG > 0.30 AND
s.matchId = '<MATCH_ID>'`.

### 2. Derive the shot frame

`game_clock` minus kickoff anchor (1970-01-01 for H1, 1970-01-02 for H2)
gives the seconds offset; **frame = seconds × 25**. Save as `SHOT_FRAME`.

Verify by calling `positions_at_frame(match_id, SHOT_FRAME)` — the ball x/y
should match the goal's `x_position`/`y_position` to within 1–2 m.

### 3. Pull the build-up chain

```gql
MATCH (p:Pass) FILTER p.matchId = '<MATCH_ID>'
  AND p.team_name = '<SCORING_TEAM>'
  AND p.game_clock < datetime('<GOAL_CLOCK>')
  AND p.game_clock >= datetime('<GOAL_CLOCK_MINUS_15S>')
RETURN p.eventId, p.game_clock, p.possession_id, p.possession_pass_index,
       p.player_name, p.recipient_name, p.evaluation,
       p.x_attacking, p.y_attacking, p.to_x_attacking, p.to_y_attacking,
       p.pass_length_m, p.pressure, p.xt
ORDER BY p.game_clock
```

The `possession_id` of the last successful pass before the shot identifies
the buildup sequence. Filter on it to get the full chain.

### 4. Resolve every player ID to a name + shirt number — ONCE

```gql
MATCH (a:Appearance) FILTER a.matchId = '<MATCH_ID>'
RETURN a.playerId, a.player_name, a.shirt_number, a.team_name,
       a.playing_position, a.is_starter, a.is_keeper
```

Store as a single `playerId → {name, shirt, team}` lookup dict. **Use this
dict for every subsequent name reference in the report.** Never write a
position abbreviation (CB / FB / GK / LM) or a raw `DFL-OBJ-…` ID anywhere
in the user-facing prose.

For substitutes that come on later (e.g. Fellhauer in the reference report),
the same query returns them — `is_starter='false'` is fine, they are still
in the lookup.

### 5. Freeze-frame at the shot

Call `positions_at_frame(match_id, SHOT_FRAME)`. For the report's
freeze-frame table, project the **defending** team's players sorted by
distance to the ball, drop anyone > 25 m away, and for each row print:

| Player (Name #shirt) | Position (x, y) | Speed | Role at the moment |

**Mandatory rows:**
- Both centre-backs (lowest x_attacking among defenders, excl. GK)
- The GK
- Any defender within 5 m of the ball
- Any defender doing > 30 km/h (recovery sprinter — see step 6)

### 6. Identify the late-tracking chaser

Among all defending-team players, compute speed at the shot frame and at
`SHOT_FRAME - 100` (4 s earlier). The player with the **highest peak speed
in that window who is still > 5 m from the ball at the shot moment** is the
chaser — highlight them with an orange dashed ring and a dedicated
freeze-frame row. (In the reference report this surfaced Honorat #9 at
37.2 km/h; without this step the agent missed him on first pass.)

### 7. Sample 12 keyframes for the animation

Sample `positions_at_frame` every 50 frames (2 s) from `SHOT_FRAME - 500`
through `SHOT_FRAME + 50`. Persist as a JS array of
`{f, t, b:[bx,by,bz], p:{playerId:[x,y,speed], ...}}` literals.

### 8. Render

Read `tmp/goal_analysis_fca_bmg_md33_min23.html` as the structural template
and produce a new file at `tmp/goal_analysis_<matchcode>_min<NN>.html`.

Mandatory sections, in order:
1. **Standalone HTML only:** `<h1>` title + subtitle with deep link to ticker
   at `t=<section>:<MM>:<SS>`. In an Angular report plug-in, put title and
   subtitle in manifest `displayName`/`description` metadata and emit body
   content only.
2. **Shot fingerprint** KPI grid (xG, distance, angle, defenders in line,
   shooter speed, body part)
3. **How the goal was built** table (one row per buildup pass + the shot)
4. **Freeze-frame at the shot** table (step 5/6 output)
5. **Animated reconstruction** — D3 SVG + controls + event banner
6. **Where the goal was lost** — 4 preventable-point ordered list
7. **Bottom line** card

## Hard rules — do not violate

- **No position abbreviations or raw IDs in user-facing copy.** Always
  `Kevin Diks (#4)` — never `CB (J019JX)`. The Appearance lookup from step 4
  is the single source of truth.
- **SVG coordinate convention (TV view).** Tracking raw data has BMG
  attacking toward -x in H2. To render BMG attacking rightward, negate
  **only x**: `svg_x = -raw_x, svg_y = raw_y`. Do NOT apply a 180° flip
  (negating both x and y) — that mirrors players across the horizontal
  center line, swapping near/far sideline positions. Pass arrows, run
  trails, waypoint arrays (`TAB_RUN`, `BALL_PATH`, etc.) and all overlay
  coordinates must follow the same x-only flip.
- **Every circle in the animation shows its shirt number** as a white-on-
  dark or dark-on-light label inside the circle. Highlighted actors
  (shooter, assist provider, ball-watching defenders, chaser) get an
  additional surname label above the circle.
- **Color coding:**
  - Shooter: red fill (`var(--bmg-error)`)
  - Assist provider: gold fill (`var(--bmg-gold)`)
  - GKs: gold (own) / orange (opp)
  - Other BMG: green (`var(--bmg-primary-green)`)
  - Other opponent: the accessible resolved opponent shirt color from the
    report's team-color inputs, with the documented neutral fallback
  - Ball-watching defenders: red ring around the body
  - Late-tracking chaser: orange dashed ring
- **Animation overlays — pass arrow + run trail.**
  - **Pass arrow** (gold, solid): must be **dynamic** — drawn from the
    passer's current position toward the ball's actual position at each
    animation tick, capped at ~8 m length with `marker-end="url(#arr-gold)"`.
    Never hardcode a static endpoint from the receiver's position — that
    shows where the receiver *is*, not where the ball *went*.
  - **Shooter run trail** (red dashed): a `<polyline>` connecting the
    shooter's tracking waypoints from the moment they receive the ball to
    their current position, growing progressively during animation. Define a
    `TAB_RUN`-style constant (array of `{t, sx, sy}` in SVG coords) and
    append the live position at each tick. Use
    `stroke="var(--bmg-error)"`,
    `stroke-dasharray="1.0,0.5"`, `marker-end="url(#arr-red)"`.
  - Both overlays are also drawn in `renderPrintSummary()` (the run trail
    as a static full-length polyline with a "LAUF #<shirt>" label).
  - A red arrowhead marker `<marker id="arr-red">` must be defined in
    `<defs>` alongside the existing gold and white markers.
- **BMG design system applies in full.** `:root` token block from
  `.github/instructions/borussia-design-system.instructions.md` first, then the
  mandatory `@media print` block. No hardcoded hex outside the tokens.
- **Print shows the full ball-flow diagram.** The JS MUST define a `BALL_PATH`
  array of SVG-coord waypoints tracing the ball from the start of the buildup
  through to the goal. On `beforeprint`, a dedicated `renderPrintSummary()`
  function freezes players at the shot frame and overlays the complete ball
  trajectory as a gold polyline with labeled waypoint dots (e.g. "⚡ Zweikampf",
  "Pass #27→#15", "Solo 25 m", "Schuss 16,4 m", "⚽ TOR") plus a dashed
  white shot line. On `afterprint`, the previous scrubber position is restored.
  This ensures the PDF captures a self-explanatory static diagram — not a
  blank first frame or a mid-animation snapshot.
- **One file, self-contained.** Inline CSS, inline JS, D3 from CDN
  (`https://cdn.jsdelivr.net/npm/d3@7/dist/d3.min.js`). Output goes to `tmp/`.
- **Save with a deterministic name:** `tmp/goal_analysis_<matchcode>_min<NN>.html`
  where `<matchcode>` is `<homecode>_<awaycode>_md<MD>` (e.g. `fca_bmg_md33`).

## Reference files

- **Optional example:** `tmp/goal_analysis_fca_bmg_md33_min23.html` (when present)
- **Design tokens & print rules:** `.github/instructions/borussia-design-system.instructions.md`
- **MCP query patterns:** `.github/instructions/football-analytics.instructions.md`
- **Tracking primitives:** `.github/instructions/tensor-data.instructions.md`

## What this skill does NOT do

- Full 90-minute match reports → use the `matchreport` agent
- Pre-match briefings → use the `prematch-report` agent
- Player season dossiers → use the `player-dossier` agent
- Tactical animation of phases longer than ~25 s — keyframe budget is
  capped at 12 to keep the file under 100 KB
