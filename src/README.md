# Athena Source Code Architecture

This directory houses the complete source code for the Autonomous AI Agent Workflow Orchestration Platform (Team Athena).

## Directory Structure

```
src/
├── backend/                  # FastAPI Backend Application
│   ├── main.py               # REST API endpoints, JWT auth, WebSocket streaming
│   ├── models.py             # SQLAlchemy models, Pydantic schemas, seed users/agents
│   ├── llm.py                # Centralized Groq API client with rate-limiting & backoff
│   ├── orchestrator.py       # Natural language goal -> Task DAG (Kahn's cycle validation)
│   ├── executor.py           # Wave-based parallel execution engine & approval gates
│   ├── agents.py             # Autonomous agent runner (Researcher, Analyst, Writer, Reviewer)
│   ├── tools.py              # MCP tool server, permission checks, injection sanitizer
│   └── requirements.txt      # Python dependencies
│
└── frontend/                 # React 18 + TypeScript (Vite) Application
    ├── src/
    │   ├── App.tsx           # Layout, auth, and instant demo role switcher
    │   ├── Designer.tsx      # React Flow interactive visual DAG designer
    │   ├── Dashboard.tsx     # Real-time WebSocket telemetry monitor & Markdown report compiler
    │   ├── Agents.tsx        # Visual agent parameter and tool permission configuration
    │   ├── api.ts            # Typed REST and WebSocket communication client
    │   ├── main.tsx          # Application entry point
    │   └── index.css         # Tailwind styles & Markdown visualization CSS
    ├── index.html            # Single page app template
    ├── package.json          # Node dependencies
    ├── vite.config.ts        # Vite build and proxy configuration
    ├── tailwind.config.js    # Tailwind styling config
    └── tsconfig.json         # TypeScript strict configuration
```

## Running the Application

### 1. Backend
```bash
cd src/backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend
```bash
cd src/frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your web browser.

---

## Related Documentation & Deliverables

- **[Final Software Requirements Specification (Final SRS)](../docs/software_requirements_specification_final.md)**
- **[Design Diagrams & Artifacts Catalog](../artifacts/README.md)**
- **[Repository Main Readme](../README.md)**
- **[Term Project Web Portal](../index.md)**
