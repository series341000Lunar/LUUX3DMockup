# Connect the Dots · Signage Studio

## R9B · 74.8초 · 펠리페의 2초 슬로모션

이벤트판 연출 창의 **▶ Connect the Dots R9B**, `#r9b`, `?mode=3d&studio=r9b` 또는 **Connect-01-14-24-R9B.html**에서 재생합니다. 기존 R9은 옆의 R9 버튼에서 선택합니다.

R9와 같은 30fps, 2,244프레임, 15테이크입니다. [B안 속도 곡선](connect/r9/retime.js)은 T03에서만 시간 배분을 바꿉니다. 카메라는 원본 키 사이를 샘플링해 새 출력 프레임에 기록하고, 닷츠·입자·교통도 같은 시간으로 재생합니다.

| R9B 경계 | R9 대응 경계 | 동작 |
|---|---|---|
| N900 → 929 | N900 → 947 | 진입을 최대 1.75배까지 가속합니다. |
| N929 → 989 | N947 → 977 | R8 N857 → 863을 0.1배속으로 2초간 재생합니다. |
| N989 → 999 | N977 → 999 | 최대 2.5배로 빠르게 접근하고 원래 속도로 복귀합니다. |

N999 → 1000의 파란 볼 전환과 이후 컷의 위치는 그대로입니다. 아래 검증은 R8 원본의 프레임과 슬로모션의 실수 시각을 함께 대조합니다.

```powershell
node tools/build-dots.mjs
node editions/dots/connect-film.mjs "$src" "$out" video r9b
node editions/dots/connect-review-r9.mjs "$out" "$r8"
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-14-24-R9B.html"
```

## R9 · 74.8초 · Every dot says hello.

이벤트판의 **▶ Connect the Dots R9** 버튼, `#r9`, `?mode=3d&studio=r9` 또는 **Connect-01-14-24-R9.html**로 엽니다. 이전 연출 R8부터 R1까지는 옆의 버전 버튼으로 재생합니다.

30fps, 2,244프레임, 15테이크입니다. 시간 표기의 마지막 두 자리는 프레임입니다. [시간 변환](connect/r9/program.js)은 R9 프레임을 R8의 실수 시각에 대응시킵니다. 타임라인의 카메라 키 간격과 효과 시각을 함께 늘리고, 교통은 같은 속도 곡선을 따라 경과 시간을 적분합니다.

| R9 번호 | R8 번호 | 연출 |
|---|---|---|
| N0000–0029 | 첫 프레임 고정 | 검정 화면 1초 |
| N0030–0089 | 첫 프레임 고정 | 2초 동안 도시를 드러내는 디졸브 |
| N0090–0946 | N0000–0856 | 기존 연출 1배속 |
| N0947–0977 | N0857–0863 | 30개 시간 간격 동안 0.2배속으로 접근하고 N0977부터 1배속으로 복귀 |
| N0977–2243 | N0863–2129 | R8 프레임 번호에 114를 더하면 R9 번호 |

옥상에서 6마리가 [머리로 별을 튕기는 동작](connect/r9/heading.js)은 접촉 순간의 변형된 메시 위에서 시작합니다. 포물선을 따라 움직이는 빛은 접촉 때 수직 속도의 부호가 바뀝니다. N1964부터 [은하수](connect/r9/sky.js)가 보이고, LED 안 펠리페는 단체사진과 윙크에서 같은 크기를 유지합니다. N2141에 원이 닫힌 뒤 [밖으로 나온 빛](connect/r9/escape.js)이 N2154에 워드마크의 시작점에 도착합니다. N2190부터 마지막 54프레임은 고정합니다.

USD는 카메라, 닷츠 208마리, 분출용 97마리, 별 궤적 및 상공 기준점의 시간 변화를 기록합니다. 디졸브와 은하수, LED 안 단체사진, 윙크, 마스크와 회사명은 HTML 및 영상에서 확인합니다.

```powershell
node tools/build-dots.mjs
# $src는 이벤트판 dist 상위 폴더, $out은 R9 출력 폴더, $r8은 R8 샘플이 있는 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r9
node editions/dots/connect-review-r9.mjs "$out" "$r8"
node editions/dots/connect-film.mjs "$src" "$out" jpg r9
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-14-24-R9.html"
```

## 71초 수정본 R8 · Every dot says hello.

이벤트판 연출 창의 **▶ Connect the Dots R8** 버튼 또는 `#r8`, `?mode=3d&studio=r8`로 시작합니다. 독립 실행본 이름은 **Connect-01-11-R8.html**입니다. R7부터 R1까지는 옆의 버전 버튼으로 재생합니다.

16:9, 30fps, 2,130프레임, 15테이크입니다. [마지막 테이크](connect/r8/program.js)에 150프레임을 더해 N1850–2129로 늘렸습니다. 기존 카메라의 마지막 자세를 유지하며 [전광판 안의 닷츠](connect/r8/cast.js)가 관객 앞으로 다가옵니다. [아이리스](connect/r8/iris.js)는 캐릭터의 눈을 카메라에 투영한 좌표를 따라갑니다. [워드마크](connect/r8/signature.js)는 기존 벡터 경로를 사용합니다.

| R8 프레임 | 연출 |
|---|---|
| N1850–1893 | 별로 이뤄진 심볼을 전광판으로 옮기고 두 줄의 문구를 엽니다. |
| N1894–1979 | 여섯 마리가 서로 다른 높이에서 화면 앞으로 모입니다. 일민에서 나온 빛이 N1950 마침표가 됩니다. |
| N1980–2003 | 마침표의 잔광이 펠리페를 향합니다. 도시 화면 외곽에서 검정 아이리스가 닫히기 시작합니다. |
| N2004–2018 | 화면 오른쪽 눈만 감았다 뜨면서 눈꼬리에서 빛과 별가루를 보냅니다. |
| N2019–2039 | 빛 한 점으로 원이 닫힙니다. N2028–2039는 0.4초 암전입니다. |
| N2040–2075 | 검은 바탕을 가로지르는 별이 OpenAI 사명을 드러냅니다. |
| N2076–2129 | 흰색 워드마크를 1.8초간 고정합니다. |

카메라와 거리의 닷츠, 상공 기준점, 일민에서 마침표로 향하는 별은 USD에서도 확인할 수 있습니다. 마지막 LED 안의 단체사진과 윙크, 화면 전체에 적용되는 아이리스와 워드마크는 HTML과 렌더 영상에 포함됩니다.

```powershell
node tools/build-dots.mjs
# $src는 이벤트판 dist 상위 폴더, $out은 R8 출력 폴더, $r7은 R7 샘플이 있는 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r8
node editions/dots/connect-review-r8.mjs "$out" "$r7"
node editions/dots/connect-film.mjs "$src" "$out" jpg r8
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-11-R8.html"
```

## 66초 수정본 R7

이벤트판 연출 창의 **▶ Connect the Dots R7**이나 `#r7`, `?mode=3d&studio=r7`로 시작합니다. 독립 실행본 이름은 **Connect-01-06-R7.html**입니다. 이전 R6부터 R1까지는 연출 창에서 개별 재생할 수 있습니다.

16:9, 30fps, 1,980프레임, 15테이크입니다. [편집 시간](connect/r7/program.js)에서 T13만 39프레임에서 99프레임으로 늘렸습니다. N1407까지 R6와 같은 번호를 쓰고 N1505 이후 R7 번호에서 60을 빼면 R6와 대응합니다. 서울 시각의 마지막 전환도 N1506으로 옮깁니다.

| R7 프레임 | 연출 |
|---|---|
| N831–1086 | [분출과 교감](connect/r7/sparks.js)에 첫 전광판 별의 회절광을 사용합니다. 할머니의 손이 닿을 때 별을 줄이고 기존 하트로 연결합니다. |
| N1407–1505 | [옥상 릴레이](connect/r7/roof.js)에서 15프레임 간격으로 한 마리씩 반응합니다. 각각 별 6개, 클로버 7개, 하트 6개, 번개 5개, 음표 8개, 해 7개를 띄웁니다. |
| N1506–1557 | [동상](connect/r7/bronze.js)이 원본 기립 자세에서 손을 펴는 자세로 옮겨 갑니다. 칼과 오른손은 고정합니다. |
| N1715–1759 | [상공의 별](connect/r7/sky.js)이 6의 중심을 축으로 3.4° 회전하며 움직입니다. |
| N1805–1849 | 입자로만 OpenAI 심볼을 유지합니다. |
| N1850–1864 | 전광판으로 넘어가며 입자가 인쇄된 심볼로 바뀝니다. N1950에는 일민에서 출발한 빛이 마침표가 됩니다. |

기존 GLB의 본체·칼·텍스처는 유지합니다. [동상용 보정 자료](connect/r7/bronze.json)는 제작 시 원본 두 GLB와 해시를 대조한 뒤 생성했습니다. 필요할 때만 `node architecture/tools/connect-bronze.mjs <StatuePose 폴더> <새 JSON 경로>`로 재생성하고, 배포에는 원본 작업 파일이 필요하지 않습니다. USD는 닷츠와 눈, 카메라, 상공 기준점, 신호 및 별의 궤적을 담습니다. 추가한 `/Connect/RoofLight`는 옥상 릴레이의 별입니다. 동상과 시민의 변형, 이모티콘 및 발광은 HTML과 영상에서 확인합니다.

```powershell
node tools/build-dots.mjs
# $src는 이벤트판 dist 상위 폴더, $out은 R7 출력 폴더, $r6는 R6 샘플이 있는 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r7
node editions/dots/connect-review-r7.mjs "$out" "$r6"
node editions/dots/connect-film.mjs "$src" "$out" jpg r7
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-06-R7.html"
```

## 64초 수정본 R6

이벤트판 연출 창에서 **▶ Connect the Dots R6**를 선택합니다. `#r6`, `?mode=3d&studio=r6` 또는 독립 실행본 **Connect-01-04-R6.html**도 같은 연출을 엽니다. R5부터 R1까지는 옆에 있는 버전 버튼으로 재생합니다.

16:9, 30fps, N0000–1919, 15테이크입니다. 동상 화면에만 30프레임을 더했습니다. [시각 변환](connect/r6/timing.js)은 R6의 전역 프레임을 R5 효과 시각으로 되돌려 계산합니다. 손에 닿기 전 카메라와 별은 서로 다른 속도로 감속합니다. N1497 이후 R5의 프레임 번호에 30을 더하면 같은 동작을 찾을 수 있습니다.

| R6 프레임 | 연출 |
|---|---|
| N44, 134, 180 | 세 LED에 이어지는 원형 파동, 0.78m의 느린 부양 뒤 일민으로 가속 |
| N545–745 | 일민과 LUUX가 같은 별의 흐름을 공유하고 일부 별이 6의 획에 합류 |
| N831–1109 | 분출과 비행의 [별가루](connect/r6/stardust.js), 착지 예고, 펠리페의 하트 |
| N1155–1253 | [응원하는 시민](connect/r6/gesture.js)의 몸과 팔 방향 조정, 기존 양손 셀카 |
| N1396–1445 | 수직 토스 후 옥상 여섯 마리 첫 등장과 동아일보 순차 점등 |
| N1446–1497 | [손 위의 빛](connect/r6/palm.js)이 펠리페 옆에서 잠시 머문 뒤 도착 |
| N1547–1789 | [상공 카메라](connect/r6/program.js)가 R5보다 18° 더 회전하고 N1655–1699에 6을 유지 |
| N1790–1919 | 1080p 기준 오른쪽 34px으로 구도 이동. [일민의 빛](connect/r6/ending.js)이 LUUX에 합류하고 N1890에 마침표 점등 |

USD에는 카메라의 가로·세로 렌즈 이동과 옥상 출연 시점을 기록합니다. `/Connect/HandLight`, `/Connect/ReturnLight`는 각각 동상 손과 엔딩의 별 위치입니다. 조명과 재질, 별가루, 하트와 시민의 표정은 실시간 실행본 및 렌더 영상에서 확인합니다.

```powershell
node tools/build-dots.mjs
# $src는 이벤트판 dist 상위 폴더, $out은 R6 출력 폴더, $r5는 R5 샘플이 있는 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r6
node editions/dots/connect-review-r6.mjs "$out" "$r5"
node editions/dots/connect-film.mjs "$src" "$out" jpg r6
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-04-R6.html"
```

## 63초 수정본 R5

PC에서 **Connect-01-03-R5.html**을 그대로 열거나 이벤트판의 `#r5`, `?mode=3d&studio=r5`, 연출 창의 **▶ Connect the Dots R5**로 재생합니다. R4부터 R1까지는 옆의 버전 버튼으로 불러옵니다. 편집용 JSON은 R5를 지원하는 실행본에서 엽니다.

R4와 같은 16:9, 30fps, N0000–1889, 15테이크입니다. 낮밤, 교통, 전체 컷 위치, 할머니와의 교감은 R4와 같습니다. [카메라](connect/r5/program.js)는 기존 [편집 시간](connect/r4/timing.js)을 사용합니다. 관객의 시선과 발사 동작은 서로 다른 시간 곡선을 따릅니다.

| 출력 N | 시사 내용 |
|---|---|
| 139–251, 379–465 | 두 번째 파동 직후 천천히 부양해 접근합니다. 일민에서 힘을 모은 뒤 N426에 빛을 던집니다. |
| 545–745 | 배경 별이 계속 흘러나옵니다. N678부터 숫자를 만들 별이 퍼져 잠시 정지하고, N703부터 모여 N745에 6을 완성합니다. |
| 831–975 | 분출의 별가루를 넓히고 N885→886을 파란 볼로 이었습니다. [추적 카메라](connect/r5/Chase.json) 앞을 가리던 두 닷츠와 꼬리의 경로도 옮겼습니다. |
| 1155–1253 | 헤드폰의 위쪽 여백을 확보하고 [셀카](connect/r5/selfie.js)에서 두 손과 플래시를 폰에 맞춥니다. |
| 1388–1445 | 헤드폰이 힘을 모아 빛을 던집니다. [옥상](connect/r5/roof.js)에서 아래쪽부터 빛이 올라와 동·아·일·보가 N1419부터 세 프레임 간격으로 켜집니다. |
| 1518–1759 | [상공](connect/r5/Rise.json)에서 반시계방향으로 더 돌며 상승합니다. [별 208개](connect/r5/dust.js)가 N1625–1669에 6을 유지하고 매듭으로 바뀝니다. |
| 1760–1889 | 전광판을 바라보면서 Front Sweet Spot 기준 1.5° 회전해 물러납니다. N1860 마침표, N1869부터 마지막 21프레임은 카메라를 고정합니다. |

아래 검증 명령은 R4 출력 폴더에 원본 `samples.json`이 있을 때 사용합니다. USD에는 카메라와 닷츠, 분출, 토스, 일민의 신호와 상공 기준점이 들어갑니다. 건물과 글자 점등, 시민의 손 리그, LED와 렌즈 효과는 HTML이나 영상으로 확인합니다.

```powershell
node tools/build-dots.mjs
# $src는 이벤트판 dist 상위 폴더, $out은 새 R5 출력 폴더, $r4는 R4 기록 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r5
node editions/dots/connect-review-r5.mjs "$out" "$r4"
node editions/dots/connect-film.mjs "$src" "$out" jpg r5
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-03-R5.html"
```

## 63초 수정본 R4

PC에서 **Connect-01-03-R4.html**을 열거나 이벤트판의 `#r4`, `?mode=3d&studio=r4` 또는 연출 창 **▶ Connect the Dots R4**를 선택합니다. 옆의 R3, R2, R1은 이전 버전입니다. R4는 16:9, 30fps, 1,890프레임, 15테이크입니다.

구성 파일은 [편집 시간](connect/r4/timing.js), [카메라와 컷](connect/r4/program.js), [전용 분출 인스턴스](connect/r4/burst.js), [상공의 6과 매듭](connect/r4/astral.js)입니다. N은 출력 프레임, M은 R3 프레임입니다. R4의 `connectOffset` 원점은 N825입니다.

| 출력 N | 시사 내용 |
|---|---|
| 44, 134 | 전광판 안에서만 첫 파동. 3초 후 하늘까지 두 번째 파동 |
| 545–744 | M510에서 M584까지 일정한 각속도로 회전 |
| 745–830 | M584의 각도 유지, 중심별로 전진 |
| 831–885 | 직선 분출과 돌리 아웃, 마지막으로 펠리페가 렌즈를 덮음 |
| 886–933 | 실제 거리의 닷츠로 전환, 펠리페를 추적하며 후퇴 |
| 934–1624 | M814부터 기존 교감, 토스, 북향 동상과 나선 상승 |
| 1625–1669 | 45프레임 동안 별들이 6을 유지 |
| 1670–1714 | 같은 별들이 매듭으로 이동 |
| 1715–1889 | M1505부터 원래의 심볼 마감과 마지막 LED 엔딩 |

R4 실행본에서 편집 JSON을 불러옵니다. USD에서는 97마리의 연출용 인스턴스가 `/Connect/Burst` 아래 N831–885 동안만 보이고, 기존 방문객의 궤적은 `/Connect/Dots`에 남습니다. 상공의 별은 `/Connect/Constellation` 기준점 208개로 전달합니다.

```powershell
node tools/build-dots.mjs
# $src는 빌드한 이벤트판 dist 상위 폴더, $out은 새 출력 폴더, $r3는 R3 기록 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r4
node editions/dots/connect-review-r4.mjs "$out" "$r3"
node editions/dots/connect-film.mjs "$src" "$out" jpg r4
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-01-03-R4.html"
```

## 56초 수정본 R3

이벤트판에서 **Connect-00-56-R3.html**을 열거나 웹에서 `#r3` 또는 `?mode=3d&studio=r3`을 사용합니다. 연출 창의 **▶ Connect the Dots R3**는 16테이크, 1,680프레임의 수정본입니다. **R2**와 **R1**은 각각 18테이크와 27테이크의 50초 버전을 시작합니다. 재생을 종료하면 직전 작업으로 돌아갑니다. 편집하려면 먼저 작업 중인 프로젝트를 저장한 뒤 **연출에서 열기**를 선택합니다.

| 출력 프레임 M | 내용 |
|---|---|
| 0–119 | 횡단보도에서 일민·LUUX·K-VISION을 잇는 두 번의 파동 |
| 120–469 | R2의 0–349 구간과 동일한 카메라로 일민에서 빛을 던지는 장면 |
| 470–789 | 전경 후퇴와 회전, 별의 확산과 정지, 6의 자전과 정면 발사 |
| 790–989 | 기존 비행과 추적, 손을 볼에 남기는 인사 |
| 990–1186 | 장소 전환에 맞춰 시각이 바뀌는 네 번의 만남 |
| 1187–1286 | 오픈스튜디오의 네 마리가 별을 주고받는 100프레임 |
| 1287–1325 | 옥상의 점프 |
| 1326–1549 | 북향으로 배치한 동상에서 LUUX를 향해 상승해 매듭으로 수렴 |
| 1550–1679 | 두 전광판의 엔딩과 M1650의 마침표 |

[마스터 시간표](connect/r3/timing.js)가 출력 프레임을 이전 연출의 동작 시각으로 바꿉니다. `cue`가 `r3`인 테이크에서 `connectOffset`의 원점은 M750입니다. 절대 시각은 30fps 기준입니다. `sunStep`은 일조 키 사이에서 직전 값을 유지합니다. 교통의 `trafficOrigin`은 57.5초입니다. 동상은 R3에서만 북향으로 고정됩니다.

```powershell
node tools/build-dots.mjs
# $src는 빌드가 출력한 dist의 상위 폴더, $out은 새 R3 폴더, $r2는 기존 R2 폴더입니다.
node editions/dots/connect-film.mjs "$src" "$out" video r3
node editions/dots/connect-review-r3.mjs "$out" "$r2"
node editions/dots/connect-film.mjs "$src" "$out" jpg r3
Copy-Item -LiteralPath "$src/LUUX_Studio.html" -Destination "$out/Connect-00-56-R3.html"
```

검증기는 카메라와 교감 컷, 프레임별 서울 시각, 발사 순서, 네 번의 수신, 나선 상승과 심볼을 확인합니다. 두 번째 인수로 R2 출력 폴더를 주면 보존한 구간의 카메라를 직접 비교합니다. USD에는 새 토스 별의 위치와 표시 구간을 `/Connect/Toss`에 기록합니다. 영상과 조명 효과가 필요한 합성은 4K 시퀀스를 사용합니다.

## 50초 버전의 구성

이벤트판 Signage Studio용 50초짜리 가상 연출입니다. 16:9, 30fps, 무음입니다. 0–12초의 일민미술관 오프닝, 12–21초의 별자리, 21–26초의 발사, 26–34초의 교감 몽타주와 34–39초의 세 장소 특별 연출, 39–45초의 클라이맥스와 45–50초의 엔딩을 각각 재생하거나 이어서 편집할 수 있습니다.

## 50초 수정본 R2

**Connect-00-50-R2.html**을 열거나 웹에서 `#revision`을 사용하면 18테이크, 1,500프레임의 수정본이 시작됩니다. R3 연출 창에서는 **R2**를 선택합니다. 옆의 **R1**은 27테이크 초판입니다. 각 버전에서 연출 편집기로 불러오거나 취소할 수 있습니다. 이전 HTML과 JSON은 보존해 두세요.

- `#landing` 또는 `Connect-23-29-R2.html`로 본편 R690–869를 확인합니다. 6초 버전은 `trafficOrigin`으로 교통 시작 시간을 23초에 맞춥니다.
- [시간표](connect/revision/timing.js)가 출력 프레임 R과 원본 동작 시각을 대응시킵니다. `cue`가 `revision`인 테이크의 `connectOffset`은 R630 기준의 초입니다. `#film50`과 기존 개별 프리셋은 원래 시간표를 유지합니다.
- [마스터 조립](connect/revision/program.js), [원테이크와 추적](connect/revision/Flight.json), [양손 접촉](connect/revision/welcome.js), [별빛](connect/revision/relay.js), [도시 점등](connect/revision/dust.js), [외곽 배경](connect/revision/extension.js)을 따로 수정할 수 있습니다.
- 원테이크는 R0–689입니다. 손에 안착하는 프레임은 R822, 쓰다듬기는 R828, 교감 몽타주는 R870, 오픈스튜디오는 R1067, 옥상은 R1107, 동상은 R1146, 도시 점등은 R1194, 엔딩은 R1350, 마침표는 R1470입니다.
- 아래 명령에서 `$src`는 새로 빌드한 이벤트판의 dist 상위 디렉터리입니다. `$out`은 초판과 다른 새 디렉터리로 정합니다. 검증기는 두 차례의 video 출력에 함께 기록되는 samples.json을 읽습니다.

```powershell
node editions/dots/connect-film.mjs "$src" "$out" video revision
node editions/dots/connect-film.mjs "$src" "$out/23-29" video landing
node editions/dots/connect-review.mjs "$out"
node editions/dots/connect-film.mjs "$src" "$out" jpg revision
```

USD에는 카메라와 닷츠의 몸·눈, 첫 신호와 심볼을 만드는 208개 기준점이 들어갑니다. 할머니의 손, 보조별, 반짝임, 도시, 두 전광판은 실시간 실행본과 렌더 영상에서 확인합니다.

## 초판 재생과 편집

- 전용 HTML은 `Connect-00-50.html`로 열면 50초 전체를, `Connect-45-50.html`로 열면 엔딩만 재생합니다. `Connect-00-45.html`은 45초를, `Connect-39-45.html`로 열면 마지막 6초를 재생합니다. `Connect-00-39.html`은 39초를, `Connect-34-39.html`로 열면 특별 연출만 재생합니다. `Connect-00-34.html`은 기존 34초를, `Connect-26-34.html`로 열면 몽타주를 재생합니다. `Connect-00-26.html`은 26초, `Connect-12-26.html`은 뒤의 14초만 재생합니다. 기존 `Connect-the-Dots.html`은 5초 발사만 재생합니다. 웹 빌드는 `?mode=3d&studio=film50` 또는 `#film50`으로 50초 연결본을 시작합니다. `#finale`는 엔딩 5초, `#film45`는 기존 45초 연결본입니다. `#climax`는 6초 클라이맥스, `#mainfilm`은 기존 39초 연결본입니다. `#landmarks`는 5초 특별 연출, `#story`는 34초 연결본입니다. `#montage`는 8초 몽타주, `#complete`는 기존 26초를 재생합니다. `#first`는 오프닝만, `#ignition`은 12–26초를 시작합니다. `#birth`는 별자리만, `#connect`는 발사만 재생합니다. 일반 주소와 기존 40초 시연은 그대로입니다.
- 연출 창의 **R1**으로도 시작할 수 있습니다. Space로 일시정지하고 좌우 키로 한 프레임씩 확인합니다. 시연을 종료하면 이전 작업으로 돌아갑니다.
- **연출에서 열기**는 기존 카메라 프로젝트를 대체하므로 작업 중인 테이크는 JSON으로 먼저 보관합니다. [기본 키](connect/Connect-the-Dots.json)와 내보낸 JSON은 이 기능을 포함한 이벤트판에서 사용합니다.
- 타임라인에서 카메라 위치·타깃·화각, 일조와 교통을 조정할 수 있습니다. **영상 출력 → 타임라인 전체**로 내보냅니다. 개별 닷츠의 궤적은 현재 코드에서 결정합니다.
- 전체 필름에 결합할 때는 0f부터 [오프닝](connect/First-Light.json)의 다섯 테이크, [별자리](connect/Ignition.json)의 네 테이크와 [비행](connect/Connect-the-Dots.json)의 세 테이크, [교감 몽타주](connect/Encounters.json)의 다섯 테이크, [특별 연출](connect/Landmarks.json)의 네 테이크, [클라이맥스](connect/Constellation.json)의 네 테이크와 [엔딩](connect/Finale.json) 두 테이크를 연속 배치합니다. 테이크의 `cue`는 `connect`이고 `connectOffset`은 비행 시작을 기준으로 한 초 단위 시간입니다. 오프닝은 −21, 별자리는 −9에서 시작하고 발사는 0, 몽타주는 5, 특별 연출은 13, 클라이맥스는 18, 엔딩은 24에서 시작합니다. 30fps를 유지하고 일조·교통 키도 해당 구간에 맞춰 주세요.

| 마스터 프레임 | 컷 |
|---|---|
| 0–95 | 일민미술관에 별 하나가 떠오르고 펠리페가 눈을 뜸 |
| 96–194 | 새로운 빛이 베레모 주변을 돌고 펠리페가 빛을 따라감 |
| 195–230 | 몸을 낮추며 반동 준비 |
| 231–326 | 두 건물 사이를 포물선으로 통과 |
| 327–359 | LUUX의 표면에 빛이 닿고 별이 펼쳐짐 |
| 360–419 | LUUX의 은하수와 별빛 |
| 420–500 | 수평 별무리가 곡선을 그리며 모이는 장면 |
| 501–581 | 나선형 숫자 6이 선명해지는 장면 |
| 582–629 | 하나의 별로 수렴 |
| 630–689 | LUUX 한 점에서 192마리 발사 |
| 690–735 | 파란 베레모 닷츠 추적 |
| 736–779 | 광화문광장 하이파이브 |
| 780–797 | 펠리페가 하이파이브를 마치며 눈을 깜빡임 |
| 798–851 | 청계천에서 손을 흔드는 시민과 토드 |
| 852–905 | 팝업 입구에서 헤드폰 닷츠와 박자 맞추기 |
| 906–962 | 휴대폰 옆에서 셀카 구도로 뛰어드는 선글라스 닷츠 |
| 963–1019 | 손 위에서 떠오르는 하트 닷츠와 작은 하트들 |
| 1020–1024 | 손바닥 위 하트 닷츠의 동작을 이어받는 전환 |
| 1025–1070 | 오픈스튜디오 유리벽 앞에서 앵커와 하트 닷츠가 인사 |
| 1071–1115 | 동아미디어센터 옥상에서 빛을 따라 여섯 마리가 차례로 점프 |
| 1116–1169 | 광화문광장 동상 손 위에서 빛이 별로 퍼지는 장면 |
| 1170–1191 | 광화문광장 네 닷츠에서 첫 연결 시작 |
| 1192–1265 | 광장 뒤편에서 서울 도심을 바라보며 상승 |
| 1266–1310 | 각 닷츠의 빛이 도시 위의 심볼로 모이는 장면 |
| 1311–1349 | 흰색 OpenAI 심볼 완성 |
| 1350–1369 | 상공의 심볼을 유지하며 도시의 불빛을 줄이는 전환 |
| 1370–1499 | LUUX의 심볼에서 두 전광판이 보이는 야경으로 후퇴 |

## 장면 구성

- `finale.js`의 마지막 컷은 전광판 곡면을 창으로 사용합니다. 도시 카메라를 복사한 가상 공간에 같은 닷츠 모델 여섯 종류와 심볼, 문구를 배치합니다. 이 화면과 별개로 일민미술관에는 프로젝트에 보관된 OpenAI 벡터 워드마크가 나타납니다. 오프닝의 별빛이 마침표에 도착하는 순간을 49초에 맞췄습니다.
- 마지막 장면의 화면 안 캐릭터와 타이포그래피는 웹 연출이며 별도의 USD 개체로 추가되지 않습니다. 45초 이후 전환에서 상공의 빛은 꺼지고 각 점의 직경은 0이 됩니다.


- `constellation.js`가 닷츠의 위치에서 208개의 빛을 생성합니다. 가까운 점들로 연결망을 구성하고 도심 상공에서 각 빛이 서로 다른 목적지에 도착합니다. `blossom.json`은 프로젝트의 `OAI_OpenAI-Blossom_Black.svg`에서 추출한 원본 경로와 내부 표본입니다. 심볼은 마지막 카메라를 향한 3D 평면에 놓여 있어 카메라를 바꾸면 투영된 형태도 바뀝니다.
- 50초 전체본과 클라이맥스의 USDA에서 `/Connect/Constellation`은 208개의 점으로 내보냅니다. 닷츠의 ID에 따라 위치, 직경, 색과 불투명도를 편집할 수 있습니다. 빛의 궤적과 최종 심볼의 채움은 웹에서 계산합니다.


- `landmarks.js`가 오픈스튜디오 6마리, 옥상 6마리, 광장 4마리의 동작과 연결광을 담당합니다. 이순신 장군 동상은 기존 이벤트판의 포즈를 유지합니다. 34초부터 서울 시각이 점차 20시 10분 무렵까지 진행됩니다. 이전 구간의 일조와 초기 동작을 유지합니다.
- 전체본과 특별 연출 단독본의 USD에는 16마리를 별도 인스턴스로 담습니다. `/Connect/Dots` 아래 OpenStudio_, Rooftop_, Admiral_ 이름으로 구분합니다. 이동하는 빛과 입자, 건물, 동상은 실시간 렌더에만 표시됩니다.

- `montage.js`의 다섯 주인공은 45, 287, 173, 215, 143번입니다. 26초 경계의 카메라는 이전 키를 이어받습니다. 셀카를 찍는 인물의 팔과 휴대폰 세 부품은 같은 팔꿈치 회전을 씁니다. `hand-rigs.json`은 셀카와 손바닥 동작의 관절 가중치입니다.
- `portrait.js`는 몽타주에서 카메라 타깃까지의 거리와 깊이 버퍼로 배경을 흐립니다. 26초부터 서서히 적용하며 지원하지 않는 환경에서는 기본 렌더로 돌아갑니다. 화면 속 음표와 플래시는 시각 효과이며 소리는 없습니다.

- `prologue.js`에서 45번 펠리페의 몸과 눈, 일민미술관의 밤하늘, 빛과 입자 궤적을 계산합니다. 점은 7.68초에 떠나 10.92초에 `STAR_ORIGIN`에 닿습니다. LUUX 화면은 중심에서부터 밝아지며 12초에 기존 ASTRA 화면과 이어집니다.

- `stars.js`가 별 37,500개의 입체 위치와 빛을 시각별로 계산합니다. 밝은 중심과 최초 발사 위치는 `routes.js`의 `STAR_ORIGIN`을 공유합니다. 이 값은 Donga의 LUUX 평면 UV (0.561, 0.5)에 해당하는 곡면상의 월드 좌표입니다. 매체 메시를 교체할 경우 해당 UV에서 삼각형 좌표를 다시 보간하세요.
- `spread.json`은 초반 방향만 바꾸도록 선택한 109개 경로의 시드입니다. 기존 버전의 최종 도착점과 발사 이후 카메라 키는 유지합니다.
- 기존 6종 192마리의 고유 ID가 최종 수신자와 연결됩니다. 랜드마크 닷츠는 기존 위치를 유지합니다. 직접 교감하는 96명 중 24명은 손과 고개를 움직이고, 그 외 72명과 스마트폰 사용자 96명은 고개로 반응합니다.
- `routes.js`는 거리별 중간점, 가속과 감속, 크기 변화를 담당하고 `variants.json`은 출발 시각과 경로를 재선택한 108명의 값을 보관합니다. 기하학적 근사치로 경로를 선별했습니다. 건물과 나무를 포함한 전체 삼각형에 대한 무충돌 보장은 없습니다. 일민미술관 벽과 겹치던 78·79번은 시퀀스에서만 사람과 닷츠를 함께 보도 방향으로 보정합니다.
- `panels.js`가 일민미술관 전광판, `swarm.js`가 실시간 인스턴스 변환·발광 궤적·접촉광, `greetings.js`와 `greetings-rigs.json`이 손과 머리 움직임을 담당합니다.
- LED 영상은 이번 샷 안에서 실시간 계산됩니다. 실제 매체 송출용 전개도 파일은 별도로 제작해야 합니다.

## 재출력

저장소 루트에서 기존 개발 의존성 및 Chrome으로 실행합니다. 출력에는 비어 있는 별도 폴더를 지정합니다.

```powershell
node tools/build-dots.mjs
# 위 명령이 출력한 dist의 부모 경로를 $src로 지정합니다.
node editions/dots/connect-film.mjs "$src" "$out" video film50
node editions/dots/connect-film.mjs "$src" "$out" jpg film50
```

`video`는 편집기의 1920×1080 MP4 출력 시점에 실제 월드 행렬을 기록하고 [USD 변환기](../../architecture/tools/connect-usd-usage.md)를 호출합니다. `jpg`는 동일한 시간에 3840×2160 JPG를 생성합니다. `film50`은 1,500프레임, `finale`는 150프레임, `film45`는 1,350프레임, `climax`는 180프레임, `mainfilm`은 1,170프레임, `landmarks`는 150프레임, `story`는 1,020프레임, `montage`는 240프레임, `complete`는 780프레임, `first`는 360프레임, `ignition`은 420프레임, `birth`는 270프레임, `connect`는 150프레임입니다. 각 버전별로 다른 출력 폴더를 지정하세요. 연결본은 Fusion에서 CTD_0000.jpg부터 시퀀스로 읽고 프로젝트를 30fps로 맞춥니다.

USD는 기본 192마리와 특별 연출의 추가 16마리의 메시·색상·눈과 추적 카메라용입니다. 오프닝이 있는 경우 `/Connect/Signal`에 빛의 위치·크기·가시성도 저장합니다. 16:9로 설정하고 /Connect/Camera를 사용합니다. 도로, 시민의 자세, 휴대폰, 배경 흐림, 전광판, 조명과 궤적은 Signage Studio의 전체 씬 또는 4K 시퀀스에서 확인합니다. USD를 스튜디오에서 직접 재생하는 방식이 아니라 같은 출력을 샘플링해 전달하는 단방향 변환입니다.
