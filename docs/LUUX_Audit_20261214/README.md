# 2026년 12월 14일 기술 감사

[V5~V10 개발 로드맵과 프로젝트 통합 방침](../README.md) · [기능 타당성 보고서 열기](https://series341000lunar.github.io/LUUX3DMockup/docs/LUUX_Audit_20261214/LUUX_Feasibility.html) · [통합 기술 검토](Integration_Roadmap.md)

이 폴더는 V4를 기준으로 실시한 시험 기록이다. 이후의 개발 우선순위는 [상위 로드맵](../README.md)에서 관리한다. 보고서에 제안한 기능과 시험용 카메라 설정은 V4 공개판의 새 기능으로 배포되지 않았다.

## 자료 찾기

| 검토 대상 | 자료 | 확인한 범위 |
|---|---|---|
| 기능별 구현 가능성 | [HTML 보고서와 출력량 계산기](LUUX_Feasibility.html) · [장면 측정](scene.json) | 카메라 거리, 화각, PNG 생성 시간, 날씨·교통·AE 연동 구성안. 생성 시간은 해당 PC의 표본이며 디스크 쓰기와 영상 입력은 제외했다. |
| 영상 탐색 | [30fps](compare30.json) · [60fps](compare60.json) | 120장씩 시험했다. 기존 탐색 방식은 각각 40장의 프레임 번호가 달랐고 프레임 중간 시각 탐색은 모두 일치했다. 과거 프레임 드롭의 원인 전체를 규명한 결과는 아니다. |
| 영상 순차 디코딩 | [30fps](sequential30.json) · [60fps](sequential.json) | 두 시험 모두 합성 영상 120장의 순서, 표시 시각과 번호가 일치했다. 장편·실사 영상이나 최종 저장까지 검증한 결과는 아니다. |
| 모델과 저장본 | [비교 코드](compatibility.mjs) · [정점·삼각형·레이어 결과](compatibility.json) | 네 UV 채널과 기존 프로젝트 3개의 읽기·디코딩을 확인했다. 실제 Planar 이미지 비교, Photoshop 왕복, 사본 재열기는 추후 시험한다. |

## 재실행

두 ZIP 파일은 최초 작성 시점의 원본이다. [기능 감사 ZIP](LUUX_Audit.zip)과 [통합 검토 ZIP](Integration_Review.zip) 안의 스크립트는 이동 전 경로를 사용한다. 재실행할 때는 현재 폴더의 `.cjs`, `.mjs`를 사용한다.

Windows에서 Node.js 24, Chrome, H.264 인코딩이 가능한 FFmpeg를 사용했다. 같은 상위 폴더 아래 `LUUX3DMockup`과 `SignagePrevizMaster`를 두고 `LUUX3DMockup/source`에서 `npm ci`로 의존성을 준비한다. Chrome과 FFmpeg 경로는 환경 변수 `CHROME_PATH`, `FFMPEG_PATH`로 지정할 수 있다. `scene.cjs`만 별도로 `Seoul200_v4/Cheonggye_200m.html`이 필요하다. 호환성 검사에는 기존 제작 도구의 모델과 저장본 3개가 필요하다.

아래 PowerShell 예제는 이 문서가 있는 폴더에서 실행한다. 실행 결과를 새 임시 폴더에 기록해 기존 측정값을 보존한다.

```powershell
$audit = (Get-Location).Path
$out = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ("luux-audit-" + [guid]::NewGuid()))
Push-Location $out.FullName
try {
    foreach ($file in 'verify.cjs', 'compatibility.mjs', 'probe.cjs', 'compare30.cjs', 'compare60.cjs', 'decode30.cjs', 'decode.cjs') {
        node (Join-Path $audit $file)
        if ($LASTEXITCODE -ne 0) { throw "검사 실패 $file" }
    }
    if (Test-Path (Join-Path $audit '../../../Seoul200_v4/Cheonggye_200m.html')) {
        node (Join-Path $audit 'scene.cjs')
        if ($LASTEXITCODE -ne 0) { throw '장면 검사 실패' }
    }
    Write-Output $out.FullName
} finally {
    Pop-Location
}
```

`probe.cjs`와 `compare30.cjs`에서 만든 합성 MP4를 뒤의 디코딩 시험에서 사용한다. 순차 디코딩 결과의 `wrong`이 0이고 `frames`가 120개이며 `errors`가 비어 있는지 확인한다. 호환성 결과의 각 프로젝트에서 `ok`가 참인지 확인하고, 채널 및 삼각형 차이는 위의 기준 JSON과 대조한다.
