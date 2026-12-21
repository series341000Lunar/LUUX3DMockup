# LUUX 배포 전 검증

저장소 루트에서 실행한다. Windows, Node.js 24, Python 3, Git LFS, Chrome을 기준으로 검증했다. 별도 위치에 설치한 경우 `CHROME`과 `PYTHON`에 실행 파일 경로를 지정한다. 압축된 3D 자산과 원본 GLB가 저장소에 있으므로 새로 모델을 생성할 필요는 없다.

```powershell
git lfs pull
npm.cmd --prefix source ci
node tools/verify.mjs --list
node tools/verify.mjs --self-test
node tools/verify.mjs --fast
node tools/verify.mjs --full
```

## 이벤트판과 정규판

이벤트 화면에 새 한글을 추가하면 저장소의 Noto Sans KR에서 공용 글꼴을 다시 만듭니다. `fonttools[woff]`가 설치된 Python에서 `python editions/dots/locale/font.py`를 실행하고 이벤트판을 빌드합니다. `node editions/dots/check-home.mjs <이벤트판-source-경로>`와 같은 명령 끝에 `offline`을 붙인 검사는 첫 언어, 언어 선택 저장, 주요 한국어 문구에 적용된 폰트를 확인합니다.

두 판의 배포 파일과 모델은 매번 검사한다. 기본 Chrome 검사 대상은 루트의 닷츠 이벤트판이다. 정규판도 별도 실행한다. 결과의 `edition`과 `tree`를 대조한 뒤 같은 커밋으로 배포한다. `--failed`는 원래 보고서에 기록된 판을 따른다.

```powershell
$env:LUUX_EDITION = 'event'
node tools/verify.mjs --full --staged
$env:LUUX_EDITION = 'regular'
node tools/verify.mjs --full --staged
Remove-Item Env:LUUX_EDITION
```

## 실패한 검사 다시 실행하기

수정 후 `node tools/verify.mjs --failed`를 실행하면 가장 최근 일반 실행의 `summary.json`을 읽는다. 보고서 수정 시각을 기준으로 선택한다. 특정 실행을 다시 검사하려면 출력에 표시된 폴더 이름을 지정한다. 아래의 `run-ABC123`은 예시다.

```powershell
node tools/verify.mjs --failed
node tools/verify.mjs --failed run-ABC123
node tools/verify.mjs --failed .work/verify/run-ABC123/summary.json
```

- 공통 검사 6개는 항상 실행한다. 실패·중단·누락된 브라우저 검사와 미완료 또는 실패한 자체 시험만 추가한다. 예를 들어 `orbit`과 `flight`만 실패했으면 총 8개를 실행한다. 빌드가 실패해 시작하지 못한 검사도 원래 계획에 있으면 포함한다.
- 각 항목은 현재 검사 목록에서 ID로 찾는다. 이전 보고서에 적힌 명령을 실행하지 않는다. 수정 후의 새 코드로 재검사하며 이전 보고서는 보존한다. 새 보고서의 `retryOf`와 `retryIds`를 보면 선택 근거를 알 수 있다.
- 직전 결과가 성공이거나, 기록이 없거나, 실행 중이거나, 보고서가 손상된 경우 종료 코드 2로 중단한다. ID 중복과 미등록 ID도 거부한다. 이전 실행을 직접 지정하거나 전체 검사를 새로 실행한다.
- 재검사 성공은 해당 범위에만 적용한다. 커밋 전에는 전체 검사를 다시 실행한다.

## 관련 검사 묶음

`node tools/verify.mjs --integration camera`처럼 그룹을 선택한다. 각 그룹은 아래의 브라우저 검사에 공통 검사 6개를 더한다.

| 그룹 | 브라우저 검사 | 총 검사 수 |
|---|---|---:|
| `studio` | open-studio, walk, led, video | 10 |
| `camera` | camera-41, orbit, flight, walk, anamorphic, mobile, offline-flight | 13 |
| `legacy` | legacy, night, offline | 9 |
| `signage` | legacy, night, led, anamorphic, signage-sync, offline-sync | 12 |
| `video` | video | 7 |
| `delivery` | mobile, offline, offline-flight, cache | 10 |

[검사 목록](verify-manifest.mjs)에 새 브라우저 검사를 추가할 때 관련 그룹을 하나 이상 지정한다. 그룹 내 중복이나 등록되지 않은 ID가 있으면 실행 전에 알린다.

## 검증기 자체 시험

`node tools/verify.mjs --self-test`는 임시 폴더에 검증기를 복사하고 모의 검사로 성공·실패·중단 상황을 재현한다. CLI 옵션 충돌, 그룹 선택, 재검사 계획, 누락된 결과와 잘못된 보고서 처리를 확인한다. 단독 자체 시험은 일반 실행 이력을 바꾸지 않으므로 바로 이어서 `--failed`를 사용할 수 있다. 브라우저 동작은 실제 통합 검사 및 전체 검사에서 확인한다.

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
| `--full` 또는 인수 생략 | 공통 6개, 자체 시험 1개, Chrome 검사 14개를 합쳐 총 21개 실행 |
| `--only flight` | 빠른 검사와 지정한 Chrome 검사 한 가지. 다른 이름은 `--list`로 확인 |
| open-studio | 주야간 장면 자산, 앵커 1명과 관객 8명의 관절, 4가지 전화기, 근접 보행, 웹·오프라인의 동일 시각 픽셀 재현과 MP4 프레임 시각 |
| legacy, night | 사진 6장, 일괄 저장, 야간 밝기 보정, 우측 하단 가림, 투명 PNG, 레거시와 3D 간 미디어 전달 |
| camera-41, orbit, flight | 카메라 41개와 V4 기준값 대조, 보정 복귀, 오빗·화각·감도, 더블클릭, 시선 방향 W/S, 수평 A/D, 수직 Q/E, 가속과 키 해제 |
| walk | 웹과 단일 HTML에서 보행 시작 위치, 이동·충돌, 터치, 원본 시점 복귀, 영상 출력 중 위치 고정 |
| led, anamorphic | 판별 군중·스마트폰 수, 닷츠 부유·기울기·눈 깜빡임과 시간 재현, LUMI·K-VISION 정면과 측면의 색상 표본, 동아 Front·Back 원본 크기 PNG와 4728 × 5760 전개도 재투영 |
| mobile, offline, offline-flight | 데스크톱 Chrome의 터치 에뮬레이션, 단일 HTML의 레거시·3D 동작과 키보드 이동 |
| video | Chrome OPFS에 합성 영상과 시퀀스를 기록한 뒤 프레임 번호, PTS, 무음, 크기, 다중 소스 동기화, 구도, 오류와 취소 후 재출력을 검사 |
| cache | 최초·재방문 모델 요청, 전체 저장, 네트워크 차단 후 사진과 3D, 변경 파일 갱신 |

실행 목록은 [verify-manifest.mjs](verify-manifest.mjs), 자산 검사는 [verify-assets.mjs](verify-assets.mjs)에 있다. 바꾼 자산에 맞는 통계와 UV 데이터를 갱신하고, 의도적으로 카메라를 바꿀 때는 [기준값](../source/checks/camera-reference.json)과 새 결과를 비교해 변경 사유를 검토한다. 검사기가 기준값을 자동 갱신하지 않는다.

## 결과 읽기

터미널에 출력되는 `.work/verify/run-*/summary.json`에서 검사별 상태·시간·실패 이유·건너뛴 항목을 확인한다. 같은 폴더에 진행 기록, 로그와 선별한 화면 증거를 남긴다. 종료 코드 0은 선택한 검사를 통과한 경우다. 실패하면 첫 오류에 표시된 파일이나 검사 이름부터 확인한다.

재빌드와 브라우저 검사는 `source/.work` 아래의 실행별 임시 복사본에서 수행한다. 배포 루트와 오프라인 HTML을 덮어쓰지 않는다. 뷰어 모듈 비교 시 Vite가 생성하는 모듈 경로 주석만 정규화한다. 커밋 대상 루트와 재빌드한 웹·오프라인 파일은 바이트 단위로 비교한다. 불일치하면 [빌드 방법](../README.md)에 따라 소스와 배포본을 먼저 맞춘다.

검사 대상은 저장소에 포함된 실행 코드와 배포용 자산이다. 모델 재생성용 C++ 컴파일, 외부 Adobe 앱, 실물 전광판, 실기기 색상과 디자인 승인은 별도 검토한다. 폰트는 파일 형식과 길이를 점검한다. 성능 수치는 합격 기준으로 쓰지 않는다.
