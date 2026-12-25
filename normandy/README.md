# 피의 오마하

오마하 해변 상륙을 한 미국 병사의 눈으로 겪는 1인칭 전투 게임. 설치나 빌드 없이 정적 파일로 동작한다.

- 실행: `python3 -m http.server` 후 `/normandy/` 접속. `index.html`을 직접 열어도 된다.
- 테스트: `node tests/systems.js`(시스템별), `node tests/playthrough.js 500 god`(상륙부터 엔딩까지 봇 통과)

| 파일 | 역할 |
|---|---|
| `js/core.js` | 수학, 노이즈, 도형 조립 |
| `js/world.js` | 지형, 장애물, 엄폐 지점, 총알 광선 판정, 바다 |
| `js/soldiers.js` | 병사 모델과 동작, 군중 인스턴싱 (거리별 3단계) |
| `js/battle.js` | 병사 AI, MG42, 포격, 상륙정, 전차 |
| `js/player.js` | 이동, 무기, 부상, 분대 명령, 입력 |
| `js/game.js` | 임무, 난이도(`DIF`), HUD, 후처리, 루프 |
| `js/fx.js`, `js/audio.js` | 입자와 연막, 합성 음향 |

인물과 이름은 모두 창작이다. Three.js r159(MIT)를 `vendor/`에 포함했다.
