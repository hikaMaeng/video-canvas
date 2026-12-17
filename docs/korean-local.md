# Video Canvas 한국어판 로컬 실행

`codex/korean` 브랜치는 원본 v0.8.5를 기준으로 한국어 웹 화면과 ApiBond 중계 서비스를 제공한다. Docker Desktop에서 Compose의 `!override`를 지원하는 버전을 사용한다.

## 기존 설치를 유지할 때

설치 폴더에서 Git 원격 저장소만 바꿨다면 컨테이너를 다시 만들 필요가 없다. 웹 코드를 변경한 경우에만 프로젝트 루트에서 다음 명령으로 웹을 교체한다.

```sh
docker compose build web
docker compose up -d --no-deps --no-build --wait web
```

기존 `.env`와 Compose 프로젝트 이름 `video-canvas-ko`를 유지한다. 데이터베이스는 `postgres_data`, 업로드 자료는 `backend_assets`, 에이전트 대화는 `agent_data` 볼륨에 있다. `APP_AI_SECRET_KEY`를 잃으면 기존 모델 키를 복호화할 수 없다. 저장소를 복제해도 볼륨과 비밀값은 복사되지 않는다.

중지할 때는 `docker compose stop`, 다시 실행할 때는 `docker compose start`를 쓴다. 볼륨을 삭제하는 `docker compose down -v`는 실행하지 않는다. 영상 중계기가 임시 작업 번호를 메모리에 보관하므로 생성 중에는 중계기를 재시작하지 않는다.

## 새로 설치할 때

1. 한국어판 브랜치를 복제하고 저장소 루트로 이동한다. 같은 PC에서 기존 설치와 동시에 실행하면 프로젝트 이름과 포트가 겹친다.
2. 새 설치에만 루트의 `.env` 파일을 만든다. 아래 다섯 변수는 각각 다른 난수로 설정한다. 예를 들어 `openssl rand -hex 32`를 다섯 번 실행해 얻은 값을 하나씩 사용한다. 이 파일은 Git에 올리지 않는다.
3. `docker compose config --quiet`로 설정을 확인하고 `docker compose up -d --build --wait`를 실행한다.
4. [로컬 서비스](http://127.0.0.1:38080/)에서 첫 계정을 만든다. 첫 가입자가 최고 관리자다.

| 변수 | 용도 |
| --- | --- |
| `POSTGRES_PASSWORD` | PostgreSQL 비밀번호 |
| `APP_JWT_SECRET` | 로그인 토큰 서명 |
| `APP_AI_SECRET_KEY` | 모델 키 암호화 |
| `AGENT_SERVICE_TOKEN` | 백엔드와 에이전트 사이의 인증 |
| `VC_APIBOND_TOKEN` | 이미지·영상 중계 서비스 인증 |

## 모델 연결

호스트의 ApiBond가 `host.docker.internal:18180`에서 요청을 받아야 한다. 중계 서비스는 Docker 네트워크 내부에서 동작한다. 관리자가 모델 채널과 모델을 등록하고 활성화해야 생성 메뉴에 모델이 나타난다.

- 이미지와 영상은 `apibond-video:8181`로 연결한다. 채널 키에 `VC_APIBOND_TOKEN`과 같은 값을 입력한다. 이미지 요청은 `/v1/images/generations`, 영상 요청은 `/v1/videos`를 사용한다.
- 대본 분석은 `apibond-agent:8182`의 `/v1/chat/completions`를 사용한다. 현재 중계기가 허용하는 모델 ID는 `qwen38-27b`다.

## 한국어 표시와 검사

웹 빌드에서 `web/locales/korean.ts`가 고정 문구를 변환한다. 번역 사전은 `web/locales/ko.json`과 `web/locales/ko-extra.json`이다. 서버에서 만든 이름과 대본 표기는 `web/src/utils/drama/asset-labels.ts`와 `episode-preview.ts`에서 표시할 때만 변환한다. 작품에 저장한 자유 입력, 모델용 프롬프트와 관리자 템플릿 변수에는 원문이 남을 수 있다.

웹 의존성을 설치한 뒤 저장소 루트에서 `bash scripts/check.sh web`을 실행한다. 중계기 테스트 명령은 `node --test scripts/apibond/*.test.mjs`다.
