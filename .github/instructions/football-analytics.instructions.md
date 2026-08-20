---
applyTo: "**"
description: "GQL query patterns for football analytics: how to shape match, team and player queries, which aggregations and filters are available, and the idioms that keep results fast and correct. Read before writing or editing any GQL named query."
---

# Football Analytics — GQL Query Patterns

## Query Language

The `query` tool accepts **GQL (ISO/IEC 39075)** syntax. The server
auto-translates GQL to KQL internally against the Fabric Eventhouse database.

## Single-node Queries

Scan a node type, filter, aggregate, return results:

```
MATCH (s:Shot) FILTER s.team_name CONTAINS 'Bayern'
RETURN s.player_name, count(*) AS shots, sum(s.xG) AS total_xg
GROUP BY s.player_name ORDER BY total_xg DESC LIMIT 10
```

Available node types: Goal, Shot, Pass, Tackle, Foul, Card, SetPiece,
Substitution, Appearance, Match, Team, Player, Stadium, Coach, Official,
Period, MatchPhase, PlayerStats, TeamStats, GenericEvent, Nutmeg.

## Multi-hop Graph Traversals

Chain nodes and edges for relationship queries:

```
-- Goals with scorer and team (2-hop)
MATCH (g:Goal)-[:GOAL_BY]->(p:Player)-[:PLAYS_FOR]->(t:Team)
RETURN p.name, t.name, count(*) AS goals
GROUP BY p.name, t.name ORDER BY goals DESC LIMIT 10

-- Shots at a specific stadium (3-hop)
MATCH (s:Shot)-[:SHOT_BY]->(p:Player)-[:PLAYS_FOR]->(t:Team)
-[:HOME_TEAM]<-(m:Match)-[:PLAYED_AT]->(st:Stadium)
FILTER st.name CONTAINS 'Allianz'
RETURN p.name, count(*) AS shots GROUP BY p.name
```

## Schema Inspection

Use `| getschema` to discover fields for any node type:

```
Shot | getschema
Pass | getschema
Appearance | getschema
```

## Common Recipes

### Scoring
```
-- Top scorers
MATCH (g:Goal) RETURN g.player_name, count(*) AS goals
GROUP BY g.player_name ORDER BY goals DESC LIMIT 10

-- Goals by team
MATCH (g:Goal) RETURN g.team_name, count(*) AS goals
GROUP BY g.team_name ORDER BY goals DESC

-- xG leaders
MATCH (s:Shot) RETURN s.player_name, sum(s.xG) AS total_xg, count(*) AS shots
GROUP BY s.player_name ORDER BY total_xg DESC LIMIT 10

-- Shot types for a player
MATCH (s:Shot) FILTER CONTAINS(s.player_name, 'Kane')
RETURN s.type_of_shot, s.result, count(*) AS n
GROUP BY s.type_of_shot, s.result
```

### Passing
```
-- Pass completion by team
MATCH (p:Pass) FILTER p.team_name CONTAINS 'Dortmund'
RETURN p.evaluation, count(*) AS cnt
GROUP BY p.evaluation

-- Top passers
MATCH (p:Pass) FILTER p.evaluation = 'successful'
RETURN p.player_name, count(*) AS passes
GROUP BY p.player_name ORDER BY passes DESC LIMIT 10
```

### Defending
```
-- Tackle success by team
MATCH (t:Tackle) RETURN t.team_name, count(*) AS tackles
GROUP BY t.team_name ORDER BY tackles DESC

-- Most fouled players
MATCH (f:Foul) RETURN f.player_name, count(*) AS fouls
GROUP BY f.player_name ORDER BY fouls DESC LIMIT 10
```

### Match-level
```
-- Match events for a specific match
MATCH (s:Shot) FILTER s.match_id = 'DFL-MAT-J0421K'
RETURN s.player_name, s.team_name, s.result, s.xG, s.game_clock

-- Cards in a match
MATCH (c:Card) FILTER c.match_id = 'DFL-MAT-J0421K'
RETURN c.player_name, c.card_color, c.game_clock
```

### Set Pieces
```
-- Set piece types by team
MATCH (sp:SetPiece) FILTER sp.team_name CONTAINS 'Gladbach'
RETURN sp.sp_type, count(*) AS n
GROUP BY sp.sp_type ORDER BY n DESC
```

## Field Reference

Use `help('fields')` or `<NodeType> | getschema` for the complete list.
Key fields per node type:

- **Shot/Goal**: player_name, team_name, match_id, game_clock, xG,
  type_of_shot, result, inside_box, distance_to_goal, source_type,
  assist_player_id
- **Pass**: player_name, team_name, match_id, game_clock, evaluation,
  play_origin, x_position, y_position
- **Tackle**: player_name, team_name, match_id, game_clock
- **Foul**: player_name, team_name, match_id, game_clock, foul_type
- **Card**: player_name, team_name, match_id, card_color
- **Appearance**: player_name, team_name, match_id, playing_position,
  is_starter
- **Match**: match_id, home_team, away_team, home_score, away_score
- **MatchPhase**: match_phase, section, phase_start, phase_end, frame_count

## Edge Type Reference

Structural: PLAYS_FOR, HOME_TEAM, AWAY_TEAM, PLAYED_AT, TEAM_MEMBER_OF
Shots: SHOT_BY, SHOT_IN_MATCH, SHOT_ASSIST
Goals: GOAL_BY, GOAL_IN_MATCH, GOAL_BY_TEAM, GOAL_ASSIST
Passes: PASS_BY, PASS_TO, PASS_IN_MATCH, PASS_BY_TEAM
Tackles: TACKLE_WINNER, TACKLE_LOSER, TACKLE_IN_MATCH, TACKLE_BY_TEAM
Fouls: FOUL_BY, FOUL_AGAINST, FOUL_IN_MATCH
Set Pieces: SP_BY, SP_IN_MATCH, SP_BY_TEAM
Cards: CARD_FOR, CARD_IN_MATCH
Substitutions: SUB_IN, SUB_OUT, SUB_IN_MATCH, REPLACED_BY
Appearances: APPEARED_IN, APPEARED_FOR
Officials: OFFICIATED
Coaches: COACHED_IN, COACHES
Phases: PHASE_IN_MATCH, PHASE_BY_TEAM
Stats: STATS_FOR_PLAYER, STATS_IN_MATCH, TSTATS_FOR_TEAM, TSTATS_IN_MATCH
