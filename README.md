# LUUX 3D Mockup · V3

레거시 사진 6종과 3D 뷰어 통합 및 스윗스팟 밤 하단 보정

## 실행

- **웹**에서는 이 저장소의 [index.html](index.html)을 정적 서버의 시작 페이지로 사용합니다. 루트 파일과 하위 폴더의 상대 경로를 유지하세요.
- **오프라인**에서는 [LUUX_Studio.html](https://media.githubusercontent.com/media/series341000Lunar/LUUX3DMockup/main/LUUX_Studio.html)을 내려받아 Chrome 또는 Edge로 엽니다. 이 파일은 Git LFS로 저장됩니다. 클론에서 포인터 파일만 보이면 Git LFS 설치 후 `git lfs pull`을 실행하세요.

## 메인 메뉴

**레거시**에서 동아미디어센터와 일민미술관 전광판을 현장 사진 6장에 합성합니다. 사진과 투명 PNG를 개별 또는 일괄 저장할 수 있습니다. 스윗스팟 밤은 하단 빛 번짐 보정이 기본 100%이며, 우측 하단 도로 전광판과 겹치는 곳에도 광고가 이어집니다.

**3D**에서 V2의 25개 카메라, 서울 일조 시뮬레이션과 아나몰픽 입력을 사용합니다. 3D 모델은 해당 모드를 열 때 불러옵니다.

## 개발

[source](source/)에서 `npm ci`, `npm run build` 순으로 실행합니다. 결과는 `source/dist/`와 `source/LUUX_Studio.html`에 생성됩니다. 자세한 조작과 빌드 방법은 [사용 안내](source/README.md)를 참고하세요.

- [V1 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/118a10466a93a05af479d69c7836337836ecaa8342b1b681604d8b2d29635ce7)
- [V2 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/13b75cf22bd297c026cdcb8ad76ca9aa11db6e88fe7cfb983de003c95c13f2e8)

지도 데이터 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [자료와 라이선스](credits.txt)
