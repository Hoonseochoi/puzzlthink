# 「1위 스타일」 AI (벽바둑, 벽바둑 II 1:1)

벽바둑은 매우 어려움 AI를, 벽바둑 II는 어려움 AI를 가장 많이 이긴 플레이어의 버릇을 배운 AI예요. 벽바둑 II의 매우 어려움 기보는 적어서,
진 판까지 남아 있는 어려움 기보를 써요. 엔진(`src/lib/wallgoHell.ts`)이 비슷하게 좋다고 보는 수 중에서
그 사람이 둘 법한 수를 골라요(`src/lib/wallgoStyle.ts`). 저장소에는 버릇마다의 가중치만 있고, 기보와 누구인지는 비공개 폴더에만 둬요.

## 1위가 바뀌었을 때 다시 만들기

스크립트는 저장소 맨 위에서 돌려요. 대국·채점은 컴퓨터를 많이 쓰니 공용 잠금을 잡고 돌려요.

```bash
zsh scripts/wallgo-style/extract.sh
R="node --import ./scripts/puzzle-cube/ts.mjs"
$R scripts/wallgo-style/rank.ts --players 1:1,2:1 --ms 900 --jobs 6
$R scripts/wallgo-style/rank.ts --players 1:2,1:3,1:4,1:5,1:6,1:7,1:8,2:2,2:3,2:4,2:5,2:6 --ms 600 --jobs 6 --ply 20
$R scripts/wallgo-style/habits.ts
$R scripts/wallgo-style/fit.ts --who 1:1 --tell 1 --write 1
$R scripts/wallgo-selfplay.ts --hero top --opponent hell --variant 1 --ms 1500 --games 48 --jobs 6
```

벽바둑 II는 어려움 기보로 같은 일을 해요. `export WALLGO_STYLE_DIR=<비공개 폴더>/hard`를 먼저 하고 `extract.sh "$WALLGO_STYLE_DIR" hard`,
`--players 2:1`(비교할 사람은 `2:2` 뒤로, 수순이 남은 사람만), `fit.ts --who 2:1 --margin 3,2,1`로 돌려요. (폭을 벽바둑처럼 6,3,2로 두면 눈에 띄게 약해져요.) `--who`에 없는 게임의 가중치는 그대로 남아요.

1. `extract.sh`: 라이브 DB를 읽기 전용으로 읽어 1:1 매우 어려움 기보를 비공개 폴더에 뽑아요. `players.tsv`의 1번이 기준이 되는 사람이에요.
2. `rank.ts`: 그 사람이 두던 자리마다 엔진이 보는 수의 점수를 매겨요. 이어서 돌릴 수 있어요. 기보를 새로 뽑았으면 `ranks.jsonl`을 먼저 다른 이름으로 옮기세요.
3. `habits.ts`: 배치 자리, 벽 방향, 가두기 같은 버릇을 세고, 같은 자리에서 엔진이 고르는 수와 견줘요.
4. `fit.ts`: 가중치를 맞추고, 빼 둔 판에서 실제 수를 얼마나 맞히는지 재요. `--tell 1`은 그 사람의 판과 다른 사람의 판을 가려내는지도 봐요. `--write 1`이 `src/lib/wallgoStyleWeights.ts`를 써요.
5. `wallgo-selfplay.ts --hero top`: 세기를 재요. `--margin 배치,초반,그 뒤`로 폭을 바꿔 볼 수 있어요.

엔진보다 뚜렷이 닮지 않았거나(`SHIPPED − engine`의 구간이 0에 걸침) 다른 사람의 판과 구별이 안 되면 「1위 스타일」이라고 부르지 마세요.
버릇이 달라졌으면 화면의 한 줄 설명(`difficultyTopDesc`, `v2DifficultyTopDesc`)도 분석 결과에 맞게 고쳐요.
