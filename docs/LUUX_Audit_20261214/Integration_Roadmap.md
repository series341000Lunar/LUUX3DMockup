# LUUX Studio | SignagePrevizMaster 통합 검토

2026년 12월 14일 · 읽기 전용 기술 감사 · 개발 착수 전 권고안

## 결론

한 프로젝트에서 사진·도시 검토, 레이어 편집, Photoshop 연동, 납품 출력을 이어서 처리하는 구성이 가능합니다. 첫 통합 대상은 **기존 프로젝트의 Full Merged Direct 결과를 V4 전광판에서 바로 확인하는 기능**입니다. 이 단계에서 기존 출력기는 유지합니다.

기준 소스는 [SignagePrevizMaster a4e8b4d](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/README.md)와 [LUUX3DMockup 9acbd99](https://github.com/series341000Lunar/LUUX3DMockup/blob/9acbd9927e600d02d322e541905ebe35a84f205e25dd79aef32f3ca259aac698/README.md)입니다. 원격과 로컬 커밋이 일치했습니다. 두 저장소의 소스와 프로젝트 파일은 변경하지 않았습니다.

## 1. 재사용 근거

| 대조 항목 | 이번에 확인한 결과 | 적용 판단 |
|---|---|---|
| 기존 사진 합성용 Merged_Full_Format_v2.glb | 두 파일의 SHA-256 동일 | 공통 파일로 관리 가능. V4 추가 사진 2장은 개별 보정 유지 |
| Front 75F · Back | 각 27,020개 정점, 53,130개 삼각형. V4 UV 3·4의 모든 좌표 차이가 0. 삼각형의 정점 조합도 일치 | 같은 작업 이미지를 연결해 볼 근거가 충분함 |
| Baker Front · Back | 각 27,020개 정점에서 UV 1·2와 완전 일치. 삼각형의 정점 조합은 다름 | 기존 Planar 출력기를 기준으로 유지 |
| 저장 프로젝트 | ProjectsSave는 스키마 1, ProjecctSave_v2와 ProjecctSave_v3는 모두 스키마 4. 각각 5·4·2개 레이어 | 원본 로더로 읽기 및 이미지 디코딩 성공. 이관 후 저장·재열기는 별도 시험 |
| 기존 코디네이트 | 왼쪽 위 원점, 오른쪽으로 X, 아래로 Y 증가 | 클릭 지점에 적용할 UV와 원본 크기를 항상 함께 전달 |

V4의 실제 배포용 Donga.glb.gz를 해제하고 Meshopt로 복호화해 비교했습니다. 기존 GLB의 TEXCOORD_0을 대응하는 V4 채널과 비교했습니다. 삼각형 비교에서는 정점 순서와 면 순서를 무시했습니다. 월드 좌표나 카메라 위치, 최종 합성색이 같다는 판정은 아닙니다.

**Baker 호환성 주의점** — 가로 385 × 세로 69칸을 같은 평면 격자라고 가정하고, 각 칸의 대각선 중간에서 양쪽 끝 UV의 평균을 비교했습니다. 입력 픽셀로 환산한 차이의 중앙값은 Front 0.009px, Back 0.010px 수준이고 최대는 각각 1.68px, 1.64px였습니다. 이는 대각선 선택에 따른 보간 민감도 추정치입니다. 렌더한 출력물의 실제 오차는 별도로 측정해야 합니다. [기존 Planar 처리](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/desktop-app/src/planar-mapping-runtime.js) · [V4 전개도 처리](https://github.com/series341000Lunar/LUUX3DMockup/blob/9acbd9927e600d02d322e541905ebe35a84f205e25dd79aef32f3ca259aac698/architecture/viewer/src/bake.js)

저장본은 [기존 prepareProjectLoad](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/desktop-app/src/project-persistence.js#L427)와 Sharp 디코더로 원본 파일의 존재·크기, 기록된 해시와 알파 유무, 이미지 치수를 확인했습니다. Photoshop 실행, Electron UI에서 시각 비교, 외부 연결 복원 및 역저장은 이번 검증에 포함하지 않았습니다. [수치 결과](compatibility.json) · [비교 코드](compatibility.mjs)

## 2. 하나의 작업에서 공유할 항목

- **콘텐츠 원본** — 파일, Photoshop 스냅샷 또는 영상. 원본 크기, 투명도, 색공간, 시각, 변경 번호를 보존합니다.
- **작업 구도** — Front 75F 3000 × 3840, Back 2100 × 3840을 별도 작업면으로 둡니다. 배경 사진과 도시 카메라는 검토 조건입니다.
- **작업 레이어** — 배치, 정렬 순서, 가시성, 마스크, 불투명도와 합성 방식을 관리합니다. 유효한 합성 결과만 뷰어와 출력기로 보냅니다.
- **전광판** — LUUX, 일민, LUMI, K-VISION 정면·측면을 표시 대상으로 관리합니다. 모든 대상에 LUUX 전개도 규격을 강제하지 않습니다.
- **출력** — 현재 레이어, 전체 합성 Direct, Canonical, Planar, 도시 구도 렌더를 구분합니다. [기존 출력 규칙](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/docs/PLANAR-A-RESOLUTION-CONTRACT-CORRECTION.md)에 따라 Planar는 해당 구도의 최신 Full Merged Direct에서 4728 × 5760으로 만듭니다. 이미 전개된 파일은 일반 UV로 한 번만 표시합니다.

예를 들어 디자이너가 Photoshop에서 Front 작업을 바꾸면 기존 연결로 작업 레이어가 갱신됩니다. 전체 합성이 준비되면 V4의 Front 75F와 거리 시점에서 동시에 검토합니다. 수정으로 이전 베이크가 무효화된 경우 납품 동작은 새 합성을 기다립니다. 검토용 조명과 날씨·보케는 광고 마스터에 섞지 않습니다.

## 3. 기능별 흡수 범위

| 영역 | 웹 | 데스크톱 / 외부 연동 |
|---|---|---|
| 레거시 사진 6장, 거리 3D, 보행, 화각, 시간·날씨 | 주 검토 환경 | 같은 뷰어 사용 |
| 이미지·영상, 레이어 스택, 벡터 마스크, 편집 이력 | 이식 가능. 큰 원본은 축소 프리뷰 권장 | 원본 크기 합성, 저장, 복구 |
| Direct·Canonical·Planar | 브라우저 GPU에 맞춘 검사·출력 | 검증된 기존 출력 경로를 보존 후 공통화 |
| 기존 프로젝트 | 사용자 선택 파일·폴더 또는 패키지로 읽기 | 기존 폴더 저장과 원본 보호, 이전 스키마 이관 |
| Photoshop Live·Auto Sync·POINT·Send | 로컬 연결 구성요소 필요 | 기존 UXP와 Electron 브로커를 우선 사용 |
| AE 미리보기 | 창 공유 또는 별도 송신 플러그인 | AE 입력을 새로 개발. Photoshop용 통신과 작업 수명 관리만 재사용 |
| 영상 납품 | 제한된 길이의 시퀀스 가능 | 디코딩, 프레임별 파일 쓰기, 중단 복구와 FFmpeg 후처리 |

[기존 브로커](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/desktop-app/src/live-link-broker.cjs#L3-L10)는 Photoshop과 renderer를 전제로 합니다. 프로덕션 앱은 번들에 포함한 검증된 뷰어를 실행하고, 임의의 원격 웹 페이지에 파일·Photoshop 쓰기 권한을 열지 않는 설계를 권합니다. 브라우저에서 보는 프로젝트에 Photoshop 문서 ID나 로컬 파일 경로가 자동으로 포함되지 않게 합니다.

## 4. 단계별 로드맵과 완료 기준

| 순서 | 작업 | 다음 단계로 넘어갈 조건 |
|---|---|---|
| 0. 기준 고정 | 기존 프로젝트 3개, 고대비 격자, 알파·페더, 얇은 글자, 앞뒤 모서리와 가림 샘플을 기준 출력으로 저장 | 승인받은 원본을 읽기 전용으로 보존하고 두 구도별 비교 결과 확보 |
| 1. 화면 연결 | 기존 Electron에서 V4를 검토 탭으로 열고 최신 Full Merged Direct만 메모리로 전달 | 수동 PNG 저장 없이 Front와 Back 전환. 이중 투영·상하 반전·이전 프레임 잔상 없음 |
| 2. 작업 통합 | 기존 로더·레이어·마스크·합성 모듈을 분리하고 공통 프로젝트로 연결 | 복사본 저장 후 재열기, 같은 레이어 순서·마스크·해상도·출력 확인 |
| 3. Photoshop 왕복 | Live, Auto Sync, POINT, Snapshot, Send를 V4 검토 화면과 연결 | 다른 문서로 전환, 문서 닫힘, 재전송, 실패 시 관련 없는 레이어와 원본이 보존됨 |
| 4. 미디어 및 시간 | AE 미리보기와 영상 프레임 처리, 카메라 및 환경의 시간 기준 통합 | 20초 30fps·60fps 시험에서 패턴 600·1200장 전수 일치, 재시작과 다중 송출 동기 통과 |
| 5. 매체 확장 | 일민, LUMI와 K-VISION에 구도별 제작 규격과 보정 데이터를 추가 | 매체별 실측 또는 승인된 기준 패턴을 확보한 뒤에만 정밀 납품 기능 활성화 |

카메라 조작 개선은 0~1단계와 독립적으로 진행할 수 있습니다. 보행·날씨·교통은 공통 시간 규칙으로 묶습니다. 최종 통합 후에도 검토만 하는 사람은 웹에서 파일을 열 수 있게 유지합니다.

## 5. 기존 제한을 그대로 추적할 항목

- [Photoshop 선택 스냅샷 검사](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/docs/BLOCK-9B-C1-PROBE.md)에서 사용자 레이어 마스크의 내부 구멍·페더가 그대로 반영되지 않은 기록이 있습니다. 합성 결과 스냅샷과 픽셀 레이어 단독 캡처는 별도 기능으로 다룹니다.
- [Planar 전송 검증](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/docs/PLANAR-SEND-A-VALIDATION.md)은 Front·Back의 긍정 경로를 확인했습니다. 알파, 재전송 대상 소유권, 실패 시 보존은 별도 검증 대상입니다.
- [보정 프로필](https://github.com/series341000Lunar/SignagePrevizMaster/blob/a4e8b4d8716dace073fefa8c29f0243eba1366fd/desktop-app/src/anamorphic-calibration-profile.js)에서 일민 AQUBE와 Front 90F는 미지원으로 정의되어 있습니다. V4에서 모델을 볼 수 있다는 사실만으로 해당 카메라의 역투영 정밀도가 확보되지는 않습니다.
- 기존 프로그램을 폐기하는 시점은 화면 통합 직후가 아니라, 위 회귀 검사와 기존 사용자의 결과물 비교가 끝난 이후로 둡니다.
