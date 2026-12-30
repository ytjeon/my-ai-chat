# Gemma 4 + Ollama AI Chat

로컬 컴퓨터에 기본 설정으로 설치된 **Ollama (`http://127.0.0.1:11434`)** 와 **Gemma 4** 모델을 사용하기 위한 AI 채팅 애플리케이션입니다.  
웹 앱은 물론 **Windows 11 전용 데스크톱 앱(`.exe`)** 으로도 빌드하여 실행할 수 있습니다.

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite, Google Material UI (MUI v7) |
| **Backend** | Node.js (v22+/v24+), Express 5, TypeScript, Node 내장 SQLite (`node:sqlite`) |
| **Desktop App** | Electron + `electron-builder` (Windows 11 NSIS 설치파일 & 무설치 포터블 `.exe`) |
| **LLM Runtime** | Ollama 기본 REST API (`/api/tags`, `/api/chat`, `/api/version`) |

## 주요 기능

- **3가지 비주얼 테마**: **Light** / **Dark** / **Retro CRT** (*Alien* MU/TH/UR 6000 스타일 블랙 배경 + 형광 그린 + `NeoDunggeunmo Code` PC 통신 글씨체 + 유니코드 괘선/ASCII 테이블 & `⌜ ⌝` 폼 프레임)
- **Gemma 4 자동 감지 & 모델 전환**: Ollama에 설치된 모델 목록을 자동으로 불러오며 `gemma4` 계열 모델을 우선 선택합니다.
- **실시간 스트리밍 응답 + 중지**: SSE 스트리밍과 `AbortController` 연동으로 응답을 실시간 표시하고 언제든 중지할 수 있습니다.
- **생각 과정 (Thinking) 패널**: Gemma 4의 추론 과정(`thinking`)을 접이식 패널로 확인할 수 있으며, 상단에서 켜고 끌 수 있습니다.
- **멀티모달 이미지 첨부**: 파일 선택, 드래그 앤 드롭, 클립보드 붙여넣기(`Cmd/Ctrl+V`)로 이미지를 첨부해 질문할 수 있습니다.
- **대화 기록 로컬 저장**: 모든 대화 내역과 설정이 로컬 SQLite DB(웹 실행 시 `backend/data/chat.db`, Windows 앱 실행 시 `%APPDATA%\Gemma 4 Chat\chat.db`)에 영구 저장됩니다.

## 웹 개발 / 실행 방법

```bash
# 최초 의존성 설치
npm run install:all

# 개발 모드 (Frontend + Backend 동시 실행)
npm run dev
# → 웹 UI: http://localhost:5173

# 프로덕션 단일 서버 실행
npm run build
npm start
# → 웹 UI: http://127.0.0.1:3001
```

## Windows 11 실행 프로그램 (`.exe`) 빌드 방법

### 방법 A. GitHub Actions 자동 빌드 (맥북에서도 윈도우 `.exe` 생성 가능)
1. 이 저장소를 GitHub에 푸시합니다.
2. GitHub 저장소의 **Actions** 탭 → **Build Windows 11 App (.exe)** → **Run workflow** 버튼을 클릭합니다.
   - 또는 버전 태그를 푸시하면(`git tag v1.0.0 && git push origin v1.0.0`) **Releases** 페이지에 `.exe`가 자동 첨부됩니다.
3. 완료 후 Artifacts에서 아래 2개 파일을 다운로드합니다:
   - `Gemma 4 Chat Setup 1.0.0.exe` (Windows 11 설치형 인스톨러)
   - `Gemma 4 Chat-1.0.0-portable.exe` (설치 없이 바로 실행하는 포터블 `.exe`)

### 방법 B. Windows 11 PC에서 직접 빌드
```powershell
npm run install:all
npm run build:win
```
빌드가 끝나면 `release\` 폴더에 설치형 `.exe`와 포터블 `.exe`가 생성됩니다.
