# 청계천로 1 · Three.js 도시 모형

동아미디어센터와 일민미술관을 중심으로 서울 종로구 청계천로 1의 반경 200 m를 재구성했습니다. 기존 프리비즈 모델은 크기 확인에만 사용했습니다. 배포 모델의 형상과 UV는 사진과 공개 도면을 참고해 새로 작성한 Three.js 코드로 만듭니다. 현장 사진을 외벽에 투영하지 않았습니다.

## 바로 열기

**`Cheonggye_200m.html`** 을 Chrome이나 Edge에서 엽니다. 네트워크 연결이나 서버가 필요 없습니다. 웹에 게시하려면 **`Seoul200_Web.zip`** 을 풀고 내용물 전체를 같은 경로 구조로 올립니다. 배포용 `dist/index.html`은 HTTP 또는 HTTPS로 열어야 합니다.

| 용도 | 파일 |
| --- | --- |
| 오프라인 3D 뷰어 | `Cheonggye_200m.html` (약 47.3 MB) |
| 정적 호스팅 | `dist/` 또는 `Seoul200_Web.zip` |
| 기존 사이트에 넣는 예제 | `dist/example.html`, `dist/seoul200.js` |
| 두 건물 통합 | `models/Landmarks.glb` (약 61.7 MB) |
| 동아미디어센터 단독 | `models/Donga.glb` (약 38.0 MB) |
| 일민미술관 단독 | `models/Ilmin.glb` (약 24.1 MB) |
| 전체 지구, 편집용 | `models/Cheonggye_200m.glb` (약 210.7 MB) |
| 주간·야간·상세 렌더 16장 | `previews/`의 3,840 × 2,400 JPG |
| 코드와 재생성 데이터 | `Seoul200_Source.zip` |
| 모델과 배포 파일 검사 | `checks/summary.json`, `checks/validation.json`, `checks/placement.json` |

이 표는 전체 작업 폴더를 기준으로 합니다. 소스 압축본에는 개발에 필요한 파일과 웹용 모델이 들어 있습니다. 웹 배포 ZIP에는 정적 사이트 운영에 필요한 파일만 들어 있습니다.

## 조작과 외관 확인

- 왼쪽 드래그로 회전하고 오른쪽 드래그로 이동합니다. 휠로 확대하고 원하는 부위를 더블클릭하면 그곳으로 회전 중심이 이동합니다. 터치 화면에서는 한 손가락으로 회전하고 두 손가락으로 이동하거나 확대합니다.
- 아래 카메라 7개로 전경·미디어센터·미술관·광장·청계천·모전교·조감도를 볼 수 있습니다. **상세 시점**에는 커튼월, 미술관 입구, 옥상, 광화문 사거리, 수직 조감도가 있습니다.
- **레이어 → 두 건물만 보기**로 주변 맥락을 숨길 수 있습니다. **전광판과 지지 구조**를 끄면 가려진 외벽이 보입니다. 이 상태는 외벽 검토용입니다. 과거 특정 시점의 철거 전 입면을 복원한 기록이 아닙니다.
- **두 건물 백색 모형**으로 부재의 돌출·함몰을 살펴볼 수 있습니다. **전체 표시**는 모든 레이어와 기본 재질을 복구합니다.
- **반경 200 m 표시**는 수평 기준선을 모형 위에 겹쳐 그립니다. 건물이 경계를 가려도 범위를 읽을 수 있습니다.
- **전광판**에서 각각 이미지 또는 음소거 반복 영상을 적용합니다. 브라우저가 지원하는 JPG, PNG, WebP, AVIF, MP4, WebM을 사용합니다. 파일을 서버로 올리지 않으며 새로 고치면 예시 화면으로 돌아갑니다.
- 카메라 아이콘은 긴 변이 최대 3,840 px인 PNG를 저장합니다. 메뉴는 제외하고 지도 출처를 포함합니다.
- 단축키는 `1`~`7` 시점, `R` 현재 시점 복귀, `H` 메뉴, `D` 주야간, `L` 레이어, `M` 전광판, `P` 저장, `F` 전체 화면, `I` 정보, `Esc` 패널 닫기입니다.

## 기존 사이트에 삽입

아래 예시는 배포 ZIP을 사이트의 `/seoul200/` 아래에 푼 경우입니다. 전용 서버 프로그램이나 외부 API 키는 사용하지 않습니다. 스크립트와 폰트, 모델을 모두 같은 도메인에서 제공합니다.

### iframe

```html
<iframe
  title="청계천로 1의 3D 모형"
  src="/seoul200/index.html?view=front"
  style="display:block;width:100%;height:75vh;min-height:420px;border:0"
  allow="fullscreen"
  loading="lazy">
</iframe>
```

| 매개변수 | 동작 |
| --- | --- |
| `?view=front` | 첫 시점 지정. `tower`, `museum`, `plaza`, `creek`, `bridge`, `city`, `detail`, `gallery`, `roof`, `north`, `map`도 가능 |
| `?embed=1&view=museum` | 메뉴를 숨긴 상태로 미술관에서 시작. 회전·이동·확대는 가능 |
| `?ui=0` | 메뉴를 접고 표시 버튼만 유지 |
| `?night=1&view=front` | 야경으로 시작 |
| `?radius=1&view=map` | 수직 조감도에서 반경 표시 |
| `?hide=Traffic,Planting` | 차량과 수목을 숨기고 시작 |
| `?white=1&boards=0` | 전광판과 지지 구조를 숨기고 두 건물을 백색으로 표시 |
| `?water=0` | 수면 효과의 시간 변화 정지 |

### JS 모듈

`dist/example.html`은 실행 가능한 예제입니다. `seoul200.js`에는 필요한 Three.js 코드가 들어 있습니다. 삽입하는 요소의 높이는 0보다 크게 지정합니다.

```html
<div id="city" style="width:100%;height:70vh"></div>
<script type="module">
  import {mount} from '/seoul200/seoul200.js';
  const viewer = await mount('#city', {view: 'front', night: false});
  viewer.view('museum');
  viewer.show('Traffic', false);
  // 화면을 제거할 때 viewer.dispose()를 호출합니다.
</script>
```

기존 Three.js 장면에 두 건물만 넣는 경우입니다. 원본 페이지가 이미 Three.js를 번들한다면 이 소스의 `src/seoul.js`를 같은 프로젝트에 통합하면 라이브러리 중복을 피할 수 있습니다.

```js
import {loadDistrict} from '/seoul200/seoul200.js';
const {groups, screens} = await loadDistrict({layers: ['Donga', 'Ilmin']});
scene.add(groups.Donga, groups.Ilmin);
const panel = screens.Donga.mesh;
```

이 방식은 메시와 기본 PBR 재질을 가져옵니다. 카메라·조명·특수 유리 셰이더·애니메이션·출처 표시는 호스트 장면에서 구성합니다. 원본 `src/seoul.js`를 별도 번들러로 직접 이식하면 `loadDistrict`의 기본 확장자가 Vite의 `import.meta.env.PROD`에 따라 달라집니다. 완성된 배포 모듈은 같은 폴더의 `models/*.glb.gz`를 사용합니다.

### 호스팅 점검

상대경로를 사용하므로 하위 폴더에도 배포할 수 있습니다. `models`와 `assets`의 대소문자, `licenses`, `district.json`, `credits.txt`를 유지합니다. `.glb.gz`를 바이너리로 전달하면 뷰어가 gzip을 해제합니다. 서버가 `Content-Encoding: gzip`으로 전송해 브라우저가 이미 해제한 응답도 처리합니다. JavaScript 모듈은 JavaScript MIME 형식으로 제공해야 합니다. 사이트 보안 정책에서 WebAssembly 또는 blob 미디어를 제한한 경우 해당 사이트 정책에서 사용 가능 여부를 확인합니다.

정적 모델 8개의 합산 gzip 전송량은 약 33.7 MB입니다. 폴리곤을 생략하지 않으며 메시 압축과 인스턴싱을 사용합니다. 데스크톱 WebGL 2 환경을 권장합니다. 작은 화면에서 UI를 확인했지만 실제 모바일 기기의 메모리나 프레임률은 보증하지 않습니다.

## 좌표와 정밀도

- 원점은 청계천로 1의 [주소 좌표](https://jusoga.com/b/1111012300101590001017415/서울특별시-종로구-청계천로-1-서린동)인 WGS84 북위 37.569477583193°, 동경 126.97779641524°입니다. 이를 중심으로 한 국지 방위정거리 투영을 사용합니다.
- Three.js 1단위가 1 m입니다. +X는 동쪽, -Z는 북쪽, +Y는 위쪽입니다. 차도 기준면은 Y=0입니다. 모델의 원점을 건물별로 재설정하지 않아 같은 좌표계에 그대로 조립할 수 있습니다.
- 지도상 외곽선이 200 m 원과 만나는 건물을 선택해 전체를 남겼습니다. 부지 경계는 돌출된 건물 주변을 포함합니다. 66개 지도 윤곽 중 중복된 기념비전 지붕과 출입구 덮개는 각각 별도 구조물에 통합했습니다.
- 두 건물은 현장 사진, [건축사 2000년 7월호의 사옥 배치·평면·단면](https://masilwide.smilecast.co.kr/Image/backissues/V35-375.compressed.pdf#page=19), 서울시 [동아미디어센터](https://openab.seoul.go.kr/build/detail.do?mgmBldrgstPk=1002111735) 및 [일민미술관](https://openab.seoul.go.kr/build/detail.do?mgmBldrgstPk=1002123358) 건축물대장, [미술관 정면 자료](https://image.donga.com/docs/intro/company/down/donga_digital_signage_Gwanghwamun.pdf)를 바탕으로 새로 구성했습니다.
- 주변 62개 건물 중 32개는 지도 높이, 1개는 층수 환산, 29개는 주변 자료와 규모에 따른 추정 높이를 사용했습니다. 지도 누락 또는 현장 변경이 있을 수 있습니다. `data/district.json` 내 `source` 필드로 구별할 수 있습니다.
- 지상은 대체로 평탄하게 근사했습니다. 보도와 차도의 단차, 경사로와 계단, [청계광장](https://www.sisul.or.kr/open_content/cheonggye/enjoy/guide.jsp?bridge=cheonggye)의 약 4 m 낙차와 [모전교](https://www.sisul.or.kr/open_content/cheonggye/intro/sculpture.jsp?bridge=mojeon)의 폭 27.5 m·연장 19.5 m를 반영했습니다. 정밀 지형측량 자료는 사용하지 않았습니다.
- 비가시 면·옥상 설비·실내 일부·창호 간격·차로 폭과 표지·수종·수목 배치·차량·야간 조명은 시각화를 위해 추정했습니다. 수목 346그루 가운데 4개는 지도상의 개별 수목점을 참고했고 나머지는 화단 경계와 보도 동선에 맞춰 배치했습니다. 화면 먼 곳의 흐린 산과 도심 실루엣은 뷰어 배경입니다.
- 외관 감상과 웹용 시각화가 목적입니다. 실측 도면, 수치 지형도, 전체 실내 모델, 준공 상태 증명 또는 현장 송출용 광학 보정 데이터로 사용하기에는 정밀도가 부족합니다.

## 전광판과 모델 데이터

[동아일보 제작 가이드](https://image.donga.com/docs/intro/company/down/Digital_Signage.pdf)의 구간 분할을 반영했습니다. UV는 가로 0~1로 이어지며 예시 이미지는 별도로 그렸습니다. 브라우저에서 교체하면 원본 파일 전체가 해당 UV에 펼쳐집니다.

| 건물 | 노드 | 콘텐츠 기준 | 가로 구간 |
| --- | --- | --- | --- |
| 동아미디어센터 | `D10_LUUX_4728x5760` | 4,728 × 5,760 px | 2,304 / 2,208 / 216 px |
| 일민미술관 | `I10_LED_3720x1152` | 3,720 × 1,152 px | 768 / 264 / 2,688 px |

LUUX 전개면은 약 49.5 × 60.5 m로 두었습니다. 일민미술관 옥상은 정면 23.09 m, 측면 7.56 m, 높이 9.94 m의 자료를 기준으로 코너를 처리했습니다. 전광판 예시 텍스처는 전송량을 낮추기 위해 각각 1,576 × 1,920과 1,860 × 576으로 제작했습니다. 입력 소재의 적합한 비율은 표의 콘텐츠 기준을 따릅니다.

| 그룹 | 삼각형 수 | 대표 요소 |
| --- | ---: | --- |
| Donga | 660,108 | 21층 규모, 곡선 코너, 커튼월, 차양, 아트리움과 설비 |
| Ilmin | 366,410 | 지상 6층, 테라코타 기둥, 창호, 돌출창, 석재 주출입구, 유리 증축부 |
| Ground | 314,142 | 차도, 횡단보도 17곳, 연석, 보도, 지하철 출입구 4곳 |
| Stream | 406,908 | 스프링, 캔들분수, 2단 폭포, 산책로, 모전교 |
| City | 1,010,554 | 주변 62개 건축물 |
| Streets | 354,491 | 가로등 82개, 정류장 8곳, 신호등, 표지, 광장 시설 |
| Planting | 10,589,144 | 가로수·조경수 346그루 및 관목 3,254개 |
| Traffic | 709,740 | 정지 상태의 승용차 246대 및 버스 10대 |
| 전체 | **14,411,497** | 인스턴스 반복 배치 포함. 원본 기하 합계 3,450,021개 |

통합 GLB에서는 반복되는 나무와 차량을 일반 glTF 노드가 공통 메시를 참조하는 방식으로 저장했습니다. 별도의 Planting.glb와 Traffic.glb는 `EXT_mesh_gpu_instancing` 지원이 필요합니다. 전체 GLB에는 텍스처가 내장됩니다. 주야간 셰이더, 실제 주변 건물 기반 반사, 움직이는 물결, 전광판 영상, 카메라와 메뉴는 웹 뷰어에서 구현했습니다.

지도 데이터 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). 가공 데이터와 참고 자료는 배포본의 `district.json`, `credits.txt`, `licenses/`에 담았습니다. 모델을 다른 사이트에 사용해도 지도 출처와 라이선스 표시를 유지해 주세요.

## 소스에서 실행하고 수정하기

Node.js 24와 npm으로 확인했습니다. 아래 명령은 소스 압축본을 푼 최상위 폴더에서 실행합니다. 웹 개발과 배포에는 포함된 Web GLB를 그대로 사용할 수 있습니다.

```powershell
npm.cmd ci
npm.cmd run dev
```

`npm.cmd run build`는 정적 배포 폴더와 삽입 모듈을 만듭니다. `npm.cmd run offline`은 그 배포 폴더를 읽어 단일 HTML을 생성합니다. `npm.cmd run preview`로 배포 폴더를 로컬에서 확인할 수 있습니다.

- `src/seoul.js`는 카메라, 로딩, 레이어, 미디어 교체, 캡처를 담당합니다. `src/daylight.js`, `src/surfaces.js`, `src/illumination.js`는 조명과 반사 및 수면 처리입니다.
- `tools/model/donga.mjs`와 `tools/model/ilmin.mjs`에서 입면과 부재를 변경합니다. `tools/model/mesh.mjs`에는 벽, 패널, 곡면, 돌출 문자 등 공통 모델링 함수가 있습니다.
- `data/`에 가공 지도, 글자 윤곽, 절차적으로 생성한 텍스처가 들어 있습니다. 기존 3D 제작 파일이 없어도 재생성할 수 있습니다.
- `npm.cmd run models`는 모든 레이어, 표준 GLB, 두 건물 통합본 및 전체 통합본을 다시 만듭니다. 음영 계산에는 Windows의 Visual Studio C++ Build Tools 또는 C++17 컴파일러가 필요합니다. 이 프로젝트에서는 Windows MSVC 빌드를 확인했습니다. 빠른 작업용으로 PowerShell에서 `$env:AO='off'`를 설정하면 꼭짓점 음영 계산을 생략합니다. 기본값으로 돌리려면 `Remove-Item Env:AO`를 실행합니다.
- 모델 수정 후에는 `npm.cmd run models`, `npm.cmd run build`, `npm.cmd run offline`, `npm.cmd test` 순서로 실행합니다. 검사 명령은 재생성한 GLB와 배포용 압축 데이터를 비교합니다.
- 지도나 텍스처까지 수정할 경우에만 Python 패키지가 필요합니다. `python -m pip install -r tools/requirements.txt`로 설치한 다음 필요에 따라 `python tools/district.py`, `python tools/letters.py`, `python tools/surfaces.py`를 사용합니다. 지도 스크립트의 검사용 평면도는 Windows의 맑은 고딕을 사용합니다. 서체·지도 가공이 끝나면 모델을 재생성합니다.
- `tools/test-site.mjs`, `tools/test-module.mjs`, `tools/inspect-blender.py`는 별도 검사 도구입니다. 부가 검사용 브라우저와 Blender는 배포 대상에 설치하지 않아도 됩니다. `node tools/test-site.mjs web`은 로컬 Chromium 계열 브라우저에서 웹 동작을 확인합니다. `web-full` 검사는 `checks/panel-test.mp4`, `checks/panel-test.webm` 두 개의 테스트 영상을 추가로 사용합니다.

