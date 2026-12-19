# LUUX 배포 전 검증

저장소 루트에서 실행한다. Windows, Node.js 24, Python 3, Git LFS, Chrome을 기준으로 검증했다. 별도 위치에 설치한 경우 `CHROME`과 `PYTHON`에 실행 파일 경로를 지정한다. 압축된 3D 자산과 원본 GLB가 저장소에 있으므로 새로 모델을 생성할 필요는 없다.

```powershell
git lfs pull
npm.cmd --prefix source ci
node tools/verify.mjs --list
node tools/verify.mjs --fast
node tools/verify.mjs --full
```

## 변경을 커밋할 때

원하는 변경만 스테이징하고 `git status --short`를 확인한다. 아래 명령은 전체 검사와 마지막 Git 트리 대조에 성공한 경우에만 커밋을 만든다. 푸시는 별도로 실행한다.

```powershell
node tools/verify.mjs --commit "카메라 이동 수정"
```

일반 `git commit`에는 자동 검사를 설치하지 않는다. 커밋 없이 동일한 검사를 실행하려면 `node tools/verify.mjs --full --staged`를 쓴다. 이 두 명령은 스테이징하지 않은 변경이나 추적하지 않는 파일이 남아 있으면 중단한다. 작업 중인 파일을 그대로 검사할 때는 `--staged`를 생략한다.

## 범위

| 명령 또는 검사 이름 | 확인하는 내용 |
|---|---|
| `--fast` | JS 구문, Python 구문, JSON, 의존성 버전, HTML ID, 모델·이미지·지도·폰트, 사진 투영, 격리 재빌드와 배포본 대조, 검사 시작·종료 시 파일 일치 |
| `--full` 또는 인수 생략 | 빠른 검사와 아래 모든 Chrome 검사를 실행 |
| `--only flight` | 빠른 검사와 지정한 Chrome 검사 한 가지. 다른 이름은 `--list`로 확인 |
| legacy, night | 사진 6장, 일괄 저장, 야간 밝기 보정, 우측 하단 가림, 투명 PNG, 레거시와 3D 간 미디어 전달 |
| camera-41, orbit, flight | 카메라 41개와 V4 기준값 대조, 보정 복귀, 오빗·화각·감도, 더블클릭, 시선 방향 W/S, 수평 A/D, 수직 Q/E, 가속과 키 해제 |
| led, anamorphic | LUMI·K-VISION 정면과 측면의 색상 표본, 동아 Front·Back 원본 크기 PNG와 4728 × 5760 전개도 재투영 |
| mobile, offline, offline-flight | 데스크톱 Chrome의 터치 에뮬레이션, 단일 HTML의 레거시·3D 동작과 키보드 이동 |
| cache | 최초·재방문 모델 요청, 전체 저장, 네트워크 차단 후 사진과 3D, 변경 파일 갱신 |

실행 목록은 [verify-manifest.mjs](verify-manifest.mjs), 자산 검사는 [verify-assets.mjs](verify-assets.mjs)에 있다. 바꾼 자산에 맞는 통계와 UV 데이터를 갱신하고, 의도적으로 카메라를 바꿀 때는 [기준값](../source/checks/camera-reference.json)과 새 결과를 비교해 변경 사유를 검토한다. 검사기가 기준값을 자동 갱신하지 않는다.

## 결과 읽기

터미널에 출력되는 `.work/verify/run-*/summary.json`에서 검사별 상태·시간·실패 이유·건너뛴 항목을 확인한다. 같은 폴더에 진행 기록, 로그와 선별한 화면 증거를 남긴다. 종료 코드 0은 선택한 검사를 통과한 경우다. 실패하면 첫 오류에 표시된 파일이나 검사 이름부터 확인한다.

재빌드와 브라우저 검사는 `source/.work` 아래의 실행별 임시 복사본에서 수행한다. 배포 루트와 오프라인 HTML을 덮어쓰지 않는다. 뷰어 모듈 비교 시 Vite가 생성하는 모듈 경로 주석만 정규화한다. 커밋 대상 루트와 재빌드한 웹·오프라인 파일은 바이트 단위로 비교한다. 불일치하면 [빌드 방법](../README.md)에 따라 소스와 배포본을 먼저 맞춘다.

검사 대상은 저장소에 포함된 실행 코드와 배포용 자산이다. 모델 재생성용 C++ 컴파일, 외부 Adobe 앱, 실물 전광판, 실기기 색상과 디자인 승인은 별도 검토한다. 폰트는 파일 형식과 길이를 점검한다. 성능 수치는 합격 기준으로 쓰지 않는다.
