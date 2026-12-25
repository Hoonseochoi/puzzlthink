// 「사라진 퍼즐 작가의 서재」 — the data shapes of one mystery episode.
//
// An episode is split in two typed files that share these shapes:
//   - src/lib/missingStudy/episode1.ts            the public part the browser ships: characters, the study and its
//                                                 hotspots, the locks' prompts and puzzle boards, the study's clues,
//                                                 the report's options. No answers.
//   - episode1.secret.ts (private, outside git)   what only the server holds: every lock's answer, what a lock reveals
//                                                 (the phone's apps, the hidden album, the secure folder…), the three
//                                                 hint tiers, the report's key and the endings. It lives in the
//                                                 maker's private folder (scripts/missing-study/secret.ts);
//                                                 build-sql.ts turns it into a seed SQL file there, never into git.
// A later episode is two new files of the same shapes (episode2.ts · episode2.secret.ts for 「퍼즐 저택 살인사건」):
// the shared pieces of components/missingStudy read the episode from <EpisodeProvider> (./episodeContext), and faces
// are drawn by the episode that owns the character id (components/missingStudy/Cast).

/** EP.1 「사라진 퍼즐 작가의 서재」 (drawn in code, components/missingStudy/Characters). */
export type Ep1CharId = 'doha' | 'yunhee' | 'jaemin' | 'mikyung' | 'haneul' | 'no';
/** EP.2 「퍼즐 저택 살인사건」 (illustrated sheets, components/puzzleMansion). */
export type Ep2CharId = 'choi' | 'kim' | 'park' | 'son' | 'ahn' | 'lee';
/** EP.3: the people of the case and the partner detective (components/sleepless). The earlier draft's ids stay so its
 *  seed and its saved runs still read. */
export type Ep3CharId = 'dogyeom' | 'yoonjae' | 'sea' | 'siu' | 'seoyul' | 'rahee' | 'seoyun'
  | 'serin' | 'jaeyoon' | 'hyunji' | 'minhyuk' | 'gibeom' | 'narae' | 'moa';
/** Character ids are unique across episodes, so a card or a statement names its person without its episode. */
export type CharId = Ep1CharId | Ep2CharId | Ep3CharId;
/** EP.1's seven expressions; EP.2's sheets add stern (최회장), cold (김변호사) and worried (안가정부). */
export type Ep1Expr = 'neutral' | 'smile' | 'nervous' | 'shock' | 'sad' | 'angry' | 'think';
export type Expr = Ep1Expr | 'stern' | 'cold' | 'worried';

export type Character = {
  id: CharId;
  name: string;
  role: string;
  age?: number;
  /** One line on the suspect board. */
  blurb: string;
  color: string;
  suspect: boolean;
  /** The syllable on a plain medallion when two names start alike (최회장 · 최도련님). */
  initial?: string;
};

/** Hand-drawn photo scenes (components/missingStudy/PhotoArt.tsx). */
export type ArtId =
  | 'wedding' | 'seaside-house' | 'seaside-couple' | 'seaside-memorial'
  | 'launch-2019' | 'signing-2022' | 'contest-2024'
  | 'lounge' | 'convenience' | 'live' | 'manuscript' | 'cat' | 'desk-note' | 'bank-scan' | 'chat-capture' | 'puzzle-cover'
  | 'ledger' | 'practice';

export type ClueKind =
  | 'letter' | 'photo' | 'receipt' | 'sms' | 'chat' | 'health' | 'parking' | 'map' | 'memo' | 'log' | 'object' | 'feed' | 'taxi' | 'calendar'
  | 'web' | 'voice' | 'news' | 'postcard' | 'tide' | 'deduction';

/** One moment on the 타임라인 tab. A card can hold several (a log page with three entries). */
export type TimelineEvent = {
  /** KST, 'YYYY-MM-DD HH:mm', or 'YYYY-MM-DD' when only the day is known. */
  at: string;
  /** One short Korean line, as the player would note it ("재민, 택시로 서재를 떠남"). */
  text: string;
  /** Who the moment is about (the tab filters by person). */
  who?: CharId[];
};

/** One evidence card in the 사건 노트. The card face is drawn by kind (components/missingStudy/ClueCard.tsx). */
export type Clue = {
  id: string;
  /** The card's fixed number (shown as its evidence No.). Two cards whose numbers add up to a sealed ??? card open it.
   *  A deduction card's number is the sealed number it came from. */
  num?: number;
  kind: ClueKind;
  title: string;
  /** One line under the title in the notebook list. */
  summary: string;
  /** Who it is about: the suspect board offers these first when pinning. */
  about: CharId[];
  /** A hidden bonus clue: finding it earns a 돋보기 token. */
  bonus?: boolean;
  /** When / where it is from ("11/14 06:00", "서재 책상"). */
  meta?: string;
  /** Kind-specific face. */
  lines?: string[];
  rows?: [string, string][];
  art?: ArtId;
  /** EP.2: a close-up picture of the thing (public/puzzle-mansion/ev/<pic>.webp), shown at the top of the card. Only
   *  pictures that give nothing away are public files. */
  pic?: string;
  /** Hands drawn over the picture (a clock face painted without them): the face's centre and radius in the picture's
   *  100 × 75 frame (4:3), and the time they show ("9:30"). */
  picHands?: { x: number; y: number; r: number; at: string };
  /** EP.2: this card has a picture the server keeps (ms_art), sent to a run that holds the card. */
  heldPic?: boolean;
  /** EP.3: where the card sits: a device's app ('<device>/<app>') or a place ('@<place>'). */
  at?: string;
  /** EP.2: the room close-up this card's picture replaces once held (an opaque code, RoomObject.art.held). */
  artAt?: string;
  /** Text the server writes onto the photo (a car's plate…), keyed by the label (components/missingStudy/Art.tsx). */
  artText?: Record<string, string>;
  /** Health: steps per hour 0–23 (or a few days), the bar to highlight. */
  bars?: number[];
  barLabels?: string[];
  mark?: number;
  /** Chat: a few bubbles. */
  chat?: ChatMsg[];
  stamp?: string;
  /** A line shown full screen the first time this card is collected (a turning point). */
  moment?: string;
  /** For a deduction card: the two cards it was made from. */
  from?: [string, string];
  /** Moments this card puts on the 타임라인 tab. */
  timeline?: TimelineEvent[];
  // ── EP.2's evidence box (bible 18-5) ──
  /** Filed under this person on its own (their phone, their statement, their things). Left out = 미분류: the player
   *  files it (a card whose owner would give the case away, like a cufflink, is never filed on its own). */
  file?: CharId;
  /** Holding this card opens an act: the act's number and title (titles are sent with the card, never public). */
  act?: Act;
  /** A side story (✦): it goes to the 관계도 tab, not the evidence box. */
  side?: boolean;
  /** A second look at the same object: shown stacked on that card ("재조사 +1"). */
  stack?: string;
  /** What the button on a card with others stacked on it says (default 재조사, as in "재조사 +1"). */
  stackLabel?: string;
  /** A key: it opens a room (Room.key). */
  key?: boolean;
};

// ── Phone content (sent by the server when the phone opens) ──────────────────────────────────────────────────────

export type ChatMsg = {
  from: CharId | 'me' | 'sys';
  t: string;
  text?: string;
  /** "삭제된 메시지입니다." */
  deleted?: boolean;
  /** The little "1" next to a message nobody has read yet. */
  unread?: boolean;
  art?: ArtId;
  clue?: string;
};
export type ChatRoom = {
  id: string;
  title: string;
  /** Faces on the chat list (the group shows two). */
  faces: CharId[];
  group?: boolean;
  last: string;
  lastT: string;
  badge?: number;
  msgs: ChatMsg[];
};
export type FeedPost = {
  id: string;
  who: CharId;
  t: string;
  art: ArtId;
  /** Text the server writes onto the photo, as on a Clue. */
  artText?: Record<string, string>;
  caption: string;
  likes: number;
  /** 'live' = a replay of a live stream (with a play bar from..to). */
  kind?: 'post' | 'live';
  live?: { from: string; to: string; viewers: number };
  place?: string;
  clue?: string;
};
export type FeedStory = { id: string; who: CharId; t: string; art: ArtId; text: string; clue?: string };
export type SmsMsg = { t: string; text: string; clue?: string };
export type SmsThread = { id: string; from: string; preview: string; t: string; msgs: SmsMsg[] };
export type Photo = { id: string; art: ArtId; caption: string; t: string; clue?: string };
export type Memo = {
  id: string;
  title: string;
  t: string;
  body: string[];
  /** A memo that holds a puzzle (the hidden album's 8×8 nonogram). */
  puzzle?: 'nonogram';
  pinned?: boolean;
  clue?: string;
};
export type HealthData = {
  /** Steps on the last days (labels + values), the day the band stops. */
  days: { d: string; steps: number }[];
  /** 11/14 by hour, 0–23. */
  hours: number[];
  notes: { t: string; text: string; clue?: string }[];
};
export type TaxiTrip = { t: string; rider: string; from: string; to: string; fare: string; clue?: string };
/** 소리함: a voice memo, shown as a transcript (marks like [발소리] are sounds, not words). */
export type VoiceMemo = { id: string; t: string; title: string; len: string; lines: { t: string; text: string }[]; clue?: string };
/** 물때표: the tide table of one shore. `hi` marks a row worth a second look. */
export type TideData = { place: string; rows: { d: string; t: string; cm: number; note?: string; hi?: boolean }[]; notes: string[]; clue?: string };

export type PhoneData = {
  owner: string;
  chats: ChatRoom[];
  feed: { me: { name: string; bio: string }; stories: FeedStory[]; posts: FeedPost[] };
  sms: SmsThread[];
  photos: Photo[];
  memos: Memo[];
  health: HealthData;
  taxi: TaxiTrip[];
  voice?: VoiceMemo[];
  tide?: TideData;
};
export type ParkingData = { car: string; events: { t: string; kind: 'out' | 'in' | 'now'; lot: string; note?: string }[]; clue?: string };
export type MapData = { points: { t: string; place: string; note: string; x: number; y: number; last?: boolean }[]; clue?: string };
export type VaultItem = { id: string; title: string; t: string; art: ArtId; text?: string[]; clue?: string };
/** 바다문: a door lock's entry log. `who` is the slot number (1, 2, …) or a word ('밖에서'). */
export type DoorLog = { house: string; slots: string[]; events: { t: string; kind: 'open' | 'lock' | 'now'; who: string }[]; clue?: string };
/** 스크랩: a saved article (or page) in the scrap folder. */
export type Scrap = { id: string; title: string; src: string; t: string; body: string[]; clue?: string };

/** A thing in a code-drawn picture (spot the difference): where it is (0–100) and how it looks. */
export type SceneThing = { id: string; kind: 'person' | 'cufflink' | 'clock' | 'key' | 'vase' | 'candle' | 'plate' | 'frame' | 'glass' | 'lamp'; x: number; y: number; v?: string; label?: string };

/** A place to tap on a spot-the-difference picture: its centre (x, y in % of the picture's width and height) and its
 *  radius (r, in % of the width). */
export type SpotZone = { id: string; x: number; y: number; r: number };

/** What a solved lock hands the browser (kept in the run, sent again on resume). */
export type Reveal = {
  /** New cards this lock makes available (found as soon as they are shown). */
  clues?: Clue[];
  /** Cards collected the moment the lock opens. */
  grant?: string[];
  phone?: PhoneData;
  album?: Photo[];
  vault?: VaultItem[];
  parking?: ParkingData;
  map?: MapData;
  door?: DoorLog;
  scraps?: Scrap[];
  /** A line shown with the unlock animation. */
  toast?: string;
  /** EP.1: once solved, one line on how the puzzle read as its code (the hidden album's picture). Sent with the reveal
   *  only, so it is never public. */
  explain?: string;
  /** EP.2: opening this lock starts an act (its number and title, sent only now). */
  act?: Act;
  /** EP.2's 시간 보정 rows (minutes from midnight; past 24:00 for after midnight): the machine's records and what a
   *  witness said, by the clock she saw. Sent with the record that anchors them (the garage panel). */
  timefix?: { machine: { text: string; at: number }[]; said: { who: string; text: string; at: number; anchor?: boolean }[] };
  /** EP.2: a phone's 30-day trash: each deleted item is a 'look' lock that brings it back (long press). */
  trash?: { lock: string; label: string; t: string }[];
  /** EP.2: what a cipher screen shows (the coded lines and the table or the key's hint). */
  cipher?: { notes: { id: string; date: string; coded: string; stage: 0 | 1 | 2 }[]; key?: string };
  /** EP.2: a recording to count bells in: its start ("23:00:12"), length in seconds, and the sounds on it (seconds from
   *  the start; a bell is a big peak). */
  recording?: { start: string; length: number; sounds: { at: number; kind: 'bell' | 'door' | 'metal' | 'voice'; text?: string }[] };
  /** EP.2: two pictures of one place to compare (an old photo and now): the things in each, drawn in code. With
   *  `aImg`/`bImg` and `zones` the lock shows those two pictures instead and a tap rings the zone it lands in. */
  spotdiff?: { a: SceneThing[]; b: SceneThing[]; aTitle: string; bTitle: string; aImg?: string; bImg?: string; zones?: SpotZone[] };
  /** EP.2: the 명제 바둑 map: the board's cell names, the people (stones) and the cards (props and what they say). */
  propgo?: { cells: string[]; stones: CharId[]; props: import('@/lib/propositionGo').Prop[]; texts: string[] };
  /** EP.2: the magic-square box's start (3×3, row by row). */
  magic?: number[];
  /** EP.2: the pressed-in lines a pencil rubbing brings up (struck = the chairman crossed it out). */
  rubbing?: { text: string; struck?: boolean }[];
  /** EP.3: what this lock hands the draft's screens (all of it from the private seed). */
  ep3?: Ep3Reveal;
};

/** EP.3: one time line on the 시간선 보드. `marks` are the cards already on it, in time order; a card the player holds
 *  goes into a gap between two marks (gap i = after marks[i-1], before marks[i]; 0 = before the first) or into the
 *  「설명 안 되는 것」 box ('x'). `clash` = a gap where a card lands on top of a machine record (shown red, with a line). */
export type Board3 = {
  title: string;
  /** The paper it fills in ("실종 신고서 · 마지막 행적"), shown over the board. */
  form: string;
  lane: string;
  /** Whose face heads the lane (the victim when left out). */
  laneWho?: CharId;
  marks: { t: string; text: string; src: string }[];
  cards: { id: string; text: string; src: string; who?: CharId }[];
  clash?: { card: string; gap: number; with: number; who: CharId; line: string }[];
  /** The line said once the board is right. */
  done?: string;
  /** The first-time walk-through: this card starts picked, this gap glows, the partner says how; after: once it lands. */
  coach?: { card: string; gap: number; who: CharId; text: string; after?: string };
  /** The hand's order (card ids), easiest first; the code always follows `cards`. */
  order?: string[];
};
/** EP.3: a sheet of items to give one person each (a calendar's blocks…). */
export type Match3 = { title: string; lead: string; items: { id: string; label: string; sub?: string }[]; people: CharId[] };
/** EP.3: a pick among a few options (a gap in a photo…). */
export type Choice3 = { title: string; lead: string; options: { id: string; label: string }[];
  /** Held cards whose server-kept pictures (ms_art) sit above the options, to compare. */
  pics?: { card: string; label: string }[];
  /** What is said when a wrong option is sent (the default line when none matches). */
  reacts?: { option: string; who: CharId; text: string }[] };
/** EP.3: a locked phone drawn as its own lock screen, for a digits lock. Everything on it comes with an earlier reveal. */
export type Phone3 = {
  /** A held card whose server-kept picture (ms_art) is the wallpaper. */
  wall?: string;
  date: string;
  time: string;
  /** Words printed on the wallpaper (the picture has none): where, in % of the screen from the top. */
  marks?: { text: string; top: number }[];
  widget?: { title: string; value: string };
  notif?: { app: string; text: string };
  /** What the 「긴급」 button opens while the phone stays locked (a phone with no medical page has none). */
  emergency?: { title: string; lines: string[] };
  /** The partner's one line the first time the screen opens (a direction, never the answer). */
  tip?: { who: CharId; text: string; expr?: Expr };
  /** Said on a wrong code. */
  wrong?: string;
  /** Someone's word on a particular wrong code: that code, or any code with these digits (sorted) in another order. */
  reacts?: { code?: string; digits?: string; who: CharId; text: string }[];
  /** After this many other wrong codes, 「긴급」 blinks once. */
  flashAfter?: number;
};

/** EP.3: a sheet of questions, each answered with one option (or `pick` of them): a label to each mark, a place to
 *  each time… Reference panels sit above; `more` is one more panel behind a button (a file's 「정보」). The code is each question's option ids (sorted and joined by '+' when several), joined by '-'. */
export type Form3 = {
  title: string;
  lead: string;
  /** The paper it fills in, shown over the questions. */
  form?: string;
  /** `hot`: line numbers drawn strong (a band already coloured in). */
  info?: { title: string; lines: string[]; pic?: string; hot?: number[] }[];
  /** A button that opens one more panel; with `replaces`, the opened panel takes that info panel's place. */
  more?: { button: string; title: string; lines: string[]; replaces?: string };
  questions: { id: string; q: string; options: { id: string; label: string; who?: CharId }[]; pick?: number }[];
  /** Said on a wrong sheet. */
  wrong?: string;
  /** Someone's word on a wrong sheet that has this option for this question. */
  reacts?: { q: string; option: string; who: CharId; text: string; now?: boolean }[];
  /** An info panel that lights up while this option is picked (it points the way, it does not grade). */
  glows?: { q: string; option: string; panel: string }[];
};
/** EP.3: two rows of timed records, one of them slid as a whole against the other (a clock that runs fast or slow).
 *  Times are 'HH:MM' (with `day` 1 for after midnight) or 'MM-DD HH:MM'. The code is the slide in minutes: 'm9' for
 *  −9, 'p60' for +60, 'z0' for none. */
export type Slide3 = {
  title: string;
  lead: string;
  form?: string;
  min: number;
  max: number;
  step: number;
  /** `zoom`: what a tap on the row shows (the picture up close, or its words until the picture comes). */
  fixed: { label: string; rows: { t: string; day?: number; text: string; src: string; zoom?: string }[] };
  moving: { label: string; rows: { t: string; day?: number; text: string; src: string; zoom?: string }[] };
  /** Someone's word on a wrong slide (in minutes). */
  reacts?: { value: number; who: CharId; text: string }[];
};
/** EP.3 v3: a photo to look at up close. The picture is cut into a `cols`×`rows` grid; a tap sends the cell it lands
 *  in ("x-y", from 0), and the lock's answers are the cells over the thing to find, so the page never knows where it
 *  is. `src`: a card picture id (ms_art) or a public path; `aspect`: width / height. `ask`: the line over the photo.
 *  `misses`: what is said on a wrong tap, picked in turn. */
export type Zoom3 = { src: string; aspect: number; cols: number; rows: number; ask: string; caption?: string; misses?: string[] };
/** EP.3 v3: a long record (a server log, a key register) narrowed with filters. `total`: how many lines the whole
 *  record has (said while nothing narrows it); `rows`: the lines that can come up, each with its value per filter
 *  (a filter's option id); a row matches when every chosen option is its own. At most `show` matching rows are
 *  listed; more than that asks for another filter. Tapping a listed row sends its id. */
export type Filter3 = {
  title: string; total: number; show?: number;
  columns: string[];
  filters: { id: string; label: string; options: { id: string; label: string }[] }[];
  rows: { id: string; cells: string[]; values: Record<string, string> }[];
};
/** EP.3: a phone's 3×3 pattern screen (dots 1–9, row by row). `smudge`: marks left on the glass (dot, size 1–3);
 *  `glints`: small lights of the wallpaper drawn beside some dots. Nothing here is the path. */
export type Pattern3 = {
  owner: string;
  time: string;
  smudge?: { dot: number; size: number }[];
  glints?: number[];
  /** Said when every smudged dot was drawn, in another order. */
  close?: string;
};

/** EP.3: the lines said as a lock opens (the partner on the phone, the assistant's bubbles), the boards the next
 *  locks need, and the act's last screen. */
export type Ep3Reveal = {
  say?: { who: CharId | 'sys'; text: string; expr?: Expr }[];
  boards?: Record<string, Board3>;
  matches?: Record<string, Match3>;
  choices?: Record<string, Choice3>;
  /** Locked phones by digits lock id (drawn by components/sleepless/PhoneLock). */
  phones?: Record<string, Phone3>;
  forms?: Record<string, Form3>;
  slides?: Record<string, Slide3>;
  patterns?: Record<string, Pattern3>;
  /** People who never come on stage but sit on the relation map: a small circle
   *  with a letter, no face. */
  outside?: { id: string; name: string }[];
  zooms?: Record<string, Zoom3>;
  /** What a pair proves for the warrant: the field, its answer and the card that carries it (EP.3 v4: the warrant
   *  asks only who; cause and time are filled by the pairs that proved them). */
  fixes?: Record<string, { option: string; card: string; text: string }>;
  /** How a non-phone number lock is drawn (a safe, a deck keypad, a code screen, an album or a note lock). */
  keypads?: Record<string, 'safe' | 'deck' | 'sms' | 'album' | 'memo'>;
  filters?: Record<string, Filter3>;
  /** EP.3 v8: two sheets to lay over each other, by lock id (drawn by components/sleepless/GridOverlay3). */
  grids?: Record<string, Grid3>;
  /** EP.3 v8: the logic boards of the cabinet's plates and of any other hand puzzle, by lock id (PlateLock3). */
  plates?: Record<string, Plate3Board>;
  /** EP.3 v8: what the always-on suspect board shows now. A later reveal adds to or replaces what it names, so the
   *  board fills as evidence comes in and nothing on it is ever rubbed out. */
  suspects?: Suspects3;
  /** What the steps are called (the public lock list keeps plain names), where each one is done (a device, a device's
   *  app 'dev/app', a place '@place'), the line at the top of the desk while it is next (`todo`), and the line while it
   *  waits on a statement (`wait`). */
  steps?: Record<string, Step3Info>;
  /** Devices on the desk (a later entry with the same id replaces the earlier one). */
  devices?: Device3[];
  /** Places on the desk (same rule). */
  places?: Place3[];
  /** The act's closing line, full screen. */
  curtain?: string;
  /** What the act this reveal opens is after: on the act's opening card, over the notebook's questions and the desk's. */
  goal?: string;
  /** A short cut shown before the lines (a scene changes). */
  cut?: Cut3;
  /** A notification that drops in once the lines are read. */
  notify?: Notify3;
  /** The notebook's questions this reveal raises (the 「궁금한 점」 list: finding what answers them is the progress). */
  asks?: Ask3[];
  /** Answers written into the notebook by this lock (a question a paper or a sheet answered: sent only once solved). */
  answers?: Record<string, string>;
  /** The report's questions as far as the case has got (a later reveal's list replaces an earlier one: options that
   *  would give a turn away come only once it is past). */
  report?: ReportField2[];
  /** 모아's links between cards: shown in the 모아 tab once every card in `cards` is held, and used by the theory boards
   *  to mark a slot (a later reveal's link with the same id replaces the earlier one). */
  links?: Link3[];
  /** The people's ties, for the relation map: a later reveal's tie with the same id replaces the earlier one, so a tie
   *  can go from unknown to suspected to known as the case goes on. */
  ties?: Tie3[];
  /** What 모아 sums up when an act ends (a checkpoint, never a quiz): shown with a button to open the theory boards. */
  /** The act's 「지금까지 정리」: lines, and a row a person (what they keep back, what has no evidence yet). */
  checkpoint?: { title?: string; lines: string[]; rows?: { who: CharId; hides: string; gap: string; held?: boolean }[] };
};

/** EP.3: a link 모아 makes between held cards. `held`: 모아 does not send it yet (the 「검수 반영」 mark stands where it
 *  would be). `fits` / `clashes`: a board slot (report field id → option id) this link backs up or goes against. */
/** A link 모아 ties once every card is held. `after`: only once that lock is open (a pair that is a lock's code is
 *  never tied before). `held`: 07 keeps it back (a grey 「검수 반영」 row) until the lock `until` opens; a held link
 *  that comes while the lock `free[0]` is open and `free[1]` is not (07 in the interview room) comes whole. */
export type Link3 = {
  id: string; cards: string[]; text: string; held?: boolean; after?: string; until?: string; free?: [string, string];
  fits?: { field: string; option: string }[]; clashes?: { field: string; option: string }[];
};
/** EP.3: a tie between two people. `surface` is what everyone sees; `hidden` the tie under it, drawn as 「?」 while
 *  `state` is 'unknown', as a guess while 'suspect' (with 모아's `note`), and named once 'known'. */
/** A tie on the relation map. `a`/`b`: a person of the cast or someone off stage (Ep3Reveal.outside). `cleared`: a
 *  suspicion the evidence took back (drawn faint, with its note). */
export type Tie3 = { id: string; a: string; b: string; surface?: string; hidden?: string; state: 'surface' | 'unknown' | 'suspect' | 'known' | 'cleared'; note?: string };

/** EP.3: a spot to tap in a scene's picture (x, y, w, h in % of the picture). Unfound spots are not drawn: the player
 *  looks. Tapped, it files its card in the notebook, takes out its device, opens its lock or goes into its room. */
export type Spot3 = {
  id: string; x: number; y: number; w: number; h: number;
  /** What it is, on its marker once found. */
  label: string;
  /** The card it files (it opens large, picture and words). Counts as evidence: 「찾은 증거 n/m」. */
  card?: string;
  /** One line said when it is tapped (the analyst's own aside); with no card, the spot is only that. */
  say?: string;
  /** Said instead while what it holds has not come yet (a device not handed over, a card not sent). */
  wait?: string;
  /** A lock met here (a keypad, a dial): tapping opens it while it is unsolved. */
  lock?: string;
  /** A device found here (an evidence bag): tapping takes it out and opens it. */
  device?: string;
  /** A room it goes into (a hatch, a door). */
  room?: string;
  /** Drawn only once this lock is solved, and only until `until` is. */
  after?: string; until?: string;
};
/** EP.3: a picture to look around in: public art `pic`, or a held card's server-kept picture `card`. `misses`: what the
 *  analyst mutters on a tap that hits nothing. */
export type Scene3 = { pic?: string; card?: string; spots: Spot3[]; misses?: string[] };
/** EP.3: one question in the notebook. Answered when every card in `cards` is found, when `line` (a statement's line) is
 *  broken, or when `lock` is solved; a question with a lock other than a code lock offers 「추리하기」 once its cards are
 *  found. `a`: the answer the notebook writes (a lock's answer comes with its reveal instead, Ep3Reveal.answers). */
export type Ask3 = { id: string; q: string; cards?: string[]; lock?: string; line?: string; a?: string; extra?: boolean;
  /** Whose statement `line` is in (a line not said yet is not sent, so the desk could not tell). */
  who?: CharId };

/** EP.3: one step as the desk shows it. */
export type Step3Info = { title: string; prompt: string; at?: string; todo?: string; wait?: string; waitAt?: string;
  /** Whose statement each line the step waits on is in (a line not said yet is not sent, so the desk could not tell). */
  needs?: Record<string, CharId> };
/** EP.3: the icons a device's app or a place can wear (the names come with the reveal). */
export type Icon3 = 'chat' | 'photo' | 'note' | 'calendar' | 'phone' | 'search' | 'mic' | 'heart' | 'moon' | 'watch' | 'boat' | 'star'
  | 'shield' | 'wifi' | 'spark' | 'trash' | 'terminal' | 'mail' | 'doc' | 'list' | 'room' | 'lab' | 'book' | 'video';
/** EP.3: a seized device on the desk: whose, what it is, its lock (a lock id; locked until solved) and its apps. */
export type Device3 = {
  id: string;
  owner: CharId;
  /** Shown in place of the owner's name (a company's files). */
  name?: string;
  label: string;
  kind: 'phone' | 'laptop' | 'files';
  lock?: string;
  /** One line on the envelope ("비밀번호까지 적어 냄"). */
  note?: string;
  apps: { id: string; name: string; icon: Icon3; color?: string; lock?: string }[];
  /** The home screen's wallpaper: a held card whose server-kept picture (ms_art) it is, or a public picture's
   *  path under /sleepless (with a '/', e.g. 'wall/…'). */
  wall?: string;
};
/** EP.3: a place on the desk (the yacht, the interview room…). A place with a `map` opens on its plan: rooms to tap,
 *  each holding the cards and steps whose spot is '@<place>/<room>'. */
export type Place3 = { id: string; label: string; icon: Icon3; note?: string; bg?: string; map?: Map3;
  /** EP.3 v8: the room track that plays here (components/sleepless/contestAudio's MusicId). With none, the act's own
   *  track plays. Left to the seed so the sound is set beside the room, not in the code. */
  music?: string;
  /** A place that is itself one picture to look around in (the desk, the exam room). */
  scene?: Scene3 };
/** EP.3: a place's plan: a picture (public art, no words on it) and its rooms as boxes in % of the picture. */
export type Map3 = { pic: string; rooms: Room3[]; caption?: string };
/** A room on a plan: where (x, y, w, h in % of the picture), its picture at the top once entered (public art `pic`, or
 *  a held card's server-kept picture `card`), and the act it opens in (dark until then). */
export type Room3 = { id: string; label: string; /** On the plan when the box is small. */ short?: string; x: number; y: number; w: number; h: number; act?: number; pic?: string; card?: string; note?: string;
  /** The room as a picture to look around in. */
  scene?: Scene3;
  /** Closed on the plan until this lock is solved (a hatch found later in the act). */
  after?: string };
/** EP.3: a short cut between scenes: one picture (public art or a held card's), where and when, a line or two. */
export type Cut3 = { pic?: string; card?: string; place?: string; clock?: string; lines: { who: CharId | 'sys'; text: string; expr?: Expr }[] };
/** EP.3 v8: a plate of the cabinet, as one of the site's logic boards. Only the puzzle is here — never its answer:
 *  the browser checks the board's own rules and the server compares the filled board (see PlateLock3). `pic` is a
 *  picture shown over the board (public/puzzle-contest/ev/<pic>.webp); the board draws without it until its file is
 *  there. 'lightup' cells hold WHITE (-1), WALL (-2) or a wall's number 0…4, as src/lib/lightup has them. */
export type Plate3Board =
  | { type: 'sudoku4'; givens: number[]; pic?: string }
  | { type: 'lightup'; size: number; cells: number[]; pic?: string }
  | { type: 'kenken'; size: number; cages: { cells: number[]; op: '+' | '-' | '×' | '÷' | '='; target: number }[]; pic?: string }
  | { type: 'hitori'; size: number; grid: number[]; pic?: string };

/** EP.3 v8: two sheets of the same size laid over each other (a checked answer sheet and its key). The player marks
 *  the cells that differ; what the marks draw is the point, so nothing here says what shape it is. `n` is the side,
 *  and each sheet is n*n cells read left to right, top to bottom (null = an empty cell). */
export type Grid3 = { n: number; sheet: (number | null)[]; key: (number | null)[]; label?: string; keyLabel?: string; note?: string };

/** EP.3 v8: the suspect board that stays on screen. Sent in pieces as evidence comes in: a reveal adds columns, sets
 *  marks, or lights a badge, and what it does not name is left as it was. A column with `after` is drawn but dark
 *  until that column is opened by a later reveal naming it in `cols`. */
export type Suspects3 = {
  /** Columns to add (or replace, by id), in order. */
  cols?: { id: string; label: string; short?: string }[];
  /** Marks to set: person id → column id → mark. */
  marks?: Record<string, Record<string, 'o' | 'x'>>;
  /** The small badges beside a face, to add (or replace, by id). */
  badges?: { id: string; label: string }[];
  /** Badges to light: person id → badge ids. */
  lit?: Record<string, string[]>;
};

/** EP.3: a phone notification that drops in (with a sound and a buzz); tapping it goes to `at` (a spot). */
export type Notify3 = { from: string; text: string; at?: string };

// ── Locks ────────────────────────────────────────────────────────────────────────────────────────────────────────

export type Ep1LockId = 'door' | 'lockbox' | 'phone' | 'map' | 'parking' | 'album' | 'vault' | 'laptop' | 'warning' | 'proof99' | 'forgery'
  | 'floor' | 'scrap' | 'seadoor';
/** EP.2's locks and puzzle devices (the ids say where, never what opens them). 'door' is the front door: the first lock
 *  of every episode is 'door', so the server's "inside" rule (public cards held once 'door' is open) is the same. */
export type Ep2LockId = 'door' | 'phonebox' | 'son-phone' | 'timefix' | 'skibag' | 'send-photo' | 'kitchen-tablet' | 'park-vanity' | 'park-laptop' | 'park-musicbox' | `look-${string}`
  | 'park-door' | 'mailbox1' | 'park-phone' | 'park-safe' | 'park-drawer' | 'mailbox2' | 'recover'
  | 'choi-phone' | 'spotdiff' | 'bells' | 'briefcase' | 'toolbox' | 'propgo' | 'blockstack' | 'kim-phone' | 'starbox' | 'son-proto';
/** EP.3's locks (components/sleepless): the ids say where, never what opens them. 'a1-' / 'a2-' / 'a3-' are the steps
 *  of each act, 'p-' the two-card slots. The older 's2-' / 's3-' and the named act-1 ids are the earlier draft's. */
export type Ep3LockId = 'door' | 'serin-phone' | 'board-1' | 'hidden-album' | 'clutch' | 'call-jaeyoon' | 'act1-end'
  | `s2-${string}` | 'act2-end' | `s3-${string}` | `p-${string}`
  | `a1-${string}` | `a2-${string}` | `a3-${string}`;
export type LockId = Ep1LockId | Ep2LockId | Ep3LockId;
/** 'decisive': hints for the 결정적 증거 deduction (no code: a hint-only row on the server, like 'report'). */
export type HintTarget = LockId | 'report' | 'decisive' | 'testimony';

export type LockSpec = {
  id: LockId;
  /** binairo / stars: solving the board is the code (the server stores the filled board, like 'slither'). */
  kind: 'digits' | 'word' | 'colors' | 'slither' | 'binairo' | 'stars'
    /** EP.2: a place to look (no code, the server opens it once its requires are met), the 3×3 pattern of a phone, the
     *  phone box's owners, the 시간 보정 slider. The server stores look as 'look', pattern as digits, the others as word. */
    | 'look' | 'pattern' | 'owners' | 'timefix'
    /** EP.3: two evidence cards put together (ms_pair). The server keeps it as a hint-only row ('report'). */
    | 'pair'
    /** EP.2: the chairman's 4×4 number safe (the gold diagonal is sent, as digits) and the cipher notes (a word). */
    | 'sudoku' | 'cipher'
    /** EP.2 act 3: the 결합 lock screen (the 합 found, as a word), the bell count (digits), spot the difference (word),
     *  the 명제 바둑 map (digits: each person's cell), the magic-square box (digits), the block stack (digits). */
    | 'gyulhap' | 'bells' | 'spotdiff' | 'propgo' | 'magic' | 'blocks'
    /** EP.2: the star box's one-word slot (a word; the server answers each wrong word with how close it is). */
    | 'hidden'
    /** EP.2: one of the site's logic boards (its board in puzzles2's LOGIC2, by lock id); the filled board is the code,
     *  stored like 'slither'. 'slots': things put back in their slots (a word, the slots in order). 'camera': photos
     *  taken of a picture's spots (puzzles2's CAMERA2, by lock id); the code is the spots' ids, sorted, as one word. */
    | 'logic' | 'slots' | 'camera'
    /** EP.3: the 시간선 보드 (cards put into the gaps of a time line; the code is each card's gap, in card order), a
     *  matching sheet (each item given a person; the people in item order) and a pick among options (its id). All
     *  three are words on the server, and their boards come with an earlier lock's reveal (Reveal.ep3). */
    | 'board' | 'match' | 'choice'
    /** EP.3: a sheet of questions (Form3) and a slid row of records (Slide3), both words on the server. */
    | 'form' | 'slide'
    /** EP.3 v3: a photo looked at up close (the code is the grid cell tapped, Zoom3) and a long record narrowed by
     *  filters until one row is left (the code is the row tapped, Filter3). Both words on the server. */
    | 'zoom' | 'filter'
    /** EP.3 v8: two more of the site's logic boards, drawn like 'logic' from a fixed board. 켄켄 sends its filled
     *  board as digits; 라이트업 sends which cells hold a light, as 0/1 per cell (stored like 'slither'). */
    | 'kenken' | 'lightup'
    /** EP.3 v8: two sheets laid over each other, the player marking the cells that differ (the code is the marks, 0/1
     *  per cell, stored like 'slither'). The board carries both sheets — the same two papers the player is holding. */
    | 'grid';
  title: string;
  /** The line on the lock itself. */
  prompt: string;
  /** digits: how many; colors: how many slots. */
  length?: number;
  /** word: input placeholder. */
  placeholder?: string;
  /** What must be open first (the server checks the same). EP.1: lock ids. Later episodes: any id the server's ms_met
   *  knows (a lock solved, a card held, a line broken, a move caught). */
  requires: string[];
  /** Puzzle locks give a 돋보기 like any lock; shown on the lock as "퍼즐 잠금". */
  puzzle?: boolean;
  /** Not needed to finish: a side puzzle whose evidence helps (or is just for fun). */
  optional?: boolean;
  /** The first hint tiers that cost nothing (the server's ms_locks.free_tiers). */
  freeHints?: number;
  /** Cards found with the lock (its case, its lid, the request): once held, shown under the lock so its clue is in sight. */
  near?: string[];
  /** What a wrong code costs, in ms (the server's ms_locks.wrong_ms; left out = 30 s). EP.2's number locks cost nothing. */
  wrongMs?: number;
  /** Wrong codes that cost nothing before wrongMs starts (the server's ms_locks.free_wrongs; the star box: 5). */
  freeWrongs?: number;
  /** EP.2: the lock whose reveal carries this screen's board (the recording, the two pictures, the map, the box's start). */
  from?: string;
  /** A date lock: the shape the code takes ("연도 4자리 / 월일 4자리 / 6자리"), shown over the keypad. */
  shape?: 'year' | 'mmdd' | 'yymmdd';
};

// ── The study ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ZoomId = 'desk' | 'drawer' | 'photo' | 'calendar' | 'log' | 'shelf' | 'coat' | 'bin' | 'window' | 'postcards' | 'rug';
export type Hotspot = {
  id: ZoomId;
  label: string;
  /** Box in the study scene's 0–100 coordinates (left, top, width, height). */
  box: [number, number, number, number];
  /** Shown once a lock is open (e.g. the shelf's secret box). */
  after?: LockId;
};

export type ReportOption = { id: string; label: string; sub?: string; who?: CharId };
export type Nature = 'lost' | 'suicide' | 'murdered' | 'plan';
export type ReportSpec = {
  nature: (ReportOption & { id: Nature })[];
  culprit: ReportOption[];
  motive: ReportOption[];
  place: ReportOption[];
  drawer: ReportOption[];
};

export type Ep1EndingId = 'true' | 'normal' | 'bad' | 'suicide' | 'lost';
/** EP.2 has seven endings; their ids say nothing of the story (the CHECK on ms_runs.ending lists them). */
export type EndingId = Ep1EndingId | 'normal2' | 'bad2' | 'bad3' | 'bad4';
export type EndingScene = {
  /** EP.1's drawn scenes, `m-<picture>` for EP.2's (public/puzzle-mansion/bg/<picture>.webp), `s-<picture>` for the
   *  earlier EP.3 draft (public/sleepless/<picture>.webp), `pc-<picture>` for EP.3 v8
   *  (public/puzzle-contest/<picture>.webp). */
  bg: 'seaside' | 'study' | 'night' | 'police' | 'dawn' | `m-${string}` | `s-${string}` | `pc-${string}`;
  cast?: { id: CharId; expr: Expr }[];
  lines: { who?: CharId; text: string }[];
};
export type Ending = { id: EndingId; title: string; sub: string; scenes: EndingScene[]; bonus?: EndingScene;
  /** EP.2: where the bonus scene goes among the scenes (before 「그 후」), and the scene that takes its place when the
   *  bonus was not earned. Left out: the bonus plays last (EP.1). */
  bonusAt?: number; nobonus?: EndingScene;
  /** EP.2: the 사건 해설 after the ending, page by page (the same for every ending but the last page's last line). */
  explain?: { bg: EndingScene['bg']; title: string; lines: string[] }[];
  /** EP.2: for an ending short of TRUE, a line on what the report missed (a direction, never a name or the answer).
   *  The explain pages come only with TRUE, or once the member has reached TRUE. */
  missed?: string };

/** EP.2's 관계도: a line between two people (or a person and someone outside the case) as far as this run has got.
 *  Case lines (solid) are renamed as the case goes on; side lines (dotted) are the side stories, 7 of 9 for S. */
export type CaseLink = { id: string; a: string; b: string; name: string; side: boolean; step: number; steps: number;
  /** Names of the ones who are not in the cast (김씨, 사모님 …), sent with the line that brings them in. */
  names?: Record<string, string> };
/** A line in the private secret: its steps in order, each with what must be met (and, for "two of these", any + k). */
export type LinkSecret = { id: string; a: string; b: string; side?: boolean; names?: Record<string, string>;
  steps: { name: string; needs?: string[]; any?: string[]; k?: number }[] };

/** What every episode has: what the shared pieces, the scripts and the seed need. */
export type EpisodeBase = {
  id: string;
  title: string;
  characters: Character[];
  /** The letter (EP.1) or invitation (EP.2) the player arrives with. */
  letter: { postmark: string; from: string; body: string[]; ps: string };
  locks: LockSpec[];
  /** Public cards: found by looking around once the first lock ('door') is open. */
  clues: Clue[];
  startTokens: number;
  /** Free first tiers of the hint-only rows (EP.1's 결정적 증거); a lock's own are on its LockSpec (freeHints). */
  hintFree?: Partial<Record<string, number>>;
};

export type Episode = EpisodeBase & {
  hotspots: Hotspot[];
  /** The postcards on the study wall (their backs are public: the floor safe's code is worked out from them). */
  postcards: Postcard[];
  report: ReportSpec;
};

// ── EP.2 「퍼즐 저택 살인사건」: a house of rooms, opened act by act ────────────────────────────────────────────────

export type RoomId = 'porch' | 'hall' | 'kitchen' | 'utility' | 'maid' | 'kim-office' | 'park-room'
  | 'stairs' | 'bedroom' | 'dressroom' | 'study' | 'son-room' | 'garage' | 'library';
/** A room on the house map. `act` = the act it first shows in; `key` = the key that opens it (granted by the story, the
 *  server checks it); `peek` = it can be looked into before it opens (the bedroom through the door gap). */
export type Room = { id: RoomId; name: string; floor: 0 | 1 | 2; act: 1 | 2 | 3; key?: string; peek?: boolean; note?: string;
  /** Not on the map at all until its key is held (the secret library, behind the bookshelf). */
  hidden?: boolean;
  /** Its picture (public/puzzle-mansion/bg/<bg>.webp) and one line on entering. */
  bg?: string; line?: string;
  /** What can be looked at: a 'look' lock, or a code lock with its own screen. `needs` = card ids (a key, a new card)
   *  that must be held before the spot shows. */
  spots?: { id: string; label: string; lock: Ep2LockId; needs?: string[];
    /** On the outside of the room's door: seen while the room is still locked (its needs still apply). */
    door?: boolean;
    /** The object in the scene this spot belongs to (scene[].id); left out = listed under the scene. */
    at?: string }[];
  /** The things in the room's picture that can be tapped: where each sits (% of the picture) and its name. Tapping one
   *  opens its close-up with the spots that belong to it. Never placed so as to point at an answer. */
  scene?: RoomObject[] };
export type RoomObject = { id: string; label: string; x: number; y: number;
  /** Its close-up: the picture of the held card whose `artAt` is `held` (an opaque code, so the public file names no
   *  card; the server sends the picture, ms_art), else a public close-up
   *  (public/puzzle-mansion/ev/<pic>.webp, with hands drawn on a clock face). Left out: the room's picture zoomed in
   *  on it. */
  art?: { held?: string; pic?: string; hands?: { x: number; y: number; r: number; at: string } } };
/** An act of the story. Its title is sent by the server with the reveal that opens the act (titles give away the
 *  turn of each act, so the public file leaves them out). */
export type Act = { no: 1 | 2 | 3; title?: string };

/** EP.2's report: each field is a question with options; evidence slots per field (bible 12). */
export type ReportField2 = { id: string; q: string; label: string; options: ReportOption[]; slots: number; bonus?: boolean; need?: string;
  /** A bonus question shown only once the player holds this card (its question would give a turn away before). */
  after?: string };

export type Episode2 = EpisodeBase & {
  rooms: Room[];
  acts: Act[];
  /** The story clock: 09:00 when the player arrives, the police at 12:00. */
  clock: { start: string; end: string };
  report: ReportField2[];
  /** The phone box's six doors: the picture on each (the owner is the puzzle). */
  phonebox: { slot: number; picture: string; icon: string }[];
  /** People the box's doors can be matched to (the player picks one per door). */
  owners: { id: string; label: string }[];
  /** The son's phone: the star the lock screen shows (dots 1–9, row by row): start dot, then the path to follow. */
  starPattern: number[];
  /** 「회장의 퍼즐 수첩」 (bible 20): one page per kind of puzzle, page 3 = 숫자 자물쇠 (the invitation points there). */
  rulebook: RulePage[];
};
/** One page of the rulebook: a goal, three rules at most, a common mistake, the chairman's note. `locks` = the screens
 *  whose 「규칙」 button opens it. */
export type RulePage = { page: number; title: string; goal: string; rules: string[]; mistake?: string; note?: string; locks?: string[];
  /** The act it first shows in (pages open as their puzzles come; left out = act 1). */
  act?: number };

/** One postcard on the study wall: the picture side, and the back (where, when, a line, the stamp). */
export type Postcard = { id: string; scene: 'sunflower' | 'church' | 'lake' | 'street' | 'peaks' | 'cliff'; place: string; date: string; text: string; stamp: string; clue?: string };

/** A sealed ??? card in the 조합 tab: its number (the sum of the two cards that open it), a one-word topic, and whether
 *  this run has opened it. The pair behind it stays on the server. */
export type Sealed = { n: number; topic: string; made: boolean };

// ── 진술 (statements) and the culprit's moves: private data, seen by the browser only as far as the run has got ──────

/** One line of a statement. `cards` are the held cards that contradict it; the reaction and the card it yields stay on
 *  the server until the run breaks the line. A line with no `cards` is true: nothing breaks it. */
export type StatementLine = {
  id: string;
  text: string;
  expr?: Expr;
  /** Locks that must be open before the line is said (the sheet's own `after` comes first). */
  after?: string[];
  /** Lines that must be broken first (a follow-up after the witness changes their story). */
  requires?: string[];
  cards?: string[];
  react?: Reaction;
  gives?: Clue;
};
export type Reaction = { expr: Expr; lines: string[] };
export type Statement = { who: CharId; after: string[]; brush: string; lines: StatementLine[] };
/** The browser's view of a statement: lines said so far, and for broken ones the reaction and the card it gave. */
export type StatementView = { who: CharId; brush: string; lines: { id: string; text: string; expr?: Expr; broken: boolean; react?: Reaction; gives?: Clue }[] };

/** A moment when the culprit acts on the phone the player holds. Shown once its locks are open (and lines broken);
 *  catching it in time is free, catching it late costs 30 s, and the card is always there to take. */
export type WatchKind = 'text' | 'delete' | 'lock' | 'call' | 'scene';
export type WatchShow = { title: string; from?: CharId; lines: string[]; seconds?: number; late: string;
  /** The button that catches it (EP.1: "지금 백업" / "지우기 전에 캡처"), and the line under a call's name ("휴대전화"). */
  action?: string; sub?: string;
  /** A timed absence that starts once this move is caught (EP.2: someone steps out and their room and phone are
   *  open for a while). Its countdown runs on the run clock (active play + penalties), so it pauses with the game.
   *  When it ends, or as soon as the return move's `until` is met, the `back` move plays: never a dead end, nothing
   *  becomes unobtainable; caught after the time ran out it costs the usual +30 s of a late move. */
  away?: AwayShow;
  /** The return move of an absence: the ids (locks, cards, lines, moves) that count as done in time. */
  until?: string[];
  /** The return move of an absence: the line said when the player was done in time (`late` when not). */
  ok?: string };
/** What an absence shows (all text from the server's data): the countdown's label, the cut-in's title and goal line,
 *  the room it opens (a room id: a button to go there) and the id of the move that ends it. */
export type AwayShow = { min: number; label: string; title: string; goal: string; room?: string; back: string };
/** `card` is what catching it hands over; only an absence's return move (WatchShow.until) may have none. */
export type WatchEvent = { id: string; kind: WatchKind; after: string[]; requires?: string[]; show: WatchShow; card?: Clue };
export type WatchView = { id: string; kind: WatchKind; done: boolean; show: WatchShow; card?: Clue };

/** The server's part of an episode (the private episode1.secret.ts → seed SQL). */
/** The report part of an episode's secret: the key, the evidence each right answer accepts, and the endings. */
export type ReportSecret = { key: unknown; evidence: unknown; endings: Record<string, Ending> };
/** EP.1's report: five answers (nature, culprit, motive, place, drawer) → five endings. */
export type Ep1Report = {
  key: { nature: Nature; culprit: string; motive: string; place: string; drawer: string };
  /** Evidence the report accepts for each right answer (nature needs one card from each of its two lists). */
  evidence: { nature: { notSuicide: string[]; plan: string[] }; culprit: string[]; motive: string[]; place: string[]; drawer: string[] };
  endings: Record<Ep1EndingId, Ending>;
  /** The 신고 screen's choices per field: the cards each field accepts (from `evidence`) plus these plausible wrong ones.
   *  Private like the rest; build-sql stores the union as ms_episodes.picks and ms_picks sends a run only the held ones. */
  decoys?: Record<ReportField, string[]>;
};
/** The fields of EP.1's 신고 that take evidence. */
export type ReportField = 'nature' | 'culprit' | 'motive' | 'place' | 'drawer';
/** EP.2's report (cause · culprit · motive, plus bonus answers): judged on the server by ordered rules, phase 2. */
export type Ep2Report = {
  key: Record<string, string>;
  evidence: Record<string, string[]>;
  endings: Partial<Record<EndingId, Ending>>;
};

export type EpisodeSecret<L extends string = Ep1LockId, R extends { key: unknown; evidence: unknown; endings: unknown } = Ep1Report> = R & {
  id: string;
  answers: Record<L, string[]>;
  reveals: Record<L, Reveal>;
  /** Three tiers per lock, plus hint-only rows ('report', 'testimony', EP.1's 'decisive'). */
  hints: Partial<Record<L, [string, string, string]>> & Record<'report' | 'testimony', [string, string, string]> & Partial<Record<string, [string, string, string]>>;
  /** Hint-only rows: the locks that must be open before each shows (EP.1 leaves it out: report → phone, decisive →
   *  forgery, testimony → door). */
  hintGates?: Record<string, string[]>;
  /** Two cards that together make a deduction card (order does not matter). The card numbers of a and b add up to the
   *  sealed ??? number (build-sql derives it, with the locks that must be open before the sealed card shows). */
  combos: { a: string; b: string; topic: string; out: Clue }[];
  bonusClues: string[];
  /** 진술: one sheet per suspect (contradictions included). */
  statements: Statement[];
  /** The culprit's moves on the phone. */
  watch: WatchEvent[];
};
