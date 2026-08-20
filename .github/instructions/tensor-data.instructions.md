---
applyTo: "**"
description: "KQL functions over player and ball tracking (tensor) data: available functions, their arguments, the epoch-day time model, and how to sample positions, distances and speeds. Read before writing or editing any KQL named query against tracking data."
---

# Tracking Data — KQL Functions

## Overview

Tracking data comes from the deployment's matchframe table (DFL deployment:
`dfl_04_01_positions_matchframe`; other deployments expose the equivalent
table) — raw 25 Hz
position data for all players and the ball. The MCP server exposes this
through convenience tools and KQL stored functions.

## Convenience Tools for Tracking

### Per-match analytics
- **`player_physical`** — Distance, sprints, top speed, high-intensity
  runs for a player in a match. Params: `match_id`, `player_id`.
- **`match_summary`** — Physical summary of all players in a match.
  Params: `match_id`.
- **`speed_zones`** — Time and distance in each speed zone for a player.
  Params: `match_id`, `player_id`.
- **`player_distance`** — Total distance covered by a player.
  Params: `match_id`, `player_id`.
- **`match_physical_raw`** — Raw physical metrics from matchframes.
  Params: `match_id`.

### Timelines
- **`player_timeline`** — Per-minute speed and distance timeline.
  Params: `match_id`, `player_id`.
- **`team_timeline`** — Per-minute team tactical timeline.
  Params: `match_id`, `team_id`.

### Instant snapshots
- **`positions_at_frame`** — All player positions at a specific 25 Hz frame.
  Params: `match_id`, `frame`.
- **`positions_at_event`** — 22 players + ball at the synced frame of any
  event (Goal/Shot/Pass/SetPiece/...). Use for defensive-line analysis at
  goal moment, gaps between centre-backs, GK position vs shot, etc. Pair
  with `verify_offside_at_pass` for offside-call review.
  Params: `match_id`, `event_id` (14-char numeric eventId from a query).
- **`player_speed_at_frame`** — One player's speed/position at a frame.
  Params: `match_id`, `player_id`, `frame`.
- **`team_snapshot`** — All players' positions and speeds at a frame.
  Params: `match_id`, `team_id`, `frame`.
- **`verify_offside_at_pass`** — Geometric offside verification for a
  through-ball Pass. Returns `recipient_x_attacking`,
  `offside_line_x_attacking` (2nd-last defender, ex-keeper),
  `ball_x_attacking`, `margin_to_line_m` (>0 = ahead of line),
  `margin_to_ball_m`, `recipient_offside`. AR-flagged passes have
  empty `recipient_id` → margins return null; compare manually via
  `positions_at_event`. Params: `match_id`, `pass_event_id`.

### Sprint detection
- **`player_sprints_raw`** — Sprint sequences detected from matchframes.
  Sprint threshold: ≥ 25.2 km/h, minimum 2 seconds (50 frames).
  Params: `match_id`, `player_id`.

### Spatial analytics
- **`player_heatmap`** — Position heatmap grid for a player.
  Params: `match_id`, `player_id`.

## Physical Data Facts

- **Speed units:** km/h (NOT m/s) in all matchframe-derived data.
- **Speed zones (DFL standard):**
  - SR1: 0–7.2 km/h (walking)
  - SR2: 7.2–14.4 km/h (jogging)
  - SR3: 14.4–19.8 km/h (running)
  - SR4: 19.8–25.2 km/h (high-speed running)
  - SR5: 25.2–30.6 km/h (sprinting)
  - SR6: 30.6+ km/h (maximum sprint)
- **Sprint threshold:** ≥ 25.2 km/h (= 7.0 m/s)
- **Frame rate:** 25 Hz. 1 second = 25 frames.
- **Typical values:** ~213 sprints per match across all outfield players,
  10–25 sprints per outfield player.

## Match Phases

Match phases classify each moment of play into one of 5 states:
- **EstDef** — Established defence (team is organized defensively)
- **EstOff** — Established offence (team has organized possession)
- **TransDef** — Defensive transition (just lost possession)
- **TransOff** — Offensive transition (just won possession)
- **SetPiece** — Set piece situation

Use the `match_phases` tool with a match ID to get the phase breakdown.

## Pitch Coordinates

- Pitch: 105 m × 68 m
- Origin at center: x ∈ [-52.5, 52.5], y ∈ [-34, 34]
- Positive x = towards one goal, negative x = towards the other
- Teams switch sides at half-time

## ID Formats

Each deployment uses a 3-letter prefix family (`<PFX>-MAT-…`,
`<PFX>-CLU-…`, `<PFX>-OBJ-…`, `<PFX>-COM-…`, `<PFX>-SEA-…`). The exact
prefix is deployment-specific (e.g. `DFL-` for Bundesliga, `CSL-` for
Contoso Super League). Discover it via the **Dataset Discovery** queries
in `copilot-instructions.md` and re-use it for the rest of the session.

To find IDs, use GQL queries with placeholders substituted from the
discovery step:
```
-- Find a player's ID
MATCH (p:Player) FILTER p.name CONTAINS '<PLAYER>' RETURN p.node_id, p.name

-- Find a team's ID
MATCH (t:Team) FILTER t.name CONTAINS '<TEAM>' RETURN t.node_id, t.name

-- Find matches for a team (home_team / away_team are real Match fields;
-- use kickoff for dates — there is no match_date / home_score / away_score)
MATCH (m:Match) FILTER m.home_team CONTAINS '<TEAM>' OR m.away_team CONTAINS '<TEAM>'
RETURN m.matchId, m.kickoff, m.home_team, m.away_team, m.home_code, m.away_code
ORDER BY m.kickoff DESC LIMIT 10
```
