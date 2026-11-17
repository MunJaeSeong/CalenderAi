# CalenderAi

# 기술 스택(Technology Stack)

| 영역 | 추천 기술 | 역할 |
| :--- | :--- | :--- |
| **프로그래밍 언어** | Python | AI, Agent, 백엔드 개발 |
| | TypeScript | 모바일 App 개발 |
| **모바일 App** | React Native + Expo | Android/iOS 애플리케이션 |
| **백엔드** | FastAPI | App ↔ AI ↔ DB API 서버 |
| **DB** | Supabase PostgreSQL | 사용자·일정·대화 데이터 저장 |
| **Vector DB** | pgvector | RAG용 임베딩 저장 및 검색 |
| **AI 모델** | OpenAI GPT-5.6 계열 | 자연어 이해, 추론, 일정 관리 |
| **음성 → 텍스트** | GPT-4o Transcribe / GPT-Transcribe | 음성 인식 |
| **텍스트 → 음성** | GPT-4o Mini TTS | AI 응답 음성 출력(선택) |
| **Embedding** | OpenAI Embeddings | RAG용 벡터 생성 |
| **AI Agent** | LangChain.js (기기 로컬) + OpenAI Tool Calling | 앱 안에서 자연어 일정 CRUD. FastAPI를 거치지 않음 |
| **RAG** | pgvector + PostgreSQL | 일정/사용자 정보 검색 |
| **인증** | Supabase Auth | 로그인/회원가입 |
| **파일 저장** | Supabase Storage | 프로필 이미지, 음성 파일 등 |
| **배포** | Railway / Render / AWS | FastAPI 서버 |
| **App 배포** | Expo EAS | Android/iOS 빌드 및 배포 | 
| **버전 관리** | Git + GitHub | 협업 및 코드 관리 |

## 프로젝트 실행

### FastAPI 백엔드

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

`backend/.env`에 Supabase `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`를 넣어야 합니다. 자세한 내용은 `backend/README.md`를 참고하세요.

API 문서는 `http://127.0.0.1:8000/docs`에서 확인할 수 있습니다.

### React Native + Expo 모바일 앱

```powershell
cd mobile
npm install
copy .env.example .env
npm start
```

`mobile/.env`의 `EXPO_PUBLIC_OPENAI_API_KEY`는 일정 도우미가 기기에서 OpenAI를 직접 부를 때 씁니다. 키를 넣은 뒤 개발 서버를 다시 시작하세요. 도우미 탭에서 일정 조회, 추가, 수정, 삭제만 처리하고, 그 외 질문은 거절합니다.
