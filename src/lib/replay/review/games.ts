// One adapter per game: my moves out of the kept game, each with a judge made of the game's own AI or rules check.
// Nothing here changes how an AI plays; it only reads their functions. Runs in review.worker.ts.
import * as J from '../../janggi';
import * as RJ from '../../russianJanggi';
import * as F from '../../flipOmok';
import * as T from '../../threeStoryOmok';
import * as M from '../../morris';
import { HellEngine } from '../../blindGomokuHell';
import { findWinningLine } from '../../blindGomoku';
import { TsoEngine } from '../../threeStoryOmokHell';
import { type LaserAction, type LaserOwner, type LaserPiece, applyLaserAction } from '../../laserJanggi';
import { __test as laserAi, thinkLaser } from '../../laserJanggiAi';
import { type MonorailState, type RailTile, answerChallenge, chooseMonorailAction, declareImpossible, findCompletion, playMonorail } from '../../monorail';
import { type CldBoard, place as cldPlace, solve } from '../../colorLinkDuel';
import { aiPlaceClassic } from '../../colorLinkDuelAi';
import { type PoBets, budgetAfter, other as poOther, pointOwners } from '../../pointOmok';
import { splitValues } from '../../pointOmokAi';
import { type GameMode, type Piece, type Variant, chooseBotAction, evaluatePosition, getTerritory, modeWinners, modesOf, nextPlayerOf } from '../../wallgo';
import { hellSearch } from '../../wallgoHell';
import type { GameId } from '../../stats';
import * as D from '../decode';
import { SURE, type Turn, chance } from './judge';

type Data = { game: GameId; moves: unknown; legacy: unknown };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

// ── 십이장기, 러시안 장기 ── every legal move is scored in one search.
function janggi({ moves: m, legacy }: Data): Turn[] | null {
  const d = D.decodeJanggi(m ?? legacy); if (!d) return null;
  return d.moves.flatMap((played, i): Turn[] => {
    const before = d.states[i];
    if (before.turn !== d.me) return [];
    return [{ from: i, at: i + 1, won: d.states[i + 1].winner === d.me && d.states[i + 1].reason !== 'resign' && d.states[i + 1].reason !== 'timeout',
      judge: (ms) => {
        // The repetition ban applies here as it did in the game.
        const allowed = J.playableActions({ ...before, moves: d.moves.slice(0, i) });
        const scored = J.scoreActions(before, ms * 3).filter((s) => allowed.some((a) => same(a, s.action)));
        const mine = scored.find((s) => same(s.action, played));
        if (!mine || scored.length < 2) return null;
        const best = scored.reduce((a, b) => (b.value > a.value ? b : a), mine);
        const of = (v: number) => (v >= J.WIN_SCORE ? 1 : v <= -J.WIN_SCORE ? 0 : chance(v, 3.5));
        return { best: of(best.value), mine: of(mine.value), better: { g: 'janggi', a: best.action },
          topic: (k) => (k === 'save' ? (before.board[(played as { from?: number }).from ?? -1]?.type === 'wang' ? 'king' : best.action.kind === 'drop' ? 'block' : 'king') : k === 'win' ? 'threat' : played.kind === 'move' ? 'hole' : 'hand') };
      } }];
  });
}

function russianJanggi({ moves: m, legacy }: Data): Turn[] | null {
  const d = D.decodeRussianJanggi(m ?? legacy); if (!d) return null;
  return d.moves.flatMap((played, i): Turn[] => {
    const before = d.states[i];
    if (before.turn !== d.me || played.kind === 'pass') return [];
    return [{ from: i, at: i + 1, won: d.states[i + 1].winner === d.me && d.states[i + 1].reason === 'line',
      judge: (ms) => {
        const scored = RJ.scoreActions(before, ms * 3), mine = scored.find((s) => same(s.action, played));
        if (!mine || scored.length < 2) return null;
        const best = scored.reduce((a, b) => (b.value > a.value ? b : a), mine);
        const of = (v: number) => (v >= 900 ? 1 : v <= -900 ? 0 : chance(v, 45));
        return { best: of(best.value), mine: of(mine.value), better: { g: 'russian_janggi', a: best.action },
          topic: (k) => (k === 'win' ? 'winNow' : k === 'save' ? (played.kind === 'move' ? 'uncork' : 'block') : 'fork') };
      } }];
  });
}

// ── 블라인드 오목, 뒤집기 오목 ── forced wins only: did I have one, did I give one away?
function blindGomoku({ moves: m, legacy }: Data): Turn[] | null {
  const d = D.decodeBlindGomoku(m ?? legacy); if (!d) return null;
  const engine = new HellEngine(() => 0.5), last = d.moves.length;
  const think = (upTo: { row: number; col: number }[], ms: number) => { const r = engine.think(upTo, ms); return { ...r, sure: r.kind === 'five' || r.kind === 'vcf' || r.kind === 'vct' }; };
  return d.moves.flatMap((played, i): Turn[] => {
    if (i % 2 !== d.me || i < 4) return [];
    const before = d.moves.slice(0, i), after = d.moves.slice(0, i + 1);
    return [{ from: i, at: i + 1, won: i + 1 === last && !!findWinningLine(d.moves),
      judge: (ms) => {
        const own = think(before, ms * 2);
        const hit = own.row === played.row && own.col === played.col;
        if (hit) return null;
        const foe = think(after, ms * 2);
        const better = { g: 'blind_gomoku' as const, at: own.row * 15 + own.col };
        const topic = (k: string) => (k === 'win' ? 'twoWay' : 'unsure');
        if (own.sure) return { best: 1, mine: foe.sure ? 0 : 0.5, better, topic };
        if (!foe.sure || think([...before, own], ms * 2).sure) return null;
        return { best: 0.5, mine: 0, better, topic };
      } }];
  });
}

function flipOmok({ moves: m }: Data): Turn[] | null {
  const d = D.decodeFlipOmok(m); if (!d) return null;
  const foe = F.other(d.me);
  return d.frames.flatMap((f, at): Turn[] => {
    if (at < 5 || (at % 2 ? 1 : 2) !== d.me) return [];
    const before = d.frames[at - 1];
    return [{ from: at - 1, at, won: !!f.win,
      judge: (ms) => {
        const own = F.findForcedWin(before.board, d.me, before.charges, ms * 2);
        const flipped = f.charges[d.me] < before.charges[d.me];
        if (own && own.at === f.last && own.flip === flipped) return null;
        const lost = !!F.findForcedWin(f.board, foe, f.charges, ms * 2);
        const topic = (k: string) => (k === 'win' ? 'fork' : f.charges[foe] > 0 ? 'back' : 'reserve');
        if (own) return { best: 1, mine: lost ? 0 : 0.5, better: { g: 'flip_omok', a: own }, topic };
        if (!lost) return null;
        const a = F.chooseMove(before.board, d.me, before.charges, 'hard'), res = F.play(before.board, a.at, d.me, a.flip);
        const left = [...before.charges] as F.Charges; if (a.flip) left[d.me] -= 1;
        if (F.findForcedWin(res.board, foe, left, ms * 2)) return null; // it was lost already
        return { best: 0.5, mine: 0, better: { g: 'flip_omok', a }, topic };
      } }];
  });
}

/** For engines that only name their own move: plays it and mine, and searches both positions for as long. */
function compare<S, A>(before: S, mine: { a: A; state: S }, best: { a: A; state: S } | null, value: (s: S) => number) {
  if (!best || same(best.a, mine.a)) return null;
  const b = value(best.state), m = value(mine.state);
  return { best: Math.max(b, m), mine: m };
}

// ── 3층 오목 ──
function threeStory({ moves: m, legacy }: Data): Turn[] | null {
  const d = D.decodeThreeStory(m ?? legacy); if (!d) return null;
  const engine = new TsoEngine(), rng = () => 0.5;
  /** My chance in a position, whoever moves next. A lone safe move comes back without a score, so it is played on. */
  const value = (start: T.TsoRound, ms: number): number => {
    let s = start;
    for (let k = 0; k < 4; k += 1) {
      if (T.isOver(s)) return s.winner === null ? 0.5 : s.winner === d.me ? 1 : 0;
      const r = engine.choose(s, ms, rng), sign = T.turnOf(s) === d.me ? 1 : -1;
      if (!r.action) return 0.5;
      // Only a win on the very next move is certain; a longer one was read with most replies left out.
      if (Math.abs(r.score) >= 1_000_000 - 1000) return r.depth === 1 ? (sign > 0 ? 1 : 0) : r.score * sign > 0 ? SURE : 1 - SURE;
      if (r.depth > 1) return chance(r.score * sign, 260);
      s = T.play(s, r.action)!;
    }
    return 0.5;
  };
  return d.frames.flatMap((f, at): Turn[] => {
    const before = d.frames[at - 1]?.state, l = f.last;
    if (!before || !l || l.k === 'pass' || d.frames[at - 1].round !== f.round || T.isOver(before) || T.turnOf(before) !== d.me || T.inOpening(before)) return [];
    const played: T.TsoAction = l.k === 'move' ? { k: 'move', from: l.from, to: l.to } : { k: 'place', to: l.to };
    return [{ from: at - 1, at, won: f.state.winner === d.me && f.state.ending !== 'resign',
      judge: (ms) => {
        const a = engine.choose(before, ms, rng).action, next = a && T.play(before, a);
        const v = compare(before, { a: played, state: f.state }, next ? { a, state: next } : null, (s) => value(s, ms));
        return v && { ...v, better: { g: 'three_story_omok', a: a! }, topic: (k) => (k === 'win' ? 'tower' : k === 'save' ? 'cover' : played.k === 'move' ? 'leave' : 'cover') };
      } }];
  });
}

// ── 레이저 장기 ──
function laser({ moves: m }: Data): Turn[] | null {
  const d = D.decodeLaser(m); if (!d) return null;
  const foe = (1 - d.me) as LaserOwner;
  type S = { pieces: LaserPiece[]; w: LaserOwner | null };
  const apply = (pieces: LaserPiece[], a: LaserAction): S => { const r = applyLaserAction(pieces, d.me, a)!; return { pieces: r.pieces, w: r.winner }; };
  const king = (pieces: LaserPiece[], o: LaserOwner) => pieces.some((p) => p.type === 'king' && p.owner === o);
  const end = (pieces: LaserPiece[]): LaserOwner | null => (!king(pieces, d.me) ? foe : !king(pieces, foe) ? d.me : null);
  return d.frames.flatMap((f, at): Turn[] => {
    if (!at || (d.first + at - 1) % 2 !== d.me) return [];
    const before = d.frames[at - 1].pieces;
    return [{ from: at - 1, at, won: end(f.pieces) === d.me,
      judge: (ms) => {
        const a = thinkLaser(before, d.me, 'hard', ms)?.action;
        if (!a) return null;
        const mine: S = { pieces: f.pieces, w: end(f.pieces) }, best = apply(before, a);
        // Compared by where the pieces stand: the same step can be written with another piece order.
        const where = (s: S) => s.pieces.map((p) => `${p.id}${p.row}${p.col}${p.direction}`).sort().join();
        if (where(mine) === where(best)) return null;
        const v = compare({ pieces: before, w: null } as S, { a: where(mine), state: mine }, { a: where(best), state: best }, (s) => {
          if (s.w !== null) return s.w === d.me ? 1 : 0;
          const r = thinkLaser(s.pieces, foe, 'hard', ms);
          if (!r) return 0.5;
          return Math.abs(r.score) >= laserAi.WIN / 2 ? (r.score > 0 ? 0 : 1) : chance(-r.score, 420);
        });
        return v && { ...v, better: { g: 'laser_janggi', a }, topic: (k) => (mine.w === foe ? 'ownBeam' : k === 'win' ? 'twoStep' : k === 'save' ? 'nextBeam' : 'mirror') };
      } }];
  });
}

// ── 나인 멘스 모리스 ──
function morris({ moves: m }: Data): Turn[] | null {
  const d = D.decodeMorris(m); if (!d) return null;
  return d.frames.flatMap((f, at): Turn[] => {
    const prev = d.frames[at - 1], played = f.state.last;
    if (!prev || prev.round !== f.round || !played || prev.state.turn !== f.mine || prev.state.winner !== null) return [];
    const before = prev.state;
    return [{ from: at - 1, at, won: f.state.winner === f.mine,
      judge: (ms) => {
        const deep = ms > 200, scored = M.scoreMorrisMoves(before, deep ? 6 : 4, ms * (deep ? 600 : 350));
        const mine = scored.find((s) => same(s.move, played));
        if (!mine || scored.length < 2) return null;
        const of = (v: number) => (v >= 90_000 ? 1 : v <= -90_000 ? 0 : chance(v, 1300));
        return { best: of(scored[0].value), mine: of(mine.value), better: { g: 'nine_mens_morris', a: scored[0].move },
          topic: (k) => (k === 'win' ? 'fork' : scored[0].move.remove !== null && played.remove === null ? 'fork' : M.placing(before) ? 'blockTwo' : 'room') };
      } }];
  });
}

// ── 포인트 오목 ── with both bids known: could the same points have bought a better split?
function pointOmok({ moves: m }: Data): Turn[] | null {
  const d = D.decodePointOmok(m); if (!d) return null;
  const foe = poOther(d.me), bids: number[][] = [];
  return d.frames.flatMap((f, at): Turn[] => {
    const r = f.round;
    if (!r?.bets) return [];
    const budget = budgetAfter(bids), before = d.frames[at - 1].board, theirs = r.bets[foe], paid = r.bets[d.me];
    bids.push(paid);
    const maskOf = (owners: number[]) => owners.reduce((n, o, i) => n | (o === d.me ? 1 << i : 0), 0);
    const mine = maskOf(r.owners);
    return [{ from: at - 1, at, won: f.lines.some((l) => l.seat === d.me) && !f.lines.some((l) => l.seat === foe),
      judge: () => {
        const values = splitValues(before, r.triple, d.me), of = (v: number) => (v >= 1_000_000 ? 1 : v <= -1_000_000 ? 0 : chance(v, 300));
        const tie = r.chooser === d.me ? 1 : 0; // the chooser loses ties
        const now = of(values[mine]), spent = paid[0] + paid[1] + paid[2];
        let best: { bets: PoBets; owners: (0 | 1)[]; v: number; cost: number } | null = null;
        for (let want = 0; want < 8; want += 1) {
          const bets = theirs.map((n, i) => (want & (1 << i) ? Math.max(1, n + tie) : 1)) as PoBets, cost = bets[0] + bets[1] + bets[2];
          if (cost > budget) continue;
          const owners = pointOwners(d.me === 0 ? [bets, theirs] : [theirs, bets], r.chooser), raw = of(values[maskOf(owners)]);
          // Points spent now are missing later, unless this round decides the game.
          const v = raw === 1 || now === 0 ? raw : raw - Math.max(0, cost - spent) * 0.02;
          if (!best || v > best.v + 1e-9 || (Math.abs(v - best.v) < 1e-9 && cost < best.cost)) best = { bets, owners, v, cost };
        }
        if (!best || maskOf(best.owners) === mine) return null;
        const lost = r.triple.findIndex((_, i) => best!.owners[i] === d.me && r.owners[i] !== d.me);
        return { best: best.v, mine: now, better: { g: 'point_omok', bets: best.bets, owners: best.owners },
          topic: () => (lost >= 0 && tie && paid[lost] === theirs[lost] ? 'tie' : 'big') };
      } }];
  });
}

// ── 모노레일 ── whether the loop can still be closed is worked out exactly.
function monorail({ moves: m }: Data): Turn[] | null {
  const d = D.decodeMonorail(m); if (!d) return null;
  const { me, game } = d, log = game.log ?? [];
  const missing = (s: MonorailState, all: RailTile[]) => { const on = new Set(s.tiles.map((t) => `${t.r},${t.c}`)); return all.filter((t) => !on.has(`${t.r},${t.c}`)); };
  const better = (s: MonorailState) => { const a = chooseMonorailAction(s, 'hard', () => 0.5); return a.t === 'move' ? a.move.tiles : null; };
  /** After my move: 0 when the other side can call it or close the loop at once. */
  const after = (s: MonorailState): number => {
    if (s.winner !== null) return s.winner === me ? 1 : 0;
    if (!findCompletion(s)) return 0;
    const tiles = better(s);
    return tiles && playMonorail(s, { tiles })?.winner === s.turn ? 0 : 0.5;
  };
  let used = 0;
  return log.flatMap((entry, i): Turn[] => {
    const tiles = game.tiles.slice(0, used), placed = game.tiles.slice(used, used + entry.n);
    used += entry.n;
    if (entry.by !== me || entry.kind === 'prove') return [];
    const before: MonorailState = { ...game, tiles, log: [], moveNo: i, turn: me, winner: null, reason: null, challenger: null, last: null, proof: null };
    const turn = { from: i, at: i + 1 };
    if (entry.kind === 'give-up') return [{ ...turn, judge: () => {
      const s = declareImpossible({ ...before, turn: (1 - me) as 0 | 1 }), answer = s && answerChallenge(s);
      return answer?.t === 'prove' ? { best: 1, mine: 0, better: { g: 'monorail', tiles: missing(before, answer.tiles) }, topic: () => 'detour' } : null;
    } }];
    if (entry.kind === 'call') return [{ ...turn, judge: () => {
      if (!findCompletion(before)) return null;
      const t = better(before);
      return t && { best: 0.5, mine: 0, better: { g: 'monorail', tiles: t }, topic: () => 'hasty' };
    } }];
    const next = playMonorail(before, { tiles: placed });
    return [{ ...turn, won: next?.winner === me, judge: () => {
      if (!next) return null;
      if (!findCompletion(before)) return { best: 1, mine: 0, better: { g: 'monorail', call: true }, topic: () => 'check' };
      const t = better(before), alt = t && playMonorail(before, { tiles: t });
      if (!t || !alt) return null;
      const mine = after(next), best = after(alt);
      return { best: Math.max(best, mine), mine, better: { g: 'monorail', tiles: t }, topic: () => (findCompletion(next) ? 'three' : 'dead') };
    } }];
  });
}

// ── 컬러 링크 대결 ── the solver says whether the board can still be joined.
const CLD_CAP = 1_500_000;
function colorLink({ moves: m }: Data): Turn[] | null {
  const d = D.decodeColorLink(m); if (!d) return null;
  const foe = (1 - d.me) as 0 | 1, status = (b: CldBoard) => solve(b, { cap: CLD_CAP });
  return d.frames.flatMap((f, at): Turn[] => {
    if (!at) return [];
    const before = d.frames[at - 1].board, turn = { from: at - 1, at };
    const safe = (ms: number) => { const stones = aiPlaceClassic(before, at === 1, 7, Date.now() + ms * 3, 'hell'); return stones.length && status(cldPlace(before, stones)).status === 'ok' ? stones : null; };
    if (f.call === foe) return [{ ...turn, won: d.winner === d.me, judge: () => {
      const r = d.winner === foe ? status(before) : null;
      return r?.status === 'ok' && r.paths ? { best: 1, mine: 0, better: { g: 'color_link_duel', paths: r.paths }, topic: () => 'narrow' } : null;
    } }];
    if (f.call === d.me) return [{ ...turn, won: d.winner === d.me, judge: (ms) => {
      const stones = d.winner === foe && status(before).status === 'ok' ? safe(ms) : null;
      return stones && { best: 0.5, mine: 0, better: { g: 'color_link_duel', stones }, topic: () => 'feel' };
    } }];
    if (f.by !== d.me || at === 1) return [];
    return [{ ...turn, judge: (ms) => {
      if (status(before).status === 'none') return { best: 1, mine: 0, better: { g: 'color_link_duel', call: true }, topic: () => 'first' };
      if (status(f.board).status !== 'none') return null;
      const stones = safe(ms);
      return stones && { best: 0.5, mine: 0, better: { g: 'color_link_duel', stones }, topic: () => 'retrace' };
    } }];
  });
}

// ── 벽바둑, 벽바둑 2 ── 1:1 with the 매우 어려움 search; three players by reading both rivals' next moves.
function wallgo(variant: Variant) {
  return ({ moves: m, legacy }: Data): Turn[] | null => {
    const d = D.decodeWallGo(m ?? legacy, variant); if (!d) return null;
    const mode: GameMode = modesOf(variant)[d.mode], { me, frames } = d;
    type S = { pieces: Piece[]; walls: string[] };
    const turns: Turn[] = [];
    const duel = (s: S, ms: number): number => {
      const land = getTerritory(s.pieces, new Set(s.walls), mode.totalPieces);
      if (land.separated) { const w = modeWinners(land, mode); return !w.includes(me) ? 0 : w.length > 1 ? 0.5 : 1; }
      const foe = nextPlayerOf(mode, me);
      for (const toMove of [foe, me]) { // a side that cannot move is passed over
        const r = hellSearch({ variant, pieces: s.pieces, walls: s.walls, toMove, placeQueue: [], firstMover: 0, timeMs: ms, seed: 7 });
        if (!r) continue;
        const v = toMove === me ? r.score : -r.score;
        return Math.abs(v) >= 50_000 ? (v > 0 ? SURE : 1 - SURE) : chance(v, 7); // read with most replies left out: likely, not certain
      }
      return 0.5;
    };
    const trio = (s: S): number => {
      let pieces = s.pieces, walls = new Set(s.walls);
      for (let p = nextPlayerOf(mode, me); p !== me; p = nextPlayerOf(mode, p)) { const a = chooseBotAction(pieces, walls, p, false, 'hard', mode); if (a) { pieces = a.pieces; walls = a.walls; } }
      return chance(evaluatePosition(pieces, walls, me, mode), 22);
    };
    let broke = false;
    for (let from = 0; from < frames.length - 1;) {
      const by = frames[from + 1].by; let at = from + 1;
      while (at < frames.length - 1 && !['wall', 'both', 'place'].includes(frames[at].kind ?? '') && frames[at + 1].by === by) at += 1;
      const start = frames[from], end = frames[at], range = frames.slice(from + 1, at + 1);
      if (by === me && end.kind !== 'place' && (end.kind === 'wall' || end.kind === 'both') && start.pieces.length === mode.totalPieces) {
        const canBreak = mode.wallBreak && !broke, land = getTerritory(end.pieces, new Set(end.walls), mode.totalPieces);
        const f = from, e = at;
        turns.push({ from: f, at: e, won: land.separated && modeWinners(land, mode).join() === String(me),
          judge: (ms) => {
            const two = d.mode === 'two';
            const r = two ? hellSearch({ variant, pieces: start.pieces, walls: start.walls, toMove: me, placeQueue: [], firstMover: 0, timeMs: ms, seed: 7 }) : null;
            const a = two ? (r?.type === 'move' ? { move: r.move, wall: r.wall } : null) : chooseBotAction(start.pieces, new Set(start.walls), me, canBreak, 'hard', mode);
            if (!a) return null;
            const pieces = start.pieces.map((p) => (p.id === a.move.pieceId ? { ...p, ...a.move.to } : p));
            const walls = [...start.walls.filter((w) => w !== a.move.brokenWall), a.wall];
            const key = (s: S) => s.pieces.map((p) => `${p.row}${p.col}${p.player}`).join() + [...s.walls].sort().join();
            const v = compare<S, string>(start, { a: key(end), state: end }, { a: key({ pieces, walls }), state: { pieces, walls } }, (s) => (two ? duel(s, ms) : trio(s)));
            if (!v) return null;
            const own = (s: S) => getTerritory(s.pieces, new Set(s.walls), mode.totalPieces);
            const cut = Object.values(own(end).cellOwners).filter((o) => o === null).length > Object.values(own(start).cellOwners).filter((o) => o === null).length;
            return { ...v, better: { g: 'wallgo', move: a.move, wall: a.wall }, topic: (k) => (cut ? 'cut' : k === 'swing' ? 'watch' : 'door') };
          } });
      }
      if (by === me && range.some((x) => x.kind === 'break')) broke = true;
      from = at;
    }
    return turns;
  };
}

const GAMES: Partial<Record<GameId, (d: Data) => Turn[] | null>> = {
  janggi, russian_janggi: russianJanggi, blind_gomoku: blindGomoku, flip_omok: flipOmok, three_story_omok: threeStory, laser_janggi: laser,
  nine_mens_morris: morris, point_omok: pointOmok, monorail, color_link_duel: colorLink, wallgo: wallgo(1), wallgo2: wallgo(2),
};

/** My moves in one kept game, ready to be judged; null when the game cannot be read. */
export const turnsOf = (d: Data): Turn[] | null => D.safely(() => GAMES[d.game]?.(d) ?? null);
