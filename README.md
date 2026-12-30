# Gemma 4 + Ollama AI Chat

로컬 컴퓨터에 기본 설정으로 설치된 **Ollama (`http://127.0.0.1:11434`)** 와 **Gemma 4** 모델을 사용하기 위한 웹 AI 채팅 애플리케이션입니다.

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Google Material UI (MUI v7) |
| **Backend** | Node.js (v24+), Express 5, TypeScript, Node 내장 SQLite (`node:sqlite`) |
| **LLM Runtime** | Ollama 기본 REST API (`/api/tags`, `/api/chat`, `/api/version`) |

## 주요 기능

- **Gemma 4 자동 감지 & 모델 전환**: Ollama에 설치된 모델 목록을 자동으로 불러오며 `gemma4` 계열 모델을 우선 선택합니다.
- **실시간 스트리밍 응답 + 중지**: SSE(Server-Sent Events) 스트리밍과 `AbortController` 연동으로 응답을 실시간 표시하고 언제든 중지할 수 있습니다.
- **생각 과정 (Thinking) 패널**: Gemma 4의 추론 과정(`thinking`)을 접이식 패널로 확인할 수 있으며, 상단에서 켜고 끌 수 있습니다.
- **멀티모달 이미지 첨부**: 파일 선택, 드래그 앤 드롭, 클립보드 붙여넣기(`Cmd/Ctrl+V`)로 이미지를 첨부해 질문할 수 있습니다.
- **마크다운 & 코드 하이라이팅**: GFM 표, 코드 블록 구문 강조, 원클릭 코드 복사 기능을 제공합니다.
- **대화 기록 로컬 저장**: 모든 대화 내역과 설정이 로컬 SQLite DB (`backend/data/chat.db`)에 영구 저장됩니다.
- **라이트 / 다크 모드 & 시스템 설정**: Material Design 기반 라이트/다크 테마, 시스템 프롬프트, Temperature, Top-P, Ollama 서버 주소 설정을 지원합니다.

## 실행 방법

### 1. 사전 준비 (Ollama 실행 확인)

Ollama가 기본 설정(`127.0.0.1:11434`)으로 실행 중이고 `gemma4` 모델이 설치되어 있어야 합니다.

```bash
ollama list
# gemma4 모델이 없다면:
ollama pull gemma4
```

### 2. 개발 모드로 실행 (Frontend + Backend 동시 실행)

```bash
npm run dev
```

- **웹 채팅 UI**: http://localhost:5173
- **백엔드 API**: http://127.0.0.1:3001

### 3. 프로덕션 빌드 후 단일 서버로 실행

```bash
npm run build
npm start
```

빌드 후에는 http://127.0.0.1:3001 하나에서 프론트엔드와 백엔드가 함께 동작합니다.
