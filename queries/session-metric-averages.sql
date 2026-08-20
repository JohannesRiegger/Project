-- Average of every athletics session-load metric across all valid sessions.
--
-- Shape: exactly one row per metric (55 rows), never one row per session.
-- All filtering, unpivoting, counting and averaging happens server-side so
-- the report transfers ~55 short rows instead of 2000 sessions x 90 columns.
--
-- Why TRY_CAST(... AS float): queries/athelete-sessions.schema.json profiled
-- 2000 rows of athletics.player_session_load and found the whole Catapult
-- half of the table (distance, velocity bands, accelerations, player load,
-- FMP, IMA, dives) NULL in every sampled row, so the profiler could not
-- infer a numeric type for those columns. TRY_CAST averages them correctly
-- whether they are stored numeric or as text, and yields NULL -- not an
-- error -- for any value that is neither. COUNT(metric_value) therefore
-- doubles as an honest per-metric data-coverage figure, which the report
-- renders next to every average.
--
-- The label/unit columns are emitted here, not mapped in Angular, so the
-- metric vocabulary of this report lives in exactly one place.

WITH session_scope AS (
    SELECT *
    FROM athletics.player_session_load
    WHERE valid_row = 1
),
totals AS (
    SELECT COUNT(*) AS total_sessions
    FROM session_scope
),
unpivoted AS (
    SELECT
        m.metric_order,
        m.metric_group,
        m.metric,
        m.label,
        m.unit,
        m.metric_value
    FROM session_scope AS l
    CROSS APPLY (VALUES
        -- Dauer
        (101, N'Dauer', N'total_duration',                             N'Gesamtdauer',                        N'min',    TRY_CAST(l.total_duration AS float)),
        (102, N'Dauer', N'field_time',                                 N'Zeit auf dem Feld',                  N'min',    TRY_CAST(l.field_time AS float)),
        (103, N'Dauer', N'bench_time',                                 N'Zeit auf der Bank',                  N'min',    TRY_CAST(l.bench_time AS float)),
        (104, N'Dauer', N'session_duration',                           N'Session-Dauer (Firstbeat)',          N'min',    TRY_CAST(l.session_duration AS float)),

        -- Distanz
        (201, N'Distanz', N'total_distance',                           N'Gesamtdistanz',                      N'm',      TRY_CAST(l.total_distance AS float)),
        (202, N'Distanz', N'hsr_distance',                             N'High-Speed-Running-Distanz',         N'm',      TRY_CAST(l.hsr_distance AS float)),
        (203, N'Distanz', N'sprint_distance',                          N'Sprintdistanz',                      N'm',      TRY_CAST(l.sprint_distance AS float)),

        -- Geschwindigkeitszonen
        (301, N'Geschwindigkeitszonen', N'velocity_band5_total_distance',       N'Zone 5 - Distanz',                   N'm',      TRY_CAST(l.velocity_band5_total_distance AS float)),
        (302, N'Geschwindigkeitszonen', N'velocity_band6_total_distance',       N'Zone 6 - Distanz',                   N'm',      TRY_CAST(l.velocity_band6_total_distance AS float)),
        (303, N'Geschwindigkeitszonen', N'velocity_band7_total_distance',       N'Zone 7 - Distanz',                   N'm',      TRY_CAST(l.velocity_band7_total_distance AS float)),
        (304, N'Geschwindigkeitszonen', N'velocity_band8_total_distance',       N'Zone 8 - Distanz',                   N'm',      TRY_CAST(l.velocity_band8_total_distance AS float)),
        (305, N'Geschwindigkeitszonen', N'velocity_band5_distance_percentage',  N'Zone 5 - Anteil',                    N'%',      TRY_CAST(l.velocity_band5_distance_percentage AS float)),
        (306, N'Geschwindigkeitszonen', N'velocity_band6_distance_percentage',  N'Zone 6 - Anteil',                    N'%',      TRY_CAST(l.velocity_band6_distance_percentage AS float)),
        (307, N'Geschwindigkeitszonen', N'velocity_band7_distance_percentage',  N'Zone 7 - Anteil',                    N'%',      TRY_CAST(l.velocity_band7_distance_percentage AS float)),
        (308, N'Geschwindigkeitszonen', N'velocity_band8_distance_percentage',  N'Zone 8 - Anteil',                    N'%',      TRY_CAST(l.velocity_band8_distance_percentage AS float)),
        (309, N'Geschwindigkeitszonen', N'velocity2_band5_total_distance',      N'Zone 5 (Profil 2) - Distanz',        N'm',      TRY_CAST(l.velocity2_band5_total_distance AS float)),
        (310, N'Geschwindigkeitszonen', N'velocity2_band6_total_distance',      N'Zone 6 (Profil 2) - Distanz',        N'm',      TRY_CAST(l.velocity2_band6_total_distance AS float)),
        (311, N'Geschwindigkeitszonen', N'velocity2_band7_total_distance',      N'Zone 7 (Profil 2) - Distanz',        N'm',      TRY_CAST(l.velocity2_band7_total_distance AS float)),
        (312, N'Geschwindigkeitszonen', N'velocity2_band8_total_distance',      N'Zone 8 (Profil 2) - Distanz',        N'm',      TRY_CAST(l.velocity2_band8_total_distance AS float)),
        (313, N'Geschwindigkeitszonen', N'velocity2_band5_distance_percentage', N'Zone 5 (Profil 2) - Anteil',         N'%',      TRY_CAST(l.velocity2_band5_distance_percentage AS float)),
        (314, N'Geschwindigkeitszonen', N'velocity2_band6_distance_percentage', N'Zone 6 (Profil 2) - Anteil',         N'%',      TRY_CAST(l.velocity2_band6_distance_percentage AS float)),
        (315, N'Geschwindigkeitszonen', N'velocity2_band7_distance_percentage', N'Zone 7 (Profil 2) - Anteil',         N'%',      TRY_CAST(l.velocity2_band7_distance_percentage AS float)),
        (316, N'Geschwindigkeitszonen', N'velocity2_band8_distance_percentage', N'Zone 8 (Profil 2) - Anteil',         N'%',      TRY_CAST(l.velocity2_band8_distance_percentage AS float)),

        -- Tempo
        (401, N'Tempo', N'max_vel',                                    N'Maximalgeschwindigkeit',             N'm/s',    TRY_CAST(l.max_vel AS float)),
        (402, N'Tempo', N'percentage_max_velocity',                    N'Anteil der Maximalgeschwindigkeit',  N'%',      TRY_CAST(l.percentage_max_velocity AS float)),

        -- Beschleunigung
        (501, N'Beschleunigung', N'total_accelerations',                N'Beschleunigungen',                   N'Anzahl', TRY_CAST(l.total_accelerations AS float)),
        (502, N'Beschleunigung', N'total_decelerations',                N'Abbremsungen',                       N'Anzahl', TRY_CAST(l.total_decelerations AS float)),
        (503, N'Beschleunigung', N'explosive_efforts',                  N'Explosive Aktionen',                 N'Anzahl', TRY_CAST(l.explosive_efforts AS float)),
        (504, N'Beschleunigung', N'max_effort_acceleration',            N'Max. Beschleunigung',                N'm/s²',   TRY_CAST(l.max_effort_acceleration AS float)),
        (505, N'Beschleunigung', N'max_effort_deceleration',            N'Max. Abbremsung',                    N'm/s²',   TRY_CAST(l.max_effort_deceleration AS float)),
        (506, N'Beschleunigung', N'gen2_acceleration_band1_total_effort_count', N'Accel-Band 1 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band1_total_effort_count AS float)),
        (507, N'Beschleunigung', N'gen2_acceleration_band2_total_effort_count', N'Accel-Band 2 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band2_total_effort_count AS float)),
        (508, N'Beschleunigung', N'gen2_acceleration_band3_total_effort_count', N'Accel-Band 3 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band3_total_effort_count AS float)),
        (509, N'Beschleunigung', N'gen2_acceleration_band6_total_effort_count', N'Accel-Band 6 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band6_total_effort_count AS float)),
        (510, N'Beschleunigung', N'gen2_acceleration_band7_total_effort_count', N'Accel-Band 7 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band7_total_effort_count AS float)),
        (511, N'Beschleunigung', N'gen2_acceleration_band8_total_effort_count', N'Accel-Band 8 - Aktionen',    N'Anzahl', TRY_CAST(l.gen2_acceleration_band8_total_effort_count AS float)),

        -- IMA (Inertial Movement Analysis)
        (601, N'IMA', N'ima_band3_accel_count',                        N'IMA Band 3 - vorwärts',              N'Anzahl', TRY_CAST(l.ima_band3_accel_count AS float)),
        (602, N'IMA', N'ima_band3_decel_count',                        N'IMA Band 3 - rückwärts',             N'Anzahl', TRY_CAST(l.ima_band3_decel_count AS float)),
        (603, N'IMA', N'ima_band3_left_count',                         N'IMA Band 3 - links',                 N'Anzahl', TRY_CAST(l.ima_band3_left_count AS float)),
        (604, N'IMA', N'ima_band3_right_count',                        N'IMA Band 3 - rechts',                N'Anzahl', TRY_CAST(l.ima_band3_right_count AS float)),

        -- Player Load
        (701, N'Player Load', N'total_player_load',                    N'Player Load',                        N'AU',     TRY_CAST(l.total_player_load AS float)),
        (702, N'Player Load', N'average_player_load',                  N'Player Load (Mittel)',               N'AU',     TRY_CAST(l.average_player_load AS float)),
        (703, N'Player Load', N'player_load_per_minute',               N'Player Load pro Minute',             N'AU/min', TRY_CAST(l.player_load_per_minute AS float)),
        (704, N'Player Load', N'player_load_per_metre',                N'Player Load pro Meter',              N'AU/m',   TRY_CAST(l.player_load_per_metre AS float)),
        (705, N'Player Load', N'mechanical_load',                      N'Mechanische Last',                   N'AU',     TRY_CAST(l.mechanical_load AS float)),

        -- Metabolische Leistung (FMP)
        (801, N'Metabolische Leistung', N'fmp_running_high_duration',   N'FMP Laufen hoch - Dauer',           N's',      TRY_CAST(l.fmp_running_high_duration AS float)),
        (802, N'Metabolische Leistung', N'fmp_dynamic_med_duration',    N'FMP dynamisch mittel - Dauer',      N's',      TRY_CAST(l.fmp_dynamic_med_duration AS float)),
        (803, N'Metabolische Leistung', N'fmp_dynamic_high_duration',   N'FMP dynamisch hoch - Dauer',        N's',      TRY_CAST(l.fmp_dynamic_high_duration AS float)),
        (804, N'Metabolische Leistung', N'fmp_dynamic_total_duration',  N'FMP dynamisch gesamt - Dauer',      N's',      TRY_CAST(l.fmp_dynamic_total_duration AS float)),

        -- Torhüter
        (901, N'Torhüter', N'total_dive_load',                         N'Dive Load',                          N'AU',     TRY_CAST(l.total_dive_load AS float)),
        (902, N'Torhüter', N'total_dives_left',                        N'Hechten links',                      N'Anzahl', TRY_CAST(l.total_dives_left AS float)),
        (903, N'Torhüter', N'total_dives_right',                       N'Hechten rechts',                     N'Anzahl', TRY_CAST(l.total_dives_right AS float)),

        -- Interne Last (Firstbeat)
        (1001, N'Interne Last', N'trimp',                              N'TRIMP',                              N'AU',     TRY_CAST(l.trimp AS float)),
        (1002, N'Interne Last', N'high_intensity_training_minutes',    N'Minuten hoher Intensität',           N'min',    TRY_CAST(l.high_intensity_training_minutes AS float)),
        (1003, N'Interne Last', N'average_heart_rate',                 N'Durchschnittliche Herzfrequenz',     N'bpm',    TRY_CAST(l.average_heart_rate AS float))
    ) AS m(metric_order, metric_group, metric, label, unit, metric_value)
)
SELECT
    v.metric_order,
    v.metric_group,
    v.metric,
    v.label,
    v.unit,
    t.total_sessions,
    COUNT(v.metric_value)             AS sessions_with_value,
    ROUND(AVG(v.metric_value), 3)     AS avg_value,
    ROUND(MIN(v.metric_value), 3)     AS min_value,
    ROUND(MAX(v.metric_value), 3)     AS max_value
FROM unpivoted AS v
CROSS JOIN totals AS t
GROUP BY v.metric_order, v.metric_group, v.metric, v.label, v.unit, t.total_sessions
ORDER BY v.metric_order