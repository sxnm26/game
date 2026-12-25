# 피의 오마하

오마하 해변 상륙을 한 미국 병사의 눈으로 겪는 1인칭 전투 게임. 설치나 빌드 없이 정적 파일로 동작한다.

- 실행: `python3 -m http.server` 후 `/` 접속. `index.html`을 직접 열어도 된다.
- 터치 조작: 왼쪽을 끌어 이동, 오른쪽을 끌어 시점. 버튼은 사격, 조준, 수류탄, 자세뿐이고 할 일이 있을 때만 행동 버튼이 뜬다.
- 길 안내: 노란 화살표가 다음 목표를, 빨간 화살표가 대피할 곳이나 적을 가리킨다.
- 테스트: `node tests/systems.js`(시스템별), `node tests/playthrough.js 500 god`(봇이 화살표만 따라 상륙부터 엔딩까지 통과). `PART=1`, `2`, `3`을 주면 구간별로 나눠 동시에 돌릴 수 있다.

| 파일 | 역할 |
|---|---|
| `js/core.js`, `js/mesh.js` | 수학, 노이즈, 도형 조립과 곡면 모델링 |
| `js/tex.js` | 재질 텍스처 생성, PBR 재질 |
| `js/world.js`, `js/scene.js` | 지형·엄폐·탄도 판정 / 바다, 하늘, 풀, 장애물, 함대 등 겉모습 |
| `js/weapons.js`, `js/viewmodel.js` | 총 모형 / 1인칭 손과 총 동작 |
| `js/soldiers.js` | 병사 모델과 동작, 군중 인스턴싱 (거리별 4단계) |
| `js/battle.js` | 병사 AI, MG42, 포격, 상륙정, 전차 |
| `js/player.js` | 이동, 사격, 부상, 자동 행동, 입력 |
| `js/guide.js` | 목표 화살표와 경로 안내 |
| `js/game.js` | 임무, 난이도(`DIF`), 화질(`QUAL`), HUD, 루프 |
| `js/fx.js`, `js/post.js`, `js/audio.js` | 입자와 연막, 후처리, 합성 음향 |

인물과 이름은 모두 창작이다. Three.js r159(MIT)를 `vendor/`에 포함했다.
