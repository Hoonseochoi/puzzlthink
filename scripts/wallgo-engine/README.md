# 벽바둑 / 벽바둑 II 「매우 어려움」 엔진 도구

엔진은 `src/lib/wallgoEngine.ts`예요. 「1위 스타일」과 복기 분석은 `src/lib/wallgoHell.ts`를 그대로 써요.
대국 기록과 자리 파일은 저장소 밖 비공개 폴더에만 두세요.

```bash
R="node --import ./scripts/puzzle-cube/ts.mjs"
$R --test scripts/wallgo-engine/engine.test.ts                                    # 규칙과 같은지 검사
$R scripts/wallgo-engine/arena.ts --variant 1 --pairs 40 --ms 50 --jobs 2         # 새 엔진과 이전 엔진의 대국
$R scripts/wallgo-engine/positions.ts <밖/pos.jsonl> 1 60 1 400                    # 평가를 맞출 자리 모으기 (60초, 400노드)
$R scripts/wallgo-engine/positions.ts features <밖/pos.jsonl> <밖/f.jsonl>
python3 scripts/wallgo-engine/fit.py <밖/conf.json> 1=<밖/f.jsonl>                 # 평가 가중치 맞추기
$R scripts/wallgo-engine/arena.ts --a new:<밖/conf.json> --b new --variant 1      # 바꾼 값이 더 센지 확인
```

- 대국은 배치를 무작위로 정하고 같은 배치를 자리를 바꿔 두 번 둬요. 구간은 이 두 판을 한 묶음으로 보고 구해요.
- 값을 바꾸면 꼭 대국으로 확인하고, 더 센 것만 남겨요.
