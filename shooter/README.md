# 일기당천 — 소총 한 자루 대 중세 대군

3인칭 3D 슈팅 웹 게임입니다. 목표는 최고 처치 수입니다.

## 실행

ES 모듈을 쓰므로 파일을 더블클릭하지 말고 서버로 여세요. Three.js를 CDN에서 받으므로 인터넷 연결이 필요합니다.

```sh
cd shooter
npm run serve      # python3 -m http.server 8080
npm test           # 규칙·시뮬레이션 테스트 (Node)
```

브라우저에서 <http://localhost:8080> 을 엽니다.

## 수치 바꾸기

체력, 속도, 소총, 적, 웨이브 등 주요 수치는 모두 `js/config.js` 에 있습니다.

## 구조

| 파일 | 내용 |
|---|---|
| `js/config.js` | 주요 수치 |
| `js/rules.js`, `js/game.js` | 관통·탄창·웨이브·적 AI (화면과 무관) |
| `js/render.js`, `js/units.js`, `js/soldier.js`, `js/effects.js`, `js/scenery.js`, `js/models.js` | 3D 화면 (적은 InstancedMesh) |
| `js/hud.js`, `js/input.js`, `js/audio.js`, `js/main.js` | HUD, 키보드·마우스·터치, 합성 사운드, 화면 전환 |

`index.html#debug` 로 열면 콘솔에서 `__game` 을 조작할 수 있습니다.
