# Signage Studio · V6.0

**[닷츠 이벤트판 열기](https://series341000lunar.github.io/LUUX3DMockup/)** · [정규판 열기](https://series341000lunar.github.io/LUUX3DMockup/regular/) · [이벤트판 3D 바로가기](https://series341000lunar.github.io/LUUX3DMockup/?mode=3d) · [정규판 3D 바로가기](https://series341000lunar.github.io/LUUX3DMockup/regular/?mode=3d)

기본 주소와 오프라인 HTML은 닷츠 이벤트판입니다. 보행자 288명 중 96명은 스마트폰을 사용하고, 96명은 닷츠와 직접 상호작용하고, 남은 96명 중 지상 보행자 57명은 신호에 맞춰 횡단보도를 건넙니다. 이벤트판의 닷츠는 총 204마리입니다. 보행자와 함께 있는 192마리 외에 오픈스튜디오 주변의 6마리는 살짝 떠다니며 눈을 깜빡입니다. 옥상 6마리는 스윗스팟을 향해 조금씩 다른 각도로 서서 눈만 깜빡입니다. 영상 출력에서는 프레임 시각을 기준으로 동작합니다. 정규판에도 동일한 57명의 횡단 동작을 적용합니다.

**1인칭 보행**은 두 판 모두 3D 왼쪽 아래에서 시작합니다. 가로등 옆 붉은 길에서 눈높이 1.65m로 동아 전광판을 바라봅니다. WASD로 지면을 따라 걷고(4.8m/s) Shift로 달립니다(9.6m/s). 드래그로 둘러보고 Esc로 잠금을 해제하거나 보행을 끝냅니다. 건물·난간·물길의 충돌을 처리하며 수목과 작은 구조물 일부는 통과할 수 있습니다.

## Connect the Dots · A2

Connect the Dots is an independent, non-commercial fan project by LUNARGAGARIN. The creator’s original contributions to the film, artwork and documentation are licensed under [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) only to the extent that the creator holds the applicable rights. This license excludes software, OpenAI names and logos, Dots characters, related brand assets, recreations of those assets and third-party materials. Their respective rights holders retain their rights. This project is not affiliated with, sponsored by or endorsed by OpenAI.

직접 제작하고 권리를 보유한 영상·아트·문서의 창작 부분만 비영리 공유와 수정이 가능합니다. 자체 소스코드는 별도 허락이 없는 한 권리를 유보합니다. 지도 데이터는 © OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright)이며 외부 자료는 각자의 조건을 따릅니다.

[License and exclusions](LICENSE.md) · [Credits](credits.txt)

이벤트판은 영어로 시작합니다. 홈에서 한국어·영어·중국어를 선택하면 다음 방문에도 해당 언어를 사용합니다. 주소에 `?lang=ko`, `?lang=en`, `?lang=zh`를 붙이면 저장된 설정을 바꾸지 않고 해당 언어로 열 수 있습니다.

닷츠 이벤트 홈에서 **Connect the Dots A2 · 1:30**을 선택하면 3D 장면이 A2 음악과 효과음에 맞춰 재생됩니다. 기존 자동 시연과 **연출 → Connect the Dots R12**는 그대로 사용할 수 있습니다. 웹에서는 `?studio=a2`, 단일 HTML에서는 파일명 `Connect-01-30-A2.html`로 바로 시작할 수 있습니다. 자동재생이 제한된 환경에서는 **소리와 함께 재생**을 누르세요.

시연의 재생 바에서 원하는 장면으로 이동하거나 **연출에서 열기**로 17개 컷을 살펴볼 수 있습니다. 30 fps 기준으로 0–2474번은 본편이고, 2475번부터 로고가 사라집니다. 2505번부터 45프레임 동안 크레딧이 나타나고, 2550번부터 90프레임 동안 유지됩니다. 2640번부터 30프레임 동안 사라진 뒤 검정 화면으로 1초간 끝맺습니다.

A2를 연 상태에서 **영상 출력 → 타임라인 전체 → H.264 MP4 · A2 사운드**를 선택하면 원본 AAC 트랙도 저장됩니다. 재생 중 음소거는 모니터링에만 적용됩니다. 컷 위치나 재생 시간이 달라져 원음과 맞지 않는 편집본, 부분 출력, 다른 연출은 무음으로 저장됩니다.

## 카메라와 교통 연출

동아미디어센터와 일민미술관은 레거시와 3D 사이에서 이미지, 영상과 이미지 시퀀스를 공유합니다. 이벤트판에서 두 곳 중 하나에 메모를 송출하면 레거시의 해당 전광판에도 같은 애니메이션이 이어집니다. 전광판 패널의 재생·이전·다음 버튼을 사용하거나 **화면 복원**으로 이전 광고로 돌아갈 수 있습니다. 루미와 코리아나는 3D에서만 보입니다.

[연출 사용법과 타임라인 API](docs/camera/README.md) · [횡단보도 예제 JSON](docs/camera/Seoul-Crosswalk.json)

3D에서 연출을 열고 폴더 버튼으로 예제를 불러옵니다. 비행·보행 테이크, 타깃과 자유 카메라, 일조와 교통 배속을 편집할 수 있습니다. 영상 출력에서 타임라인 전체를 선택하면 카메라와 조명, 차량, 교차로 신호와 횡단보도 보행자가 함께 출력됩니다.

## V6 영상 출력

1. 레거시 사진이나 3D 카메라 하나를 선택합니다. 각 전광판에 정지 이미지, MP4, WebM 또는 여러 JPG·PNG를 넣습니다. 시퀀스는 확장자 직전 숫자를 기준으로 정렬하고 누락·중복을 거부합니다. 같은 크기로 준비하세요. 첫 장으로 미리 보고 입력 fps는 시퀀스 전체에 공통으로 지정합니다.
2. 상단 **영상 출력**에서 크기를 선택하고 닫아 프레임을 확인합니다. 사진은 확대와 이동을 반영합니다. 3D는 현재 투영을 유지하고 보정 시점에서는 원래 게이트 범위 안에서 중앙을 자릅니다. 맞지 않는 가장자리는 잘리며 늘어나지 않습니다. Front 75F와 Back의 원래 규격은 각각 3000 × 3840, 2100 × 3840입니다. 영상 가이드는 기존 정지 저장에 적용되지 않습니다.
3. 다시 열어 형식, fps, 길이와 반복 또는 마지막 장 유지를 고릅니다. 기본은 5초, 30fps, 반복입니다. 원본은 첫 동적 소스의 처음 최대 240개 패킷 평균 또는 시퀀스 fps를 사용합니다. 정지만 있으면 30입니다. 29.97과 59.94는 각각 30000/1001, 60000/1001입니다. 프레임 수는 올림합니다. VFR도 고정 fps로 내보내므로 표시 시각에 따라 같은 장이 유지되거나 건너뛸 수 있습니다.
4. Chrome 또는 Edge 데스크톱의 HTTPS, localhost 또는 단일 HTML에서 **폴더 선택 후 출력**을 누릅니다. 하위 폴더에 LUUX.mp4 또는 LUUX_000000부터 시작하는 이미지를 씁니다. 입력은 전송하지 않습니다. 취소 또는 실패하면 완료된 이미지와 빈 파일이 남을 수 있습니다. 재시도는 새 폴더를 사용합니다.
5. 소스 시간은 모두 0부터 시작하며 카메라와 일조는 고정됩니다. A2 타임라인 전체의 MP4 출력을 제외하면 무음입니다. 영상 일괄 출력은 지원하지 않습니다. 3D 결과에는 OSM 출처가 들어갑니다. 사용자 크기는 각 변 16~8192px, 최대 16,777,216픽셀, 길이는 최대 1시간입니다. H.264는 짝수 크기만 지원합니다. 인코더나 해상도 제약이 있으면 크기를 줄이거나 JPG·PNG를 사용하세요. 입력 코덱은 WebCodecs 지원이 필요합니다. 폴더 쓰기 권한과 여유 공간을 확인하세요.

[웹 개발 로드맵 · 전개도 호환성 · AE 미리보기](docs/README.md) · [2026년 12월 기술 감사](docs/LUUX_Audit_20261214/README.md)

**3D 자유 카메라**에서 `W / S`는 위아래 시선 각도를 따라 전후진하고, `A / D`는 수평 좌우, `Q / E`는 수직 하강·상승합니다. `Shift`는 3배 가속, `C`는 카메라 설정, `R`은 원본 시점 복귀입니다. 나침반 아래에서 회전 중심 거리(기본 8m), 감도와 화각을 조절합니다. 자유 이동 중에는 충돌 판정이 없습니다.

**커밋 전 검사**는 저장소 루트에서 `node tools/verify.mjs --full --staged`로 실행합니다. [설치, 검사 목록, 결과 보고서 및 검증 후 커밋](tools/README.md)

실패한 검사는 `node tools/verify.mjs --failed`로 다시 실행합니다. 카메라 관련 검사는 `node tools/verify.mjs --integration camera`, 검증기 자체 시험은 `node tools/verify.mjs --self-test`로 실행합니다.

[LUUX Signage Studio 열기](https://series341000lunar.github.io/LUUX3DMockup/) · [루미미디어 바로 보기](https://series341000lunar.github.io/LUUX3DMockup/?mode=3d&view=lumi) · [코리아나호텔 바로 보기](https://series341000lunar.github.io/LUUX3DMockup/?mode=3d&view=koreana)

## 세종대로 159 · 135

세광빌딩의 LUMI MEDIA와 코리아나호텔의 K-VISION을 3D 장면에 추가했습니다. 네 주요 건물을 선택해 살펴보고 이미지와 영상을 다섯 화면에 각각 적용할 수 있습니다. 이번 두 모델은 공개 자료를 바탕으로 재구성한 것으로, 각 운영사의 공식 도면이나 송출 인증 모델이 아닙니다.

[신규 건물 생성 코드와 사용법](architecture/README.md) · [공개 자료 목록](architecture/public-sources.txt) · [화면 규격 가이드](architecture/templates)


## 실행

- **웹**에서는 이 저장소의 [index.html](index.html)을 정적 서버의 시작 페이지로 사용합니다. 루트 파일과 하위 폴더의 상대 경로를 유지하세요.
- **오프라인**에서는 [LUUX_Studio.html](https://media.githubusercontent.com/media/series341000Lunar/LUUX3DMockup/main/LUUX_Studio.html)을 내려받아 Chrome 또는 Edge로 엽니다. 이 파일은 Git LFS로 저장됩니다. 클론에서 포인터 파일만 보이면 Git LFS 설치 후 `git lfs pull`을 실행하세요.

## 웹 캐시와 오프라인 사용

[공개 사이트](https://series341000lunar.github.io/LUUX3DMockup/)는 열어 본 사진과 3D 모델을 같은 브라우저에서 재사용합니다. 대용량 3D 모델은 처음 3D 모드를 열 때 받습니다. 사용자 입력 사진이나 동영상은 서비스 워커에 저장하지 않습니다.

여행이나 현장 시연 전에 인터넷에 연결한 채 **사용 방법 → 전체 저장**을 누르고 **전체 저장 완료**를 확인하세요. 사진 6장, 원본 크기 출력, 3D에 필요한 공개 파일은 판별 약 120~130 MB이며 이미 저장한 용량은 제외됩니다. 브라우저 데이터 삭제, 저장 공간 부족, 시크릿 창 종료 등으로 캐시가 지워질 수 있습니다. 중요한 시연에는 위의 단일 HTML도 보관하세요.

업데이트가 내려오면 열어 둔 작업을 저장한 뒤 해당 사이트의 모든 탭을 닫고 다시 열어 적용합니다.

## 메인 메뉴

**레거시**에서 동아미디어센터와 일민미술관 전광판을 현장 사진 6장에 합성합니다. 사진과 투명 PNG를 개별 또는 일괄 저장할 수 있습니다. 스윗스팟 밤은 하단 빛 번짐 보정이 기본 100%이며, 우측 하단 도로 전광판과 겹치는 곳에도 광고가 이어집니다.

**3D**에서 41개 카메라, 서울 일조 시뮬레이션과 아나몰픽 입력을 사용합니다. 3D 모델은 해당 모드를 열 때 불러옵니다.

## 개발

[source](source/)에서 `npm ci`, `npm run build` 순으로 실행하면 정규판 `source/dist/`와 정규판 단일 HTML이 생성됩니다. 정규판 웹 파일은 **`regular/`** 에 배포합니다. 자세한 사용법은 [사용 안내](source/README.md)를 참고하세요.

루트에서 `node tools/build-dots.mjs`를 실행하면 정규 소스를 독립 폴더에 복사하고 [이벤트 전용 군중과 동작](editions/dots/)을 적용해 3D와 Studio를 빌드합니다. 터미널에 표시된 이벤트판 `dist/` 내용과 `LUUX_Studio.html`을 배포 루트에 반영합니다. 두 판 모두 오래된 해시 번들을 남기지 말고 `sw.js`는 빌드가 만든 파일을 사용하세요. 주소별로 캐시를 분리하며 전체 저장도 각 주소에서 실행합니다. [두 판의 검증 절차](tools/README.md)를 따르세요.

- [V5.0 · 카메라 자유 이동](https://github.com/series341000Lunar/LUUX3DMockup/tree/5634532abac0272eb510fbf53f323984d285cc720cfb155300043975e32b82fc)
- [V4 · LUMI와 K-VISION 추가](https://github.com/series341000Lunar/LUUX3DMockup/tree/9acbd9927e600d02d322e541905ebe35a84f205e25dd79aef32f3ca259aac698)
- [V3 · 기존 레거시와 3D, 자동 캐시](https://github.com/series341000Lunar/LUUX3DMockup/tree/e794c8ac5620f678e714d14626edbee5bcca437e53c62cbb66ae803474474bbf)
- [V1 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/118a10466a93a05af479d69c7836337836ecaa8342b1b681604d8b2d29635ce7)
- [V2 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/13b75cf22bd297c026cdcb8ad76ca9aa11db6e88fe7cfb983de003c95c13f2e8)

지도 데이터 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [자료와 라이선스](credits.txt)

## 1인칭 보행

3D 왼쪽 아래에서 **1인칭 보행**을 누릅니다. 프론트 스윗스팟 근처 가로등 옆 붉은 길에서 눈높이 1.65 m로 시작합니다. **위치 이동**에서 광고 주변, 다리 위, 산책로, 경사로, 계단을 선택할 수 있습니다. WASD로 4.8 m/s로 이동하고 Shift를 누르면 9.6 m/s로 달립니다. 드래그로 시선을 돌리거나 지원하는 환경에서 L로 마우스를 잠급니다. Esc로 잠금을 해제하고 다시 Esc 또는 **보행 종료**로 원래 카메라로 돌아옵니다. 터치에서는 왼쪽 원형 패드와 화면 드래그를 사용합니다. 하단 썸네일 또는 표시 순서대로 숫자 1~7을 누르면 보행 상태로 이동합니다. 터치 화면에서는 목록을 옆으로 밀 수 있습니다. 일반 카메라 선택과 레거시 전환은 보행을 종료합니다.

두 판 모두 보행 시작점이 같습니다. 정규판 순서는 시작 시점, Back Night, 오픈스튜디오, 루미미디어, K-VISION, 청계광장, 모전교 위입니다. 이벤트판은 닷츠 썸네일이 있는 청계광장을 맨 앞으로 옮겼습니다. 청계광장 위치는 두 판 모두 팝업 입구와 같은 좌표입니다. 루미미디어와 K-VISION은 광화문광장 한 지점에서 바라보는 방향이 다릅니다. Back Night는 서울 시각 20:33으로 전환하며 시각을 그대로 두면 다른 위치로 이동하거나 보행을 끝낼 때 이전 시각으로 돌아갑니다.

보행 지도는 도시 GLB의 포장면과 충돌 단면, district.json의 건물 외곽선(footprints.json), 청계천 생성 모델의 수치로 구성합니다. 4 m 격자에 저장하고 최대 7.5 cm씩 이동합니다. 반경 199.55 m 안에서 단차 31 cm까지 허용합니다. 수목, 인물, 소형 장식과 징검다리는 별도 보행 대상으로 처리하지 않습니다. 지형과 건물을 교체하면 walk-map.js와 외곽선도 확인하세요.

## V6.0 · 오픈스튜디오 로컬 검토판

기존 카메라 41개와 5개 입력을 유지한다. 웹에서는 주소 뒤에 `?mode=3d&studio=crowd`를 붙이면 관객과 앵커가 한 화면에 나온다. 단일 HTML에서도 같은 쿼리를 사용한다. 1인칭 보행의 위치 이동 메뉴에서 **채널A 오픈스튜디오**를 선택해 유리 앞에서 걸을 수 있다.

- `studio=flower, forecourt, glass`, `phone`, `anchor`, `reverse`, `set`, `desk`, `canopy`, `entry`, `smile`, `joint`, `south`, `crown`, `north`로 시작 위치를 선택한다. `&time=21`로 야간을 본다.
- `&smile=0`은 2021년 기념 조형물, `&onair=0`은 앵커와 관객을 숨긴다. 기존 인물 레이어를 끄면 새 인물도 숨는다. 두 판 모두 기본값은 전체 장면이다. `&logo=hangul`은 남측 한글 확장 표기 시안이다. 기본은 현장형 채널A이다.
- 기존 인물 288명과 별도로 Donga의 스킨 9개를 재생한다. 4명은 손을 흔들고 4명은 카메라 프리뷰가 있는 휴대전화를 든다. 기본 이벤트판의 닷츠 192마리와 기존 스마트폰 96대는 People 자산에 남는다.
- 지도와 기존 프로젝트의 저작자 표시는 유지한다. 이 로컬 시안에 포함된 로고와 조형물 등의 외부 공개 여부는 별도 검토 대상이다. 건물 전체는 여러 시기의 상태를 함께 보여 준다.
- 두 판의 전용 검사에는 `node tools/verify.mjs --integration studio`를 쓴다. 소스의 고정 검증 수치는 최종 GLB에서 측정했다.
