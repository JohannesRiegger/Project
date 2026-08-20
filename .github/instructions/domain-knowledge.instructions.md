---
applyTo: "**"
description: "Football domain vocabulary for match report authoring: what the DFL entities mean, how competitions, matches, sections, teams, players and events relate, and which terminology to use in labels and prose. Read when interpreting data, naming things, or writing user-facing report copy."
---

# Football Analytics Domain Knowledge

This file encodes the analytical frameworks, formulas, and reasoning patterns
from the foundational academic literature. Apply these when interpreting data,
answering questions, or generating analyses.

## 1. Expected Goals (xG)

**Core reference:** Anzer & Bauer (2021), Robberechts & Davis (2020)

xG estimates the probability that a given shot results in a goal, based on the
situation at the moment the shot is taken.

### Key features (ordered by SHAP importance)

1. **Distance to goal** — nearly linear negative effect on scoring probability
2. **Angle to goal** — visible goal angle from shooter to both posts
3. **GK distance to goal** — how far the goalkeeper has advanced
4. **GK in line of shot** — whether the GK is in the triangle (shooter → posts)
5. **Defenders in line of shot** — count of defenders blocking the shot path;
   linear effect up to 4 defenders, then diminishing returns
6. **Pressure on shooter** — aggregated + max individual pressure (Andrienko
   model); the *difference from expected pressure given location* matters more
   than raw pressure
7. **Shooter speed** — higher speed makes finishing harder
8. **Shot type** — foot vs header vs direct free kick (modeled separately)
9. **Ball control before shot** — direct, volley, dribble, set-piece

### Modeling best practices

- Split into sub-models: open-play foot shots, headers, direct free kicks
- XGBoost with Bayesian hyperparameter optimization outperforms alternatives
- ~105,000 shots from 7 Bundesliga seasons needed for convergence
- **Brier score** is the correct evaluation metric; AUROC is insufficient
  because it ignores calibration (a model can rank well but produce wrong
  probabilities)
- 5 seasons of data needed for complex gradient-boosted models to converge
- League-specific models do NOT significantly outperform mixed-league models
- Older data (up to 6 seasons back) is almost as useful as recent data
- Penalties: assign league-average conversion rate (0.766 in Bundesliga)
- Own goals: excluded from xG calculation (separate event type)
- Double-chance: xG(S) = xG(S₁) + xG(S₂) × (1 − xG(S₁))

### What xG does NOT capture

- Dangerous situations where no shot was taken (~0.93 per match in Bundesliga)
- Post-shot information (shot placement, deflections, GK dive quality)
- The `psxg` (post-shot xG) model family addresses shot placement

## 2. Expected Threat (xT)

**Core reference:** Karun Singh (2018)

xT assigns a value to every pitch zone representing the probability of scoring
within the next N actions from that zone.

### Formula

```
xT(x,y) = s(x,y) × g(x,y) + m(x,y) × Σ T((x,y)→(z,w)) × xT(z,w)
```

Where:
- `s(x,y)` = probability of shooting from zone (x,y)
- `g(x,y)` = probability of scoring when shooting from (x,y) ≈ simple xG
- `m(x,y)` = probability of moving the ball (pass/dribble) instead of shooting
- `T((x,y)→(z,w))` = transition probability matrix (successful moves only)
- Solved iteratively: start with xT=0, converge in ~5 iterations

### Interpretation

- **Iteration 1** ≈ xG (only shooting value)
- **Iteration 2** = "move then shoot" — one action before the shot
- **Iteration N** = probability of scoring within next N actions
- **Action value** = xT(end location) − xT(start location)

### Properties

- Path-independent (conservative field like electric potential)
- Moving in a loop has value 0
- Works on event data alone (no tracking required)
- Captures progressive passing and dribbling that shots-only models miss

## 3. VAEP (Valuing Actions by Estimating Probabilities)

**Core reference:** Decroos et al. (2019)

VAEP values every on-ball action (not just shots) by its effect on scoring and
conceding probabilities within the next k=10 actions.

### Framework

```
V(aᵢ) = ΔP_scores(aᵢ) − ΔP_concedes(aᵢ)

ΔP_scores  = P_scores(Sᵢ) − P_scores(Sᵢ₋₁)     [offensive value]
ΔP_concedes = P_concedes(Sᵢ) − P_concedes(Sᵢ₋₁)  [defensive value]
```

### SPADL representation

Unified action language with 21 types (pass, cross, dribble, shot, tackle,
clearance, etc.), 9 fixed attributes per action:
StartTime, EndTime, StartLoc, EndLoc, Player, Team, ActionType, BodyPart, Result

### Features for P_scores / P_concedes classifiers

- Previous 3 actions (type, result, body part, locations, timing)
- Distance and angle to goal at start and end of each action
- Speed of play (distance/time between consecutive actions)
- Game context (score differential, goals by each team)
- Model: CatBoost (well-calibrated probability estimates)

### Player rating

```
rating(p) = (90 / minutes_played) × Σ V(aᵢ for player p)
```

### Key insight

VAEP captures contributions invisible to goals+assists. In 2017/18 EPL:
De Bruyne ranked 3rd by VAEP but 72nd by goals/90. Hazard ranked 4th by VAEP
but 21st by goals/90. The combined market value of VAEP top-10 (€1.11B) far
exceeded goals top-10 (€862M).

## 4. Expected Possession Value (EPV)

**Core reference:** Fernández, Bornn & Cervone (2019)

EPV is the expected outcome of a possession at any moment, ∈ [-1, 1]:
+1 = goal for attacking team, -1 = goal for defending team after regain.

### Decomposition

```
EPV(Tₜ) = Σ_actions P(action) × V(action)
```

Actions: passes (ρ), shots (σ), ball-drives (δ)

Pass value further decomposes:
```
V_pass(location) = P(success) × V(success) + P(turnover) × V(turnover)
```

### Contextual features

- **Relative location**: position relative to opponent's 3 formation lines
  (first pressure line, midfield line, defensive line)
- Formation lines detected via spectral clustering on defender x-coordinates
- Behind 1st line ≈ build-up, between 1st–2nd ≈ progression, beyond 2nd ≈
  finalization

### Key applications

- **Risk-reward analysis**: reward = pass EPV (if successful), risk = turnover
  EPV (if intercepted). Some low-probability passes have higher expected value
  than safe passes.
- **Off-ball value**: evaluate player positioning even when they don't receive
  the ball; forwards generate value at lower pass probabilities than defenders
- **Decision-making profiles**: compare actual pass choices to optimal passes
  from the value surface

## 5. Pitch Control

**Core references:** Fernández & Bornn (2018), Spearman (2018)

Pitch control quantifies the probability that a team controls any given point
on the pitch at any moment.

### Fernández model (parametric)

Player influence as bivariate normal distribution:
- Mean shifted in direction of velocity
- Covariance stretched by speed and compressed near ball
- `I_i(p; t) = f_i(p; t) / f_i(pᵢ(t); t)` — normalized to [0, 1]

Team pitch control via logistic aggregation:
```
PC(p; t) = σ(Σᵢ I_attacking(p; t) − Σⱼ I_defending(p; t))
```
A single player alone controls σ(1) = 0.73 of their location.

### Spearman model (physics-based)

Parameters (from Shaw's implementation):
- `reaction_time` = 0.7 s (cognitive delay before movement)
- `max_player_speed` = 5.0 m/s
- `average_ball_speed` = 15.0 m/s (ground pass)
- `tti_sigma` = 0.45 s (sigmoid width in time-to-intercept)
- `kappa_def` = 1.72 (defensive advantage factor)
- `lambda_att` = 4.3 (attacking ball control rate)

**OBSO** (Off-Ball Scoring Opportunity) = PC_attack(x) × xG(x)

## 6. Space Creation

**Core reference:** Fernández & Bornn (2018)

### Space Occupation Gain (SOG)

Quality of owned space: Q(t) = PC(t) × V(t)
- PC from pitch control model
- V from ball-relative field value model (neural network)
- SOG = mean gain in Q over time window, above threshold ε
- Active (running speed > 1.5 m/s) vs passive occupation

### Space Generation Gain (SGG)

Dragging opponents to create space for teammates:
- Generator attracts defender; receiver gains control of vacated space
- Requires closeness threshold δ (5 m) and minimum attraction distance (3 m)
- SGG = gain in receiver's Q attributed to generator's movement

### Key finding (Barcelona analysis)

- Messi: exceptional passive SOG (walking into value), 71% in front of ball
- Busquets: highest SGG across the pitch (pivoting specialist)
- Suárez: generates space inside the box by dragging defenders

## 7. Pass Analysis (SoccerMap)

**Core reference:** Fernández & Bornn (2020)

### Architecture

Fully convolutional neural network producing 104×68 probability surfaces:
- 13 input channels (player locations, velocities, distances to ball/goal,
  angles)
- Multi-scale: 1x, 1/2x, 1/4x with skip connections
- Target-location loss: weakly-supervised from single-pixel labels
- Log-loss 0.217 vs 0.384 for logistic regression baseline

### Derived surfaces

- **Pass success probability**: P(pass reaches destination)
- **Pass selection likelihood**: softmax activation → where will the pass go?
- **Pass value**: expected xG outcome of the possession after the pass

### Pass Completion Added (PPA)

```
PPA = Σ_success (1−ŷ)(1−(ŷ−y)) − Σ_missed ŷ(ŷ−y)
```
Where ŷ = optimal pass probability, y = selected pass probability.
Top PPA/90 in 2014/15 EPL: Özil, Silva, Hazard, Valencia, Rosicky.

## 8. Counterpressing (Gegenpressing)

**Core reference:** Bauer & Anzer (2021)

### Definition

Counterpressing = exerting pressure on ball carrier or nearby opponents
immediately after losing possession (within defensive transition phase).

### Detection

- XGBoost on 134 features from synchronized tracking + event data
- AUC 87.4% on labeled test data
- ~20–30 counterpressing situations per team per match out of 90–200 transitions

### Key features (SHAP importance)

1. **Individual ball possession time** (absolute) — most influential
2. **Speed of regaining team** 2 seconds after turnover
3. **Players behind ball** after 1 second — threshold at 4 players
4. **Local stretch index** of nearest 5 opponents at 2 seconds

### Success definition

- Successful = ball regained within 5 seconds
- Shots/goals credited within 20 seconds after transition

### Benchmarks

- Successful counterpressing → shot probability and scoring probability
  increase significantly
- Counterpressing ratio (successful/total transitions) correlates with final
  league ranking: r = −0.44
- Shot balance after counterpressing correlates with ranking: r = −0.36
- Counterpressing is more effective near sidelines and corners

### Guardiola's five-second rule

Validated: expert consensus confirmed that 5 seconds is the appropriate
threshold for successful ball recovery through counterpressing.

## 9. Pressing Metrics

### PPDA (Passes Per Defensive Action)

Number of passes allowed by the pressing team per defensive action
(tackle, interception, foul) in the opponent's half. Lower = more intense
pressing. Bundesliga top teams typically < 8 PPDA.

### Pressure model (Andrienko 2017)

Pressure on a player aggregated over all defenders:
```
pressure_i = Σ_defenders f(distance, velocity, angle)
```
Used as feature in xG models. The **difference from expected pressure given
location** is more predictive than raw pressure.

## 10. Analytical Reasoning Rules

### Football is a weak-link game

Team quality is determined more by the worst performers than the best. A
single weak defender creates more goals-against than a single brilliant
attacker creates goals-for. (Anderson & Sally, *The Numbers Game*)

### Goals are Poisson-distributed

Match goal counts follow approximately Poisson(λ) where λ ≈ 1.3–1.5 per team.
The variance is high relative to the mean, making single-match outcomes
extremely noisy. Minimum ~20 matches for reliable team-level xG comparisons.

### Process vs outcome

- xG > goals over a season → negative regression expected (lucky)
- xG < goals over a season → positive regression expected (efficient or lucky)
- Use conversion rate (goals / xG) to identify genuine finishing skill vs
  noise; only ~2–3 seasons of data can distinguish the two

### The synchronization problem

Event data timestamps can differ from true shot moments by up to 20 seconds.
Anzer & Bauer's synchronization algorithm reduces offset from 1.82 ± 4.06 s
to 0.23 ± 0.49 s. This platform uses DFL's synchronized positional + event
data from the Bundesliga's official pipeline.

### Data volume requirements

| Model complexity | Data needed for convergence |
|---|---|
| Logistic regression + 5 basic features | ~6,000 shots (~⅔ season) |
| Logistic regression + 47 advanced features | ~18,000 shots (~2 seasons) |
| Gradient boosted trees + 47 features | ~45,000 shots (~5 seasons) |

### Evaluation metrics

- **Brier score** = (1/N) Σ (xG − outcome)² — proper scoring rule; the right
  choice for probability models
- **AUROC** — measures ranking only, ignores calibration; can be misleading
- **Ranked Probability Score (RPS)** — for multi-class probability assessment
- **Calibration curve** — bin predictions and check actual conversion rates

### The German school (tactical KPIs)

- **Umschaltmoment**: time from ball recovery → shot (transition speed)
- **Raumdeutung**: occupation of half-spaces (zone 14 / channels between
  centre-back and full-back)
- **Packing**: opponents bypassed by a pass or dribble — the primary
  Bundesliga verticality metric (Reinartz & Hegeler)
- **PPDA**: passes allowed per defensive action (pressing intensity)

---

## 11. Acquiring Metrics from This System

This section maps each analytical framework to the concrete **GQL queries**
(via the `query` tool) and **MCP convenience tools** needed to compute it
from the DFL data exposed by the server.

**Two surfaces:**

1. **GQL** (ISO/IEC 39075) — for event/graph data: shots, goals, passes,
   tackles, fouls, cards, set pieces, substitutions, appearances, matches,
   teams, players, stats. Auto-translated to KQL against the Fabric
   Eventhouse. Use `MATCH (n:NodeType) FILTER ... RETURN ... GROUP BY ...
   ORDER BY ... LIMIT`. See `football-analytics.instructions.md` for the
   full pattern catalogue.
2. **MCP convenience tools** (`mcp_bundesliga_*`) — for tracking-derived
   spatial/physical primitives that cannot be expressed in GQL alone
   (pitch control, distance, speed, group spread, pass-lane geometry,
   counterpressing detection).

**General principle:** If a formula requires data you cannot retrieve
directly, look up the paper, then map each input to the nearest available
GQL field or MCP tool. Implement a simplified, transparent approximation
rather than guessing — and state your assumptions.

### A. Expected Goals (xG)

xG is pre-computed by the DFL and stored on `Shot` and `Goal` nodes.

```gql
-- All shots in a match with xG features
MATCH (s:Shot) FILTER s.match_id = 'DFL-MAT-J0421K'
RETURN s.player_name, s.team_name, s.game_clock,
       s.xG, s.psxG, s.distance_to_goal, s.angle_to_goal,
       s.inside_box, s.type_of_shot, s.result
ORDER BY s.game_clock
```

- `xG` — DFL proprietary model
- `psxG` — Post-shot xG (incorporates shot placement)
- `distance_to_goal`, `angle_to_goal`, `inside_box` — Pre-computed features

To enrich a shot with live spatial context at the shot frame, combine the
GQL result with MCP tracking tools per shot:

- `mcp_bundesliga_count_players_within` — defenders/GK in shot triangle
- `mcp_bundesliga_entity_speed` — shooter speed at frame
- `mcp_bundesliga_distance_to_goal` — recompute geometry
- `mcp_bundesliga_entities_in_shot_triangle` — defenders blocking the line
- `mcp_bundesliga_goal_occlusion` — GK and defender screening
- `mcp_bundesliga_pressure_intensity` — Andrienko-style pressure

### B. Expected Threat (xT)

Not pre-computed. Approximate via zone-based progressive passing using
the `start_x`/`end_x` (or `x_position`) fields on `Pass` nodes.

```gql
-- Pass volume by pitch third (start vs end)
MATCH (p:Pass) FILTER p.evaluation = 'successful'
RETURN
  CASE WHEN p.start_x < -17.5 THEN 'def'
       WHEN p.start_x <  17.5 THEN 'mid'
       ELSE 'att' END AS from_zone,
  CASE WHEN p.end_x   < -17.5 THEN 'def'
       WHEN p.end_x   <  17.5 THEN 'mid'
       ELSE 'att' END AS to_zone,
  count(*) AS n
GROUP BY from_zone, to_zone
ORDER BY n DESC
```

Player-level progressive passing (proxy for xT contribution):

```gql
MATCH (p:Pass)
FILTER p.evaluation = 'successful' AND (p.end_x - p.start_x) > 10
RETURN p.player_name, count(*) AS prog_passes
GROUP BY p.player_name
ORDER BY prog_passes DESC LIMIT 20
```

### C. VAEP — Valuing Actions

Full VAEP requires training the `P_scores` / `P_concedes` classifiers.
The graph provides every required input.

```gql
-- Action sequence reconstruction for a match
MATCH (p:Pass) FILTER p.match_id = 'DFL-MAT-J0421K'
RETURN p.game_clock, p.player_name, p.team_name,
       p.evaluation, p.start_x, p.start_y, p.end_x, p.end_y
ORDER BY p.game_clock
```

Assist edges trace the goal-causation chain:

```gql
-- Top assisters via the GOAL_ASSIST edge
MATCH (g:Goal)-[:GOAL_ASSIST]->(a:Player)
RETURN a.name, count(*) AS assists
GROUP BY a.name
ORDER BY assists DESC LIMIT 10
```

For pressure / speed at the action frame, layer in `mcp_bundesliga_velocity`
and `mcp_bundesliga_pressure_intensity` per action.

### D. Pitch Control

True pitch control is computed by the tracking tool, not GQL.

- `mcp_bundesliga_pitch_control_at` — Spearman/Fernández probability at a
  pitch coordinate at a frame.
- `mcp_bundesliga_group_spread` — convex-hull / stretch index for any
  entity group.
- `mcp_bundesliga_group_centroid` — defensive line and block centroid.
- `mcp_bundesliga_team_shape` — formation snapshot.
- `mcp_bundesliga_defensive_line_height` — last-line x-coordinate.

To select frames of interest, query the event graph first, then call the
tracking tool with the resulting `match_id` and frame:

```gql
MATCH (s:Shot) FILTER s.match_id = 'DFL-MAT-J0421K' AND s.xG > 0.2
RETURN s.player_name, s.game_clock, s.xG
ORDER BY s.game_clock
```

Then `mcp_bundesliga_frame_at_minute` → `mcp_bundesliga_pitch_control_at`.

### E. Packing Rate

Packing requires line-of-goal projections (Reinartz & Hegeler). Use the
geometric MCP primitives, not GQL alone.

- `mcp_bundesliga_players_bypassed_by_action` — direct packing count.
- `mcp_bundesliga_pass_lane_check` — verifies whether a lane is open.
- `mcp_bundesliga_entities_in_shot_triangle` — bypassed-defender geometry.

GQL gives you the candidate passes; the MCP tools score them:

```gql
MATCH (p:Pass)
FILTER p.team_name CONTAINS 'Dortmund' AND p.evaluation = 'successful'
RETURN p.match_id, p.game_clock, p.player_name,
       p.start_x, p.start_y, p.end_x, p.end_y
ORDER BY p.game_clock LIMIT 200
```

### F. PPDA (Passes Per Defensive Action)

Compute opponent passes / own defensive actions per match in two GQL queries:

```gql
-- Opponent passes allowed (in opponent's half) by team
MATCH (p:Pass)
FILTER p.match_id = 'DFL-MAT-J0421K' AND p.start_x > -17.5
RETURN p.team_name, count(*) AS passes
GROUP BY p.team_name

-- Defensive actions: tackles + fouls in opponent half
MATCH (t:Tackle) FILTER t.match_id = 'DFL-MAT-J0421K'
RETURN t.team_name, count(*) AS tackles
GROUP BY t.team_name

MATCH (f:Foul) FILTER f.match_id = 'DFL-MAT-J0421K'
RETURN f.team_name, count(*) AS fouls
GROUP BY f.team_name
```

PPDA = (opponent passes in own defensive 2/3) / (own tackles + interceptions
+ fouls in opponent's defensive 2/3). Bundesliga elite: PPDA < 8.

### G. Transition Speed (Umschaltmoment) and Counterpressing

Filter `MatchPhase` nodes for transition windows, then measure recovery →
shot time:

```gql
-- Defensive transitions in a match
MATCH (ph:MatchPhase)
FILTER ph.match_id = 'DFL-MAT-J0421K' AND ph.match_phase = 'TransOff'
RETURN ph.section, ph.phase_start, ph.phase_end, ph.frame_count
ORDER BY ph.phase_start

-- Shots within 20 s of a transition window: join in client code
MATCH (s:Shot) FILTER s.match_id = 'DFL-MAT-J0421K'
RETURN s.player_name, s.team_name, s.game_clock, s.xG
ORDER BY s.game_clock
```

For Bauer & Anzer counterpressing detection, use:

- `mcp_bundesliga_pressure_intensity` — pressure on the new ball-carrier.
- `mcp_bundesliga_players_behind_ball` — Bauer's 4-player threshold.
- `mcp_bundesliga_group_spread` — local stretch index of nearest 5.
- `mcp_bundesliga_entity_speed` — speed of the regaining team.

Guardiola's 5-second rule: classify a recovery as successful if ball
possession returns within 5 s of the turnover frame (125 frames at 25 Hz).

### H. Physical Performance

Tracking-derived physical metrics live in dedicated MCP tools, not GQL:

- `mcp_bundesliga_distance_covered` — total distance per player per match.
- `mcp_bundesliga_speed_zone_analysis` — DFL zones SR1–SR6.
- `mcp_bundesliga_sprint_events` — discrete sprints (≥ 25.2 km/h, ≥ 2 s).
- `mcp_bundesliga_peak_speed_range`, `mcp_bundesliga_mean_speed_range`.
- `mcp_bundesliga_metabolic_power_analysis` — di Prampero metabolic load.
- `mcp_bundesliga_mechanical_load`, `mcp_bundesliga_fatigue_trend`.
- `mcp_bundesliga_forward_acceleration` — deep accelerations.

**Speed zones (DFL standard, km/h):** SR1 0–7.2 walk, SR2 7.2–14.4 jog,
SR3 14.4–19.8 run, SR4 19.8–25.2 high-speed, SR5 25.2–30.6 sprint,
SR6 30.6+ max sprint. Sprint threshold = 25.2 km/h ≡ 7.0 m/s.

**Frame rate:** 25 Hz. 1 second = 25 frames. Pitch coordinates are metres,
origin at centre, x ∈ [-52.5, 52.5], y ∈ [-34, 34]. Teams switch sides at
half-time.

### I. Player and Match Discovery

Always resolve names to IDs before calling tracking tools.

```gql
-- Resolve a player name to a node_id
MATCH (p:Player) FILTER p.name CONTAINS 'Kane'
RETURN p.node_id, p.name, p.position

-- Resolve a team
MATCH (t:Team) FILTER t.name CONTAINS 'Bayern'
RETURN t.node_id, t.name

-- Find matches for a team
MATCH (m:Match) FILTER m.home_team CONTAINS 'Bayern'
   OR m.away_team CONTAINS 'Bayern'
RETURN m.match_id, m.match_date, m.home_team, m.away_team,
       m.home_score, m.away_score
ORDER BY m.match_date DESC LIMIT 20
```

Or use `mcp_bundesliga_resolve_player_name` /
`mcp_bundesliga_find_player_matches` / `mcp_bundesliga_list_matches`
directly when you need to skip the GQL hop.

---

## 12. Scientific Reading List

_Consult these references when you need deeper methodology. If a user asks
about a technique not covered above, search for the paper online and apply
its methodology to the available data._

### Core Textbooks

1. **Ian Graham** — *How to Win the Premier League* (recruitment as the lever)
2. **David Sumpter** — *Soccermatics* (geometry and swarm intelligence)
3. **Christoph Biermann** — *Football Hackers* (German data revolution, Packing)
4. **Anderson & Sally** — *The Numbers Game* (weak-link game theory)

### Seminal Papers

| Topic | Authors | Key contribution |
|---|---|---|
| Space creation | Fernández & Bornn (2018) | SOG/SGG — valuing off-ball movement |
| Pitch control | Spearman (2018) | Physics-based possession probability |
| EPV | Fernández et al. (2019) | Deep learning Expected Possession Value |
| Pass physics | Spearman et al. (2017) | Interception radii and pass probability |
| VAEP | Decroos et al. (2019) | Valuing every touch via probability deltas |
| Pressing value | Robberechts (2019) | Quantifying defensive disruption |
| Expected Threat | Karun Singh (2018) | Zone-based progressive value |
| Dangerousity | Link et al. (2016) | Real-time danger from tracking data |
| Ghosting | Le et al. (2017) | Simulating optimal defender positioning |
| Formation analysis | Shaw & Glickman (2019) | Dynamic formation classification |
| Passing networks | Buldú et al. (2018) | Centrality and network science |
| Goal distribution | Cintia et al. (2015) | Goals as Poisson process |
| Mental pressure | Bransen et al. (2019) | Performance under stress |
| Playing style | Gyarmati et al. (2014) | Quantifying Tiki-Taka vs Counter |
| Packing | Reinartz & Hegeler | Primary Bundesliga verticality metric |
| Counterpressing | Bauer & Anzer (2021) | Gegenpressing detection and value |

### Research encouragement

When facing a question about an unfamiliar metric or technique:

1. **Search** for the paper or blog post describing the methodology
2. **Read** the formula definition and required input features
3. **Map** each input to the nearest available primitive in this system
4. **Implement** using DSL `extend` expressions and `summarize` aggregations
5. **Document** your approximation assumptions explicitly

It is better to implement a simplified but transparent approximation than
to avoid the analysis. State your assumptions clearly.

---

## 13. The Sportdirektor Mindset

### A. The "Stepping Stone" Model (50+1 Rule economics)

- **Feeder markets:** Ligue 1 (physicality/transition), Swiss Super League
  (tactical fit), Austrian Bundesliga (Red Bull pressing school)
- **The lifecycle:** Buy at 19–21. Develop for 2 years. Sell at 23–24 to
  the Premier League or Bayern Munich.
- **Efficiency:** High pass completion with low packing = **distressed asset**
  (sterile possession). Sell.

### B. Tactical philosophy (German school)

- **Pressing intensity:** PPDA < 8 = elite pressing team
- **Transition speed:** Minimize time from ball recovery → shot
- **Half-space occupation:** Value players who operate in zone 14 / channels
  between centre-back and full-back
- **Verticality:** Packing rate (opponents bypassed) over possession %

### C. Player valuation heuristics

```gql
-- Identify high-value, low-cost targets:
-- Players with many progressive successful passes
MATCH (p:Pass)
FILTER p.evaluation = 'successful' AND (p.end_x - p.start_x) > 10
RETURN p.player_name, count(*) AS prog
GROUP BY p.player_name
ORDER BY prog DESC LIMIT 20

-- Cross-reference with goals
MATCH (g:Goal)
RETURN g.player_name, count(*) AS goals
GROUP BY g.player_name
ORDER BY goals DESC LIMIT 20
```

### D. Risk-reward analysis

For any transfer target, compute:
1. **Offensive contribution:** goals + assists + progressive passes per 90
2. **Defensive contribution:** tackles won + counterpressing recovery rate
3. **Physical profile:** sprint count, distance covered, top speed
4. **Age-value curve:** years of development remaining vs. resale timeline

---

## 14. Capability Clustering Safeguards

Capability clusters are a model-selection exercise, not a charting shortcut.
Apply these rules whenever grouping players by similar strengths:

1. **Define the football population first.** Default to a defensible position
   family with comparable role demands (for example centre-backs, full-backs,
   central midfielders, wide attackers, or strikers). Do not default to all
   outfield players merely to increase sample size. Explain every inclusion,
   exclusion, and hybrid-role assignment.
2. **Justify the feature set.** State units, per-90 or possession
   normalization, missingness treatment, minimum-minutes threshold, scaling,
   and correlation/redundancy handling. Preserve unavailable values as
   unavailable rather than silently converting them to zero.
3. **Make sample size defensible.** A fixed minimum such as eight players is
   not adequate for a 19-dimensional clustering problem. Report `n`, feature
   count `p`, candidate cluster count `k`, and cluster membership sizes.
   Reduce dimensions/features or widen the evidence window when the data
   cannot support stable groups. No cluster may be justified by a single
   player unless it is explicitly labelled an outlier rather than a cluster.
4. **Select `k` with evidence.** Do not use `sqrt(n/2)`, a fixed clamp, or
   another arbitrary heuristic as the decision rule. Compare a stated
   candidate range using silhouette or an equivalent separation metric,
   cluster-size viability, and football interpretability.
5. **Test stability and sensitivity.** Refit across bootstrap/resampled
   populations or plausible feature/minutes thresholds and report membership
   stability. If small changes materially reassign players, present the
   result as exploratory and do not give clusters definitive role names.
6. **Interpret projections.** PCA/scatter axes must be named from their
   strongest signed loadings, with loadings, explained variance, quadrant
   meaning, and the fact that distance is a projection made visible beside
   the chart. A selected player must be labelled inside the plot.
7. **Organize the result by cluster.** Show cluster summaries and bounded,
   paginated member lists rather than one top-down list of the full
   population. Put the complete explained/printable player profile on a
   separate detail page.
8. **Record provenance.** Distinguish references actually consulted during
   this authoring run from bundled background reading. For live-verified
   literature, record title, author, URL/DOI, access date, and the exact
   methodological choice it informed. Never imply a bundled citation was
   consulted if it was not opened and checked.
