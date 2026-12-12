
# Athena Source Code Architecture

This directory houses the complete source code for the Autonomous AI Agent Workflow Orchestration Platform (Team Athena).

## Directory Structure

```
src/
├── backend/                  # FastAPI Backend Application
│   ├── main.py               # REST API endpoints, JWT auth, WebSocket streaming
│   ├── models.py             # SQLAlchemy models, Pydantic schemas, seed users/agents
│   ├── llm.py                # Centralized Groq API client with concurrency limits & backoff
│   ├── orchestrator.py       # Natural language goal -> Task DAG (Kahn's cycle validation)
│   ├── executor.py           # Wave-based parallel execution engine & approval gates
│   ├── agents.py             # Autonomous agent runner (Researcher, Analyst, Writer, Reviewer)
│   ├── tools.py              # Local tool registry, permission checks, caching & input filtering
│   └── requirements.txt      # Python dependencies
│
└── frontend/                 # React 18 + TypeScript (Vite) Application
    ├── src/
    │   ├── App.tsx           # Layout, authentication, and demo role selection
    │   ├── Designer.tsx      # React Flow visual DAG designer
    │   ├── Dashboard.tsx     # Real-time WebSocket telemetry monitor & Markdown report compiler
    │   ├── Agents.tsx        # Visual agent parameter and tool permission configuration
    │   ├── api.ts            # Typed REST and WebSocket communication client
    │   ├── main.tsx          # Application entry point
    │   └── index.css         # Tailwind styles & Markdown visualization CSS
    ├── index.html            # Single page app template
    ├── package.json          # Node dependencies
    ├── vite.config.ts        # Vite build and proxy configuration
    ├── tailwind.config.js    # Tailwind styling configuration
    └── tsconfig.json         # TypeScript configuration
```

---

## Running the Application

For prerequisites, environment configuration, backend startup, and frontend startup, follow the [Installation & Run Instructions](../README.md#installation--run-instructions) in the main repository README.

Once both servers are running, the application can be accessed at:

- **Frontend:** http://localhost:5173
- **Backend API Documentation:** http://127.0.0.1:8000/docs
- **Backend Health Check:** http://127.0.0.1:8000/health

Refer to the [Application Demonstration](../README.md#application-demonstration) section for instructions on running a sample workflow.

---

## Related Documentation & Deliverables

- **[Final Software Requirements Specification (Final SRS)](../docs/software_requirements_specification_final.md)**
- **[Design Diagrams & Artifacts Catalog](../artifacts/README.md)**
- **[Testing Documentation](../tests/README.md)**
- **[Repository Main README](../README.md)**
- **[Term Project Web Portal](../index.md)**
