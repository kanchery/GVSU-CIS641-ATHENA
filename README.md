# Team Athena — Autonomous AI Agent Workflow Orchestration Platform

A compact, full-stack autonomous AI agent orchestration platform for college project demonstrations and engineering presentations. 
Athena breaks high-level user goals into structured Directed Acyclic Graphs (DAGs), assigns tasks to specialized agents (Researcher, Analyst, Writer, Reviewer), executes independent tasks in parallel, enforces RBAC and tool security policies, provides real-time telemetry over WebSockets, and features human-in-the-loop approval gates.

---

## System Architecture

```
[ User / React Flow UI ]
         |
         v (REST + WebSockets)
[ FastAPI Backend (main.py) ] <---- JWT + RBAC (admin, designer, manager, approver)
         |
         +---> [ Orchestrator (orchestrator.py) ]
         |         * Goal -> Pydantic TaskGraphPlan
         |         * Kahn's algorithm cycle & dependency validation
         |         * Self-correction LLM retry feedback loop
         |
         +---> [ Execution Engine (executor.py) ]
         |         * Parallel wave execution (asyncio.gather / LangGraph)
         |         * Step & Token safeguards (25 steps, 50k tokens)
         |         * Checkpointing after every task to SQLite
         |         * Exponential backoff retries & downstream-only reruns
         |         * Human Approval Gate (pauses workflow for reviewer sign-off)
         |
         +---> [ Agent & Tool Layer (agents.py, tools.py) ]
         |         * Researcher, Analyst, Writer, Reviewer configurations
         |         * MCP Tool server (web_search, read_file, write_file, send_email_mock)
         |         * Per-agent permission enforcement (unauthorized denials logged)
         |         * Prompt injection sanitization boundary
         |         * Tool execution response cache
         |
         +---> [ LLM Gateway (llm.py) ]
                   * Groq API (openai/gpt-oss-20b)
                   * 2-slot concurrency semaphore
                   * 429 rate limit backoff honoring retry-after
                   * Reasoning tag cleanup (<think> stripped)
```

---

## Quick Setup & Run Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+ & npm

### Backend Setup
```bash
# 1. Create and activate a Python virtual environment
python -m venv .venv
# On Windows:
.\.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

# 2. Install dependencies
pip install -r backend/requirements.txt

# 3. Configure environment
# Copy example if not present
cp .env.example .env

# 4. Start the backend server
uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000 --reload
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.

---
