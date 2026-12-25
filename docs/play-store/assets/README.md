# 스토어 그림 — 파일 ↔ Play Console 칸

휴대전화·태블릿 스크린샷과 피처 그래픽은 한국어와 영어 모두 2026-12-26에 새로 만들었어요. 방송에서 본 게임, 오리지널, 퍼즐 크라임, 퍼즐의 탑, 랭킹 순서로 보여 줘요. 그림 속 화면은 로그인하지 않은 라이브 사이트의 연습·AI 대전에서 찍었어요.

- **닉네임·기록:** 랭킹, 탑, 지역대전 화면의 이름, 아이콘, 숫자, 지도는 모두 지어낸 데모예요(퍼즐러, 벽돌장인… / PuzzleFan, BrickMaker…).
- **방송:** 방송 이름, 로고, 출연자는 없어요. "방송에서 본 두뇌 게임"이라고만 써요.
- **퍼즐 크라임:** 표지 그림과 사건 파일 제목만 있어요. 단서와 비밀번호는 없어요.
- **그 밖:** 광고, 가격, 순위 자랑, 설치 권유 문구는 없어요. PNG, 알파 없음(아이콘 제외).

| Play Console 칸 | 규격 | 파일 |
|---|---|---|
| 앱 아이콘 | 512×512 PNG (Play가 모서리를 둥글게 깎음) | `icon-512.png` (= `icons/a-stone/store-icon-512.png`) |
| 피처 그래픽 | 1024×500 | 한국어 `feature-graphic-ko.png` · 영어 `feature-graphic-en.png` |
| 휴대전화 스크린샷 (2–8장) | 1080×1920 (9:16) | `screenshots/phone/ko/01…08` · `screenshots/phone/en/01…08` |
| 7인치 태블릿 스크린샷 | 1200×1920 | `screenshots/tablet7/ko/01…06` · `…/en/` |
| 10인치 태블릿 스크린샷 | 1600×2560 | `screenshots/tablet10/ko/01…06` · `…/en/` |

파일 이름은 두 언어와 모든 크기에서 같아요. 태블릿은 1~6번만 있어요.

| 순서 | 파일 | 한국어 캡션 | English caption | 보이는 것 |
|---|---|---|---|---|
| 1 | `01-tv-brain-games` | 방송에서 본 두뇌 게임, 이제 내가 할 차례 | Brain games seen on TV. Now it’s your turn. | 벽바둑, 십이장기, 무거운 13 |
| 2 | `02-originals` | 어디에도 없던 퍼즐, 규칙부터 새로 만들었어요 | Puzzles you won’t find anywhere else | 안개 슬리더, 퍼즐 스너그, 오늘의 주차장, 3개의 문, 명제 바둑 |
| 3 | `03-puzzle-crime` | 사건 현장을 뒤지고 범인을 찾아내세요 | Search the scene. Name the culprit. | EP.2 표지 그림, 사건 파일 두 개의 제목 |
| 4 | `04-puzzle-tower` | 한 층에 한 판, 100층까지 올라가요 | One puzzle a floor. 100 floors to climb. | 탑 그림, 층별 게임 이름, 데모 랭킹 |
| 5 | `05-rankings` | 랭킹에 이름을 올리고 명예의 전당까지 | Climb the rankings, join the Hall of Fame | 기록실의 주간 경쟁전 시상대(데모) |
| 6 | `06-daily-logic` | 매일 새로 열리는 논리 퍼즐 | Fresh logic puzzles, every single day | 슬리더링크, 오늘의 큐브, 스타배틀, 노노그램 |
| 7 | `07-region-war` | 기록을 깨면 우리 지역 땅이 돼요 | Beat the record, take the land | 지역대전 지도(지어낸 판) |
| 8 | `08-all-games` | 두뇌 게임 60여 가지, 앱 하나로 다 해요 | 60+ brain games, all in one app | 게임 타이틀 그림 12개 |

피처 그래픽 문구: `생각할수록 재밌는 두뇌 게임` / `Brain games for curious minds`.

## 아이콘 3안 — `icons/`

`icons/icon-variants-preview.png`: 스토어 아이콘, 원형·둥근 사각 런처 마스크, Android 13+ 테마 아이콘(단색)을 한눈에.

| 안 | 폴더 | 설명 |
|---|---|---|
| **A 돌멩이 캐릭터 (기본)** | `icons/a-stone/` | 사이트 아이콘과 같은 빨간 말 캐릭터. **지금 .aab의 런처 아이콘과 같아요.** |
| B 바둑알 | `icons/b-baduk/` | 흑·백 바둑알이 겹치고 흑돌에 캐릭터 눈, 빨간 점 |
| C 그리드 | `icons/c-grid/` | 사이트 헤더의 2×2 로고 |

각 폴더: `store-icon-512.png`(스토어), `adaptive-foreground-432.png`·`adaptive-background-432.png`·`adaptive-monochrome-432.png`(적응형 런처 아이콘 레이어, 108dp@xxxhdpi, 가운데 66dp 안전 영역). 원본 SVG는 `icons/src/`. B·C로 바꾸는 법은 [07-app-mode.md](../07-app-mode.md#다시-빌드하기).
