-- 퍼즐의 탑 94층 (owner, 12/25: ease the floor climbers are stuck on): 3층 오목 against the 어려움 AI within 4 min 30 s,
-- instead of the 매우 어려움 AI (50 min). Same row as src/lib/puzzleTower/floors.ts. An attempt already open keeps the
-- terms it started with (tower_attempts holds its own copy).
update public.tower_floors
   set level = 'hard', limit_ms = 270000, challenge = '{"kind": "time"}'::jsonb, updated_at = now()
 where floor = 94 and game = 'three_story_omok';
