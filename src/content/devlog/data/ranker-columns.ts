// 랭커 플레이 분석 (dev blog, category 'players'): aggregate numbers from the rankers' own 슬리더링크 and 안개 슬리더
// clears, taken 2026-12-20 (KST) read-only from the live DB. Only the public nickname shown on the rankings is kept here:
// no account, run or board ids, no dates (weeks are counted from each player's first week of clears).
// Clears counted: cleared, no hint (슬리더링크), not flagged, and replayed move by move to the answer.
//
// Shapes:
//   mix / slices[k]: share of moves (%) by kind — [free patterns, counting, dot rules, corners, loop/parity, chains,
//     beyond these rules, lines not in the answer]; slices are five equal fifths of each clear's moves.
//   weeks: [clears, median minutes on 11×11-dot boards] per week with 5+ such clears, from the player's first week.
//   sizes: other board sizes, dots → [clears, median minutes, best minutes].
//   blindForcedPct / blindDotPct (안개): of the moves on an edge whose cells were all still in fog, the share that the
//     settled edges already forced (any rule or chain) / that a dot rule alone forced.
//   liftX: how much more often a move of kind X comes right after a pause over 5 s than overall (1 = no difference).
export const RANKER_DATA = {
 "takenAt": "2026-12-20",
 "slither": {
  "simsimhan-panda95": {
   "clears": 226,
   "med11": 3.2,
   "best11": 1.18,
   "n11": 226,
   "sizes": {},
   "weeks": [
    [
     21,
     4.64
    ],
    [
     92,
     3.87
    ],
    [
     81,
     2.57
    ],
    [
     31,
     2.37
    ]
   ],
   "first20": 4.82,
   "last20": 2.33,
   "firstMoveS": 1.3,
   "movesPerRun": 197,
   "marksPerRun": 50,
   "xSharePct": 26.1,
   "noMarkRunsPct": 0,
   "xBySlice": [
    58.7,
    25.2,
    18.2,
    13.8,
    14.4
   ],
   "wrongLinesPerRun": 36.3,
   "erasesPerRun": 77.9,
   "medGapS": 0.48,
   "burstSharePct": 10.4,
   "pausesPerRun": 1.9,
   "pauseWhere": [
    26.7,
    33.3,
    19.7,
    12.4,
    8
   ],
   "liftDeep": 2.71,
   "liftStatic": 0.19,
   "liftCorner": 2.7,
   "liftChain": 2.04,
   "gapStatic": 0.4,
   "gapDeep": 0.53,
   "gapCount": 0.48,
   "gapDot": 0.49,
   "mix": [
    17.5,
    25.3,
    23.1,
    2,
    0.9,
    9.3,
    5.6,
    16.3
   ],
   "slices": [
    [
     64.5,
     10.7,
     11.7,
     3.2,
     0.1,
     2.5,
     2.1,
     5.2
    ],
    [
     14.1,
     28.8,
     24.5,
     2.4,
     0.3,
     9,
     5.3,
     15.6
    ],
    [
     5.6,
     27.7,
     24.6,
     1.7,
     0.5,
     11.3,
     7.2,
     21.5
    ],
    [
     2.6,
     28.2,
     25.2,
     1.4,
     1.1,
     11.8,
     7.5,
     22.1
    ],
    [
     0.6,
     31.1,
     29.8,
     1.3,
     2.3,
     11.7,
     6,
     17.3
    ]
   ],
   "openTouch0": 96.6,
   "openTouch3": 5.3,
   "openX": 97.1,
   "openBorder": 48.9,
   "staticBeforeHard": 0.97,
   "staticAllBeforeHardPct": 40.7,
   "rules": {
    "zero": 13.9,
    "adj3": 3.6,
    "diag3": 2.8,
    "corner3": 2,
    "parity": 1,
    "chain": 11.1,
    "deep": 6.7,
    "continue": 24.6,
    "need": 18,
    "full": 12.2,
    "dot2": 2.8
   },
   "dragSharePct": 0.3,
   "wrongLifeS": 8.06,
   "wrongLifeMoves": 5.0,
   "wrongTapPerRun": 36.1,
   "nick": "심심한 판다95"
  },
  "jamong-sherbet": {
   "clears": 139,
   "med11": 2.5,
   "best11": 1.16,
   "n11": 125,
   "sizes": {
    "12": [
     13,
     2.81,
     1.34
    ],
    "13": [
     1,
     3.6,
     3.6
    ]
   },
   "weeks": [
    [
     50,
     2.49
    ],
    [
     75,
     2.51
    ]
   ],
   "first20": 3.01,
   "last20": 2.16,
   "firstMoveS": 1.5,
   "movesPerRun": 160,
   "marksPerRun": 52,
   "xSharePct": 30.3,
   "noMarkRunsPct": 0,
   "xBySlice": [
    68.2,
    31.9,
    27.9,
    16.4,
    6.8
   ],
   "wrongLinesPerRun": 9.0,
   "erasesPerRun": 19.9,
   "medGapS": 0.34,
   "burstSharePct": 55.3,
   "pausesPerRun": 4.2,
   "pauseWhere": [
    3.1,
    14.1,
    25.4,
    35.9,
    21.5
   ],
   "liftDeep": 6.09,
   "liftStatic": 0.13,
   "liftCorner": 1.06,
   "liftChain": 1.56,
   "gapStatic": 0.18,
   "gapDeep": 1.29,
   "gapCount": 0.39,
   "gapDot": 0.3,
   "mix": [
    19.1,
    21.5,
    30.2,
    6.2,
    1.1,
    9.1,
    6.9,
    5.9
   ],
   "slices": [
    [
     64.3,
     8,
     15.8,
     4.8,
     0,
     2.6,
     2.3,
     2.2
    ],
    [
     18.5,
     25.6,
     28.6,
     9.1,
     0.2,
     8.1,
     6.4,
     3.6
    ],
    [
     9.2,
     26.1,
     32.2,
     8.8,
     0.6,
     9.5,
     8.8,
     4.8
    ],
    [
     2.9,
     25.3,
     34.3,
     5.1,
     1.5,
     11,
     9.3,
     10.7
    ],
    [
     0.3,
     22.6,
     40.2,
     3.5,
     3.3,
     14.2,
     7.5,
     8.5
    ]
   ],
   "openTouch0": 79,
   "openTouch3": 13.4,
   "openX": 86.1,
   "openBorder": 54,
   "staticBeforeHard": 0.71,
   "staticAllBeforeHardPct": 10.9,
   "rules": {
    "zero": 12.8,
    "adj3": 3.9,
    "diag3": 3,
    "corner3": 2.2,
    "parity": 1.1,
    "chain": 9.6,
    "deep": 7.3,
    "continue": 25.7,
    "need": 16.2,
    "full": 6.6,
    "dot2": 3.1
   },
   "dragSharePct": 0.4,
   "wrongLifeS": 3.3,
   "wrongLifeMoves": 3.0,
   "wrongTapPerRun": 8.7,
   "nick": "자몽샤베트즈"
  },
  "amel": {
   "clears": 133,
   "med11": 3.21,
   "best11": 1.26,
   "n11": 133,
   "sizes": {},
   "weeks": [
    [
     17,
     7.2
    ],
    [
     49,
     4.42
    ],
    [
     67,
     2.31
    ]
   ],
   "first20": 6.66,
   "last20": 2.66,
   "firstMoveS": 2.1,
   "movesPerRun": 134,
   "marksPerRun": 0,
   "xSharePct": 0.5,
   "noMarkRunsPct": 83.5,
   "xBySlice": [
    0.6,
    1,
    0.6,
    0,
    0
   ],
   "wrongLinesPerRun": 28.8,
   "erasesPerRun": 62.7,
   "medGapS": 0.58,
   "burstSharePct": 34.8,
   "pausesPerRun": 7.6,
   "pauseWhere": [
    27.2,
    25,
    23.4,
    15.8,
    8.5
   ],
   "liftDeep": 2.99,
   "liftStatic": 0.57,
   "liftCorner": 1.53,
   "liftChain": 1.78,
   "gapStatic": 0.38,
   "gapDeep": 0.81,
   "gapCount": 0.53,
   "gapDot": 0.52,
   "mix": [
    6.7,
    20.5,
    26.5,
    3.6,
    1.2,
    14.6,
    8.6,
    18.3
   ],
   "slices": [
    [
     24,
     16.3,
     26.4,
     7,
     0.1,
     11.4,
     5.6,
     9.1
    ],
    [
     6.1,
     20.3,
     27,
     4,
     0.4,
     14.2,
     9.3,
     18.8
    ],
    [
     2.4,
     22.5,
     24,
     2.8,
     1,
     15.2,
     10,
     22.1
    ],
    [
     0.7,
     20.8,
     24.7,
     2.4,
     1.5,
     16.1,
     10.4,
     23.5
    ],
    [
     0.4,
     22.5,
     30.5,
     1.7,
     2.9,
     15.9,
     7.9,
     18.1
    ]
   ],
   "openTouch0": 0.1,
   "openTouch3": 72,
   "openX": 0.2,
   "openBorder": 60.9,
   "staticBeforeHard": 0.49,
   "staticAllBeforeHardPct": 30.2,
   "rules": {
    "zero": 0.1,
    "adj3": 3.2,
    "diag3": 4.2,
    "corner3": 2.9,
    "parity": 1.4,
    "chain": 17.8,
    "deep": 10.5,
    "continue": 32.4,
    "need": 24.7,
    "full": 0.4,
    "dot2": 0
   },
   "dragSharePct": 25.5,
   "wrongLifeS": 2.23,
   "wrongLifeMoves": 2,
   "wrongTapPerRun": 20.5,
   "nick": "아멜"
  },
  "dasgwh": {
   "clears": 150,
   "med11": 3.48,
   "best11": 1.88,
   "n11": 150,
   "sizes": {},
   "weeks": [
    [
     62,
     4.1
    ],
    [
     35,
     3.28
    ],
    [
     32,
     3.06
    ],
    [
     21,
     2.98
    ]
   ],
   "first20": 4.34,
   "last20": 2.96,
   "firstMoveS": 1.6,
   "movesPerRun": 185,
   "marksPerRun": 79.5,
   "xSharePct": 42.4,
   "noMarkRunsPct": 0,
   "xBySlice": [
    62.3,
    56.4,
    43.7,
    33.4,
    16.5
   ],
   "wrongLinesPerRun": 8.4,
   "erasesPerRun": 17.6,
   "medGapS": 0.5,
   "burstSharePct": 42.8,
   "pausesPerRun": 6.1,
   "pauseWhere": [
    1.5,
    12.6,
    30.8,
    34,
    21
   ],
   "liftDeep": 7.81,
   "liftStatic": 0.23,
   "liftCorner": 1.59,
   "liftChain": 2.88,
   "gapStatic": 0.27,
   "gapDeep": 1.33,
   "gapCount": 0.68,
   "gapDot": 0.57,
   "mix": [
    22.2,
    26,
    32.6,
    4.1,
    0.8,
    6.8,
    2.6,
    4.9
   ],
   "slices": [
    [
     62.4,
     13.3,
     17.6,
     4.8,
     0,
     0.8,
     0.1,
     0.9
    ],
    [
     33.4,
     25.9,
     30.4,
     5.4,
     0,
     2.8,
     0.6,
     1.5
    ],
    [
     10.7,
     31.8,
     38.6,
     5,
     0.3,
     6.7,
     2.5,
     4.5
    ],
    [
     3.7,
     30.7,
     38.4,
     3.5,
     1,
     9.6,
     4.6,
     8.4
    ],
    [
     0.9,
     28.4,
     37.9,
     1.9,
     2.5,
     14,
     5.2,
     9.1
    ]
   ],
   "openTouch0": 48.5,
   "openTouch3": 42.7,
   "openX": 56.9,
   "openBorder": 63.1,
   "staticBeforeHard": 0.87,
   "staticAllBeforeHardPct": 24,
   "rules": {
    "zero": 15.5,
    "adj3": 3.9,
    "diag3": 3,
    "corner3": 1.8,
    "parity": 0.8,
    "chain": 7.1,
    "deep": 2.8,
    "continue": 21.6,
    "need": 14.1,
    "full": 13.2,
    "dot2": 8.9
   },
   "dragSharePct": 0.0,
   "wrongLifeS": 3.17,
   "wrongLifeMoves": 2,
   "wrongTapPerRun": 8.4,
   "nick": "dasgwh"
  },
  "guat": {
   "clears": 216,
   "med11": 3.34,
   "best11": 1.47,
   "n11": 213,
   "sizes": {
    "12": [
     3,
     7.69,
     2.29
    ]
   },
   "weeks": [
    [
     27,
     5.53
    ],
    [
     64,
     4.29
    ],
    [
     73,
     3.05
    ],
    [
     49,
     2.14
    ]
   ],
   "first20": 5.57,
   "last20": 2.13,
   "firstMoveS": 1.8,
   "movesPerRun": 198,
   "marksPerRun": 81,
   "xSharePct": 39.4,
   "noMarkRunsPct": 0,
   "xBySlice": [
    61.6,
    50.7,
    39.7,
    29.4,
    15.5
   ],
   "wrongLinesPerRun": 16.1,
   "erasesPerRun": 31.4,
   "medGapS": 0.47,
   "burstSharePct": 42.7,
   "pausesPerRun": 5,
   "pauseWhere": [
    5.8,
    22.1,
    30.4,
    27.8,
    13.9
   ],
   "liftDeep": 4.38,
   "liftStatic": 0.44,
   "liftCorner": 2.06,
   "liftChain": 1.58,
   "gapStatic": 0.19,
   "gapDeep": 0.67,
   "gapCount": 0.47,
   "gapDot": 0.5,
   "mix": [
    18,
    25.7,
    30,
    5.1,
    0.9,
    6.4,
    4.7,
    9.2
   ],
   "slices": [
    [
     51.5,
     18.1,
     20.5,
     5.6,
     0,
     1.8,
     0.8,
     1.6
    ],
    [
     24.8,
     26.7,
     30,
     6.6,
     0.2,
     3.6,
     2.8,
     5.3
    ],
    [
     10.3,
     28.9,
     32.1,
     6,
     0.5,
     5.7,
     5.5,
     11
    ],
    [
     2.7,
     28.4,
     33.2,
     4.2,
     1.3,
     8.3,
     7.4,
     14.4
    ],
    [
     0.7,
     26.4,
     34.5,
     2.9,
     2.5,
     12.3,
     7,
     13.6
    ]
   ],
   "openTouch0": 58.7,
   "openTouch3": 27.6,
   "openX": 69.5,
   "openBorder": 50.2,
   "staticBeforeHard": 0.56,
   "staticAllBeforeHardPct": 11.1,
   "rules": {
    "zero": 12.7,
    "adj3": 3.8,
    "diag3": 2.6,
    "corner3": 2,
    "parity": 1,
    "chain": 7,
    "deep": 5.2,
    "continue": 21.3,
    "need": 15.4,
    "full": 12.9,
    "dot2": 8
   },
   "dragSharePct": 0.5,
   "wrongLifeS": 1.86,
   "wrongLifeMoves": 1,
   "wrongTapPerRun": 16.0,
   "nick": "구앗"
  }
 },
 "fog": {
  "guat": {
   "runs": 312,
   "clears": 155,
   "fails": 157,
   "med8": 1.59,
   "best8": 1.24,
   "n8": 150,
   "sizes": {
    "5": [
     1,
     0.48,
     0.48
    ],
    "7": [
     2,
     1.35,
     1.14
    ],
    "10": [
     2,
     3.8,
     3.49
    ]
   },
   "firstMoveS": 2,
   "movesPerClear": 122,
   "xSharePct": 48.9,
   "xBySlice": [
    67.1,
    52.9,
    49.7,
    45.4,
    29.9
   ],
   "blindPct": 2.1,
   "blindBySlice": [
    0.9,
    1.4,
    1.9,
    2.5,
    4
   ],
   "interiorPct": 80,
   "byNumberPct": 86.4,
   "revealPerMove": 0.46,
   "revealBySlice": [
    0.56,
    0.48,
    0.46,
    0.42,
    0.38
   ],
   "mistakesPerClear": 0.4,
   "flawlessPct": 68.4,
   "hintUsePct": 38.1,
   "gapMedS": 0.54,
   "gapP90S": 1.48,
   "pausesPerRun": 0.8,
   "deepPct": 1.2,
   "chainPct": 2.2,
   "wrongPct": 0.3,
   "deepBySlice": [
    2.5,
    0.7,
    1,
    0.9,
    0.9
   ],
   "blindForcedPct": 93.8,
   "blindDotPct": 85.7,
   "nick": "구앗"
  },
  "moru": {
   "runs": 361,
   "clears": 168,
   "fails": 193,
   "med8": 1.9,
   "best8": 1.22,
   "n8": 161,
   "sizes": {
    "9": [
     4,
     2.7,
     2.24
    ],
    "10": [
     2,
     3.36,
     3.16
    ],
    "11": [
     1,
     4.22,
     4.22
    ]
   },
   "firstMoveS": 2.3,
   "movesPerClear": 96,
   "xSharePct": 33.8,
   "xBySlice": [
    62.9,
    39,
    32.4,
    27,
    8.2
   ],
   "blindPct": 9.5,
   "blindBySlice": [
    8.5,
    8.2,
    9.4,
    8.9,
    12.2
   ],
   "interiorPct": 76.7,
   "byNumberPct": 77.8,
   "revealPerMove": 0.6,
   "revealBySlice": [
    0.62,
    0.62,
    0.62,
    0.58,
    0.58
   ],
   "mistakesPerClear": 1.24,
   "flawlessPct": 19.6,
   "hintUsePct": 0.6,
   "gapMedS": 0.85,
   "gapP90S": 2.64,
   "pausesPerRun": 2.3,
   "deepPct": 2.6,
   "chainPct": 6,
   "wrongPct": 1.3,
   "deepBySlice": [
    3.5,
    1.9,
    2.5,
    2.6,
    2.3
   ],
   "blindForcedPct": 94.7,
   "blindDotPct": 85.4,
   "nick": "모루"
  }
 },
 "slitherBase": {
  "clears": 1497,
  "med11": 6.7,
  "best11": 0.92,
  "n11": 1497,
  "firstMoveS": 2.5,
  "movesPerRun": 220,
  "marksPerRun": 67,
  "xSharePct": 24.8,
  "noMarkRunsPct": 8,
  "xBySlice": [
   45.5,
   26.7,
   22.3,
   18.1,
   11.5
  ],
  "wrongLinesPerRun": 50.3,
  "erasesPerRun": 115.6,
  "medGapS": 0.6,
  "burstSharePct": 29.4,
  "pausesPerRun": 16.3,
  "pauseWhere": [
   15.6,
   21.9,
   22.9,
   22.1,
   17.6
  ],
  "liftDeep": 2.54,
  "liftStatic": 0.45,
  "liftCorner": 2.37,
  "liftChain": 1.62,
  "gapStatic": 0.38,
  "gapDeep": 0.74,
  "gapCount": 0.59,
  "gapDot": 0.66,
  "mix": [
   13.7,
   23.2,
   25.3,
   3.2,
   1.1,
   7.6,
   6.7,
   19.2
  ],
  "slices": [
   [
    41.6,
    15.3,
    18.6,
    4,
    0.2,
    4.5,
    4.2,
    11.7
   ],
   [
    13.4,
    24.4,
    25.2,
    3.9,
    0.5,
    6.6,
    6.7,
    19.3
   ],
   [
    7.4,
    25.4,
    25.9,
    3.4,
    0.9,
    7.8,
    7.6,
    21.7
   ],
   [
    4.3,
    25.2,
    26.5,
    2.7,
    1.3,
    8.5,
    7.9,
    23.6
   ],
   [
    2,
    25.6,
    30.5,
    2.2,
    2.4,
    10.5,
    7.1,
    19.7
   ]
  ],
  "openTouch0": 63.6,
  "openTouch3": 25.2,
  "openX": 69.1,
  "openBorder": 56.4,
  "staticBeforeHard": 0.59,
  "staticAllBeforeHardPct": 12.7,
  "rules": {
   "zero": 9.9,
   "adj3": 3.4,
   "diag3": 3.1,
   "corner3": 2.1,
   "parity": 1,
   "chain": 9.4,
   "deep": 8.3,
   "continue": 23.1,
   "need": 20.5,
   "full": 8.2,
   "dot2": 5
  },
  "nick": ""
 },
 "fogBase": {
  "runs": 1676,
  "clears": 656,
  "fails": 1020,
  "med8": 2.83,
  "best8": 1.48,
  "n8": 476,
  "sizes": {
   "5": [
    112,
    1.42,
    0.51
   ],
   "7": [
    55,
    3.23,
    1.58
   ],
   "9": [
    1,
    2.99,
    2.99
   ],
   "10": [
    9,
    14.03,
    4.28
   ],
   "11": [
    3,
    6.02,
    5.51
   ]
  },
  "firstMoveS": 3,
  "movesPerClear": 106,
  "xSharePct": 43.1,
  "xBySlice": [
   66.7,
   46.7,
   42,
   37.8,
   22.3
  ],
  "blindPct": 4.5,
  "blindBySlice": [
   2.2,
   3.7,
   4.9,
   5.3,
   6.5
  ],
  "interiorPct": 78.1,
  "byNumberPct": 83.7,
  "revealPerMove": 0.5,
  "revealBySlice": [
   0.6,
   0.52,
   0.5,
   0.47,
   0.43
  ],
  "mistakesPerClear": 0.96,
  "flawlessPct": 34,
  "hintUsePct": 22.7,
  "gapMedS": 0.97,
  "gapP90S": 3.8,
  "pausesPerRun": 6.3,
  "deepPct": 2,
  "chainPct": 3.8,
  "wrongPct": 1,
  "deepBySlice": [
   2.8,
   1.6,
   1.9,
   2,
   1.7
  ]
 }
} as const;

export type RankerSlither = (typeof RANKER_DATA)['slither'][keyof (typeof RANKER_DATA)['slither']];
export type RankerFog = (typeof RANKER_DATA)['fog'][keyof (typeof RANKER_DATA)['fog']];
