# LUUX 3D Mockup · V5.0

[웹 개발 로드맵 · 전개도 호환성 · AE 미리보기](docs/README.md) · [2026년 12월 기술 감사](docs/LUUX_Audit_20261214/README.md)

**3D 카메라**에서 `W / S`는 위아래 시선 각도를 따라 전후진하고, `A / D`는 수평 좌우, `Q / E`는 수직 하강·상승합니다. `Shift`는 3배 가속, `C`는 카메라 설정, `R`은 원본 시점 복귀입니다. 나침반 아래에서 회전 중심 거리(기본 8m), 감도와 화각을 조절합니다. 건물 충돌 판정은 없습니다.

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

여행이나 현장 시연 전에 인터넷에 연결한 채 **사용 방법 → 전체 저장**을 누르고 **전체 저장 완료**를 확인하세요. 사진 6장, 원본 크기 출력, 3D에 필요한 공개 파일은 총 약 120 MB이며 이미 저장한 용량은 제외됩니다. 브라우저 데이터 삭제, 저장 공간 부족, 시크릿 창 종료 등으로 캐시가 지워질 수 있습니다. 중요한 시연에는 위의 단일 HTML도 보관하세요.

업데이트가 내려오면 열어 둔 작업을 저장한 뒤 해당 사이트의 모든 탭을 닫고 다시 열어 적용합니다.

## 메인 메뉴

**레거시**에서 동아미디어센터와 일민미술관 전광판을 현장 사진 6장에 합성합니다. 사진과 투명 PNG를 개별 또는 일괄 저장할 수 있습니다. 스윗스팟 밤은 하단 빛 번짐 보정이 기본 100%이며, 우측 하단 도로 전광판과 겹치는 곳에도 광고가 이어집니다.

**3D**에서 41개 카메라, 서울 일조 시뮬레이션과 아나몰픽 입력을 사용합니다. 3D 모델은 해당 모드를 열 때 불러옵니다.

## 개발

[source](source/)에서 `npm ci`, `npm run build` 순으로 실행합니다. 결과는 `source/dist/`와 `source/LUUX_Studio.html`에 생성됩니다. 자세한 조작과 빌드 방법은 [사용 안내](source/README.md)를 참고하세요.

웹 빌드는 각 파일의 SHA-256을 기록한 `sw.js`를 자동 생성합니다. 배포할 때 `source/dist/`의 내용 전체를 루트에 반영하세요. 루트 배포 파일만 직접 변경했다면 커밋 전에 루트에서 `node source/tools/cache-build.mjs .`을 실행하세요. 캐시 로직은 `source/tools/cache-*.js`를 편집한 후 다시 빌드합니다. HTTPS 또는 localhost에서 `source` 폴더의 `node tools/test-cache.mjs`로 첫 방문, 재방문, 오프라인, 변경 파일 갱신을 검증할 수 있습니다.

- [V4 · LUMI와 K-VISION 추가](https://github.com/series341000Lunar/LUUX3DMockup/tree/9acbd9927e600d02d322e541905ebe35a84f205e25dd79aef32f3ca259aac698)
- [V3 · 기존 레거시와 3D, 자동 캐시](https://github.com/series341000Lunar/LUUX3DMockup/tree/e794c8ac5620f678e714d14626edbee5bcca437e53c62cbb66ae803474474bbf)
- [V1 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/118a10466a93a05af479d69c7836337836ecaa8342b1b681604d8b2d29635ce7)
- [V2 소스와 웹 배포본](https://github.com/series341000Lunar/LUUX3DMockup/tree/13b75cf22bd297c026cdcb8ad76ca9aa11db6e88fe7cfb983de003c95c13f2e8)

지도 데이터 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [자료와 라이선스](credits.txt)
