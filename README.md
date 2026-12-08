# EmoCast: 감정 맞춤 오디오 리더

EmoCast는 긴 글을 들을 때 기계적인 억양으로 몰입하기 어려운 문제를 개선하기 위한 오디오 리더입니다. 문맥에 담긴 감정에 맞춰 목소리 스타일을 조정하고, 대화와 서술을 구분해 더 자연스러운 청취 경험을 만드는 것을 목표로 합니다.

## 현재 프로토타입

이 저장소에는 첫 사용자 흐름을 확인하기 위한 클라이언트 전용 웹 프로토타입이 있습니다.

- 한국어 텍스트를 입력하고 문장별 미리보기를 확인합니다.
- 따옴표로 감싼 문장을 대화, 나머지를 서술로 표시합니다.
- 간단한 한국어 키워드 규칙으로 기쁨, 슬픔, 긴장, 차분함을 표시합니다.
- 브라우저의 기본 `SpeechSynthesis` 음성으로 문장을 순서대로 재생합니다.

감정 분류는 AI 모델이 아닌 키워드 기반 규칙이며, 문맥을 완전히 이해하지 못할 수 있습니다. 감정별 속도와 음높이는 데모용 기본값입니다. 음성 재생 및 한국어 음성의 지원 여부와 품질은 브라우저와 기기에 따라 다릅니다. 텍스트와 오디오는 서버로 전송되거나 저장되지 않습니다.

## 실행

Node.js 20 이상이 필요합니다.

```bash
npm install
npm run dev
```

## 테스트 및 빌드

```bash
npm run lint
npm test
npm run test:coverage
npm run build
```

`npm run test:coverage`는 `src/App.tsx`와 `src/lib`의 statements, branches, functions, lines 각각 80% 미만이면 실패합니다. GitHub Actions는 Node.js 20에서 전체 단위 테스트를 실행하고, V8 provider가 요구하는 Node.js 22와 24에서는 커버리지 임계값도 검사해 OS/Node 조합별 리포트를 7일간 보관합니다. 문서만 바뀐 경우 CI를 건너뛰며, 성공한 `main` 푸시에서 웹 앱 파일이 변경된 경우에만 GitHub Pages 배포를 시도합니다. 캐시 측정 방법과 CI 최적화 내역은 [CI 최적화 리포트](./.github/reports/CI_OPTIMIZATION_REPORT.md)를 참고하세요. PR의 `npm Cache Benchmark` 워크플로에서 cold/warm 설치 시간을 동일한 실행기에서 비교하며, 측정 결과는 `npm-cache-benchmark` 아티팩트로 제공됩니다.

## 프런트엔드 프리뷰 및 Cloud Run 배포

GitHub Pages는 `main` 브랜치의 프로덕션 프런트엔드를 계속 제공합니다. PR별 미리보기는 `netlify.toml`의 Deploy Preview 설정을 사용하는 Netlify Git 연동으로 제공합니다. 저장소를 Netlify 사이트에 연결하고 Deploy Previews를 활성화하면, PR 코드에 배포 토큰을 전달하지 않고 미리보기 URL을 PR에 받을 수 있습니다. PR 작성자와 포크 PR의 빌드·게시 정책은 Netlify 팀 설정에서 제한하세요.

Docker 기반 프로덕션 배포는 GitHub Actions에서 이미지를 빌드해 Artifact Registry에 커밋 SHA 태그로 푸시한 다음 Terraform으로 Cloud Run을 갱신합니다. 시작 및 생존 프로브와 Cloud Monitoring의 1분 간격 `/healthz` 가용성 검사, 2분 이상 지속되는 장애의 알림 정책을 함께 적용합니다. Docker 이미지 빌드와 GHCR 게시 워크플로는 별도로 유지합니다. 세부 전략 및 최초 GCP 설정은 [`deploy/cloud-run/README.md`](./deploy/cloud-run/README.md)를 참고하세요.

## 패키지 배포

`@dla0604/emocast` 패키지는 GitHub Packages의 npm 레지스트리에 배포합니다. `package.json`과 `package-lock.json`의 버전을 함께 올린 뒤 해당 버전과 일치하는 `v` 태그를 푸시하면 배포 워크플로가 실행됩니다.

```bash
npm version patch
git push origin main --follow-tags
```

GitHub Packages에서 설치할 때는 `.npmrc`에 `@dla0604:registry=https://npm.pkg.github.com`를 설정하고, GitHub 인증 토큰에 패키지 읽기 권한을 부여하세요. 컨테이너는 `main` 푸시와 버전 태그에서 `ghcr.io/dla0604/emocast`로 게시하며, PR에서는 게시 전에 컨테이너를 실행해 HTTP 응답을 확인합니다. 로컬 실행은 `docker build -t emocast .` 후 `docker run --rm -p 8080:80 emocast`로 확인할 수 있습니다.

Dependabot은 매주 npm 및 GitHub Actions 업데이트 PR을 만들고 minor/patch 업데이트를 그룹화합니다. 자동 병합은 Dependabot의 minor/patch PR에만 활성화되므로, 저장소의 `main` 브랜치 보호 규칙에서 CI 검사 통과를 필수로 설정하세요. 보안 스캔은 매주 npm audit을 실행하고, `SNYK_TOKEN` 저장소 액션 시크릿이 있으면 Snyk도 실행합니다. 결과는 `security-scan-report` 아티팩트로 저장하고, 취약점이 있으면 이슈를 생성합니다.

## 기능 플래그 및 A/B 테스트

`.env.example`을 `.env`로 복사해 기능 플래그를 설정할 수 있습니다. 감정 레이블, 문장 수, 음성 재생, 분석 버튼 실험의 네 플래그는 기본 활성화되어 있으며 `VITE_FF_<FLAG>`를 `false`로 설정해 끌 수 있습니다. 각 플래그의 `VITE_FF_<FLAG>_ENVIRONMENTS`와 `VITE_FF_<FLAG>_USERS`에는 쉼표로 구분한 허용 환경 및 사용자 ID를 지정할 수 있습니다. 목록을 비우면 해당 기준은 제한하지 않습니다. 환경은 `VITE_APP_ENV`에서 읽으며 기본값은 Vite mode입니다. 사용자 ID는 브라우저의 `localStorage`에 생성되는 익명 ID이며, 직접 타깃팅할 때는 `localStorage.getItem('emocast.userId')`로 확인할 수 있습니다. `VITE_` 설정은 클라이언트 번들에 포함되므로 비밀값이나 접근 제어 용도로 사용하지 마세요.

분석 버튼 카피 실험은 익명 ID를 기준으로 control/treatment에 결정론적으로 50:50 할당하고, 선택한 변형을 브라우저 저장소에 유지합니다. 성공한 비어 있지 않은 분석만 전환으로 기록합니다. `experiment_exposure`와 `experiment_conversion` 이벤트는 시각 정보와 함께 `emocast:analytics` CustomEvent 및 설정된 `window.dataLayer`로 전달됩니다. 이벤트에는 익명 ID, 실험 키, 변형만 포함되며 입력한 텍스트는 전송하지 않습니다. 실제 집계를 위해서는 승인된 분석 도구가 dataLayer 이벤트를 수집하도록 연결해야 합니다.

10개 시나리오 테스트와 LLM 페르소나 합성 피드백은 [`experiments/cta-copy-2026-12/`](./experiments/cta-copy-2026-12/)에서 확인할 수 있습니다. 합성 페르소나는 실제 사용자 인터뷰가 아닙니다. 실제 A/B 실험은 프로덕션 텔레메트리 확인 후 14일간 운영하도록 준비되어 있으며, 주간 GitHub Actions 보고서를 생성합니다. 측정 데이터가 아직 연결되지 않았다면 보고서에 미수집 상태가 명시되고, 합성 평가를 실제 전환 성과로 표시하지 않습니다.

## 향후 제품 방향

향후에는 실제 문맥 기반 감정 분석, 대화 화자 분리, 더 자연스러운 TTS, 오디오 저장과 공유를 검토할 수 있습니다. README에 언급된 OpenAI TTS, ElevenLabs, VITS, KoBERT, FastAPI, PostgreSQL, Next.js/React Native, S3, Docker 등은 후보 기술이며 현재 프로토타입에 연동되어 있지 않습니다.

## DORA 지표

주간 DORA 리포트는 GitHub Actions로 생성됩니다. 자세한 내용은 [DORA 주간 리포트](./DORA_WEEKLY_REPORT.md)를 참고하세요.
