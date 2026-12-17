# Video Canvas CLI 사용법

터미널에서 캔버스를 편집하고 생성 작업을 추적하려면 CLI를 설치하세요. `vc`와 `video-canvas-cli`는 같은 명령입니다. 베타 버전에서는 출력 형식과 안내 문구가 바뀔 수 있습니다.

## 설치와 로그인

Node.js 22.18 이상이 필요합니다. CLI 안내 페이지에서 운영체제에 맞는 설치 명령을 복사하세요. 설치 스크립트는 배포 파일의 SHA-256을 확인하고 스킬까지 설치합니다. npm으로 직접 설치하거나 업데이트할 때는 다음 명령을 사용하세요.

```sh
npm i -g https://github.com/zaylora/video-canvas/releases/latest/download/video-canvas-cli.tgz
vc version
vc skill install
```

다른 도구에서 스킬을 쓰려면 `vc skill install --to <폴더>`로 설치 경로를 지정하세요. CLI 삭제 명령은 `npm uninstall -g video-canvas-cli`입니다.

로컬 서비스에 처음 접속할 때는 아래 명령을 실행하세요. 다른 서버를 쓴다면 해당 서버 주소를 입력합니다.

```sh
vc login --base http://127.0.0.1:38080
vc whoami
```

브라우저에 표시된 코드가 터미널의 코드와 같은지 확인한 뒤 허용하세요. 브라우저가 열리지 않으면 `vc login --no-open`을 실행하고 표시된 주소로 이동하세요. 스크립트에 비밀번호를 넣을 필요가 없습니다.

`--base`는 환경 변수 `VC_API_BASE`보다 우선합니다. 인증 정보는 로그인한 사이트에서만 유효합니다. 다른 서버로 바꾸려면 해당 주소로 다시 로그인하세요. `vc logout`은 로컬 인증 정보를 삭제합니다. 서버 세션은 만료되거나 비밀번호를 변경할 때까지 유효합니다.

## 캔버스 조회와 백업

아래 예시에서 대문자로 표시한 CODE, NODE, MODEL, ID 등은 실제 값으로 바꾸세요. 캔버스 번호와 현재 버전은 목록과 상세 화면에서 확인하세요.

```sh
vc canvas list --page 1 --page-size 20
vc canvas get CODE
vc canvas create --title "첫 영상"
vc canvas export CODE -o backup.json
vc canvas import backup.json
```

생성과 가져오기를 진행하려면 터미널에서 내용을 확인하고 `yes`를 입력하세요. 가져오기는 새 캔버스를 만듭니다. 내보낸 문서에는 소재 참조가 들어 있습니다. 다른 서버로 옮길 때는 원본 소재에 접근할 수 있는지도 확인하세요.

## 노드 편집과 저장

```sh
vc canvas node add CODE --kind script --label "도입" --text "첫 장면"
vc canvas node set CODE NODE --text "수정한 문장"
vc canvas node rm CODE NODE
```

노드를 삭제하면 연결선과 스토리보드의 참조도 정리됩니다. 실행 전 터미널에서 변경 내용을 확인하세요.

그래프 전체를 수정하려면 먼저 `graph`로 노드와 연결선을 저장하세요. 파일을 편집한 뒤 조회 당시의 버전 번호를 `--revision`에 넣으세요. 아래의 3은 예시입니다.

```sh
vc canvas graph CODE -o graph.json
vc canvas save CODE --payload graph.json --revision 3
```

버전 충돌이 나면 최신 그래프를 다른 파일로 받아 변경 사항을 합치세요. `save`에는 그래프 파일을 사용하고, `export`로 만든 백업은 `import`로 여세요.

## 모델, 크레딧과 생성 작업

```sh
vc model list --kind video
vc model show MODEL
vc credits
vc asset upload shot.png
```

모델 종류는 `image`, `video`, `audio`, `text`입니다. 생성 요청을 보내면 비용이 발생할 수 있습니다. 먼저 모델별 단가와 필수 매개변수, 참조 이미지 한도를 확인하세요.

```sh
vc generate video --model MODEL --canvas CODE --node NODE --prompt "해 뜨는 바다" --ref-image ID --wait
vc task get TASK
vc task wait TASK --timeout 600 --interval 3
```

`--ref-image`에는 업로드한 소재 ID를 넣습니다. 모델별 옵션은 `--param 이름=값`, 중첩된 입력은 `--input @input.json`으로 전달하세요. `--wait`를 생략하면 작업 번호가 바로 표시됩니다. 대기 시간이 지나도 서버 작업은 계속되므로 다시 요청하기 전에 기존 번호를 조회하세요.

### Seedance 이미지 등록

`vc asset filing targets`로 지원 대상을 확인하세요. `check`로 등록 여부를 조회하고 `preview`에서 대상을 검토한 다음에만 `submit`으로 제출하세요. 처리 과정은 `list`, `batches`, `status`로 확인합니다.

```sh
vc asset filing check --model MODEL --asset-id 123
vc asset filing preview --model MODEL --asset-id 123 --new-human "주인공"
vc asset filing status BATCH_ID --wait
```

## 에이전트와 숏드라마

```sh
vc agent run CODE --message "첫 장면의 구도를 설명해 줘" --watch
vc agent events SESSION --after 0
vc agent approve APPROVAL --items 0,1
vc agent cancel RUN
```

`--selection`에 노드 ID를 쉼표로 구분해 넣고 `--budget`으로 이번 실행의 크레딧 한도를 정하세요. `--watch`는 답변이 오거나 승인이 필요할 때까지 기다립니다. 비용과 변경 범위를 확인한 뒤 원하는 항목만 승인하세요.

```sh
vc drama list
vc drama get CODE --episodes 10
vc drama units CODE --from 1 --to 20
vc drama unit CODE UNIT
vc drama jobs CODE --active
vc drama job-cancel CODE --job ID
```

회차를 모두 보려면 `--episodes 0`을 사용하세요. 마지막 명령은 지정한 작업을 취소합니다.

## 스크립트 출력과 오류 해결

`vc canvas list --json`은 표준 출력에 성공하면 `{"ok":true,"data":…}`, 실패하면 `{"ok":false,"error":…}` 형식으로 한 줄을 씁니다. `canvas graph`와 `canvas export`에서 `-o -`로 파일 내용을 표준 출력에 보낼 때는 `--json`을 함께 쓸 수 없습니다.

| 종료 코드 | 의미                    | 확인할 내용                           |
| --------- | ----------------------- | ------------------------------------- |
| 0         | 성공                    | 결과 데이터 확인                      |
| 1         | 서버 또는 네트워크 오류 | 사이트 주소, 로그인 상태, 크레딧 확인 |
| 2         | 잘못된 명령 또는 인수   | 명령의 `--help` 확인                  |
| 3         | 대기 시간 초과          | `task get`으로 진행 상태 확인         |
| 4         | 사용자 확인 취소        | 변경할 항목 검토                      |

버전 확인을 끄려면 `--no-update-check` 또는 `VC_NO_UPDATE_CHECK=1`을 사용하세요. 운영 권한이 있는 경우 `vc trace pull --since 7d`, `vc trace show RUN`, `vc trace compare --by harness_key --since 30d`로 실행 기록을 분석하세요. 기록에는 사용자가 입력한 원문이 포함될 수 있으므로 외부에 공유하지 마세요.
