-- 퍼즐의 탑 35층 (owner, 12/25): 십이장기 against the 쉬움 AI instead of the 보통 AI, same 50 minutes. Same row as
-- src/lib/puzzleTower/floors.ts. An attempt already open keeps the terms it started with (tower_attempts holds its own copy).
update public.tower_floors
   set level = 'easy', updated_at = now()
 where floor = 35 and game = 'janggi';
