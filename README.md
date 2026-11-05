# Team Athena — Autonomous AI Agent Workflow Orchestration Platform

**Course:** CIS 641 — Software Engineering  
**Institution:** Grand Valley State University  
**Team Member:** Yogesh Aravind Karthikeya Kancherla  

---

## 1. Project Overview

Athena is an autonomous, full-stack AI agent workflow orchestration platform. Users input high-level, natural language goals, and an AI orchestrator automatically synthesizes an optimal Directed Acyclic Graph (DAG) of actionable tasks. Tasks are assigned to specialized autonomous agents (`Researcher`, `Analyst`, `Writer`, and `Reviewer`), which execute independent tasks concurrently in parallel waves while respecting strict dependency prerequisites.

Key platform features include:
- **Interactive Visual Workflow Designer**: Built with React Flow for drag-and-drop DAG inspection.
- **Strict DAG Topological Validation**: Validates graphs using Kahn's algorithm with automated LLM self-correction.
- **Model Context Protocol (MCP) Tool Integration**: Enforces per-agent tool permission whitelists (`web_search`, `read_file`, `write_file`, `send_email_mock`) with prompt-injection sanitization.
- **Human-in-the-Loop Approval Gates**: Pauses high-impact actions for executive sign-off, payload editing, or rejection.
- **Real-Time WebSocket Telemetry**: Streams live status transitions, token consumption metrics, and run logs.
- **Visual Markdown Report Compiler**: Compiles completed agent outputs into styled executive reports with one-click export.

---

## 2. Directory Layout

```
.
├── artifacts/                # Engineering Design Diagrams (PDFs) & Index
│   ├── ACTIVITY 1.pdf
│   ├── ACTIVITY 2.pdf
│   ├── crc-card-and-class-diagram.pdf
│   ├── use-case-diagram-1.pdf
│   ├── use-case-diagram-2.pdf
│   └── README.md
├── docs/                     # Specifications & Academic Submissions
│   ├── software_requirements_specification_final.md   # Final SRS (60 Requirements)
│   ├── software_requirements_specification.md         # Midterm SRS
│   ├── System Request.pdf
│   ├── Team_Athena_Mid-Term Presentation.pdf
│   ├── proposal-template.md
│   └── README.md
├── meetings/                 # Weekly Team Meeting Minutes
│   └── README.md
├── src/                      # Complete Production Source Code
│   ├── backend/              # FastAPI Application, Groq Client, DAG Engine
│   ├── frontend/             # React 18, TypeScript, React Flow, Markdown Compiler
│   └── README.md
├── tests/                    # Testing Documentation
│   └── README.md
├── website/                  # Project Website Index
│   └── README.md
├── _config.yml               # GitHub Pages Jekyll Configuration
├── index.md                  # Project Web Portal
├── LICENSE                   # GNU General Public License v3.0
└── README.md                 # Primary System Readme
```

---

## 3. Installation & Run Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm
- Valid Groq API key (`https://console.groq.com`)

### Step 1: Environment Setup
```bash
# Clone the repository
git clone https://github.com/kanchery/GVSU-CIS641-ATHENA.git
cd GVSU-CIS641-ATHENA

# Copy example environment configuration
cp .env.example .env
```
Configure your `GROQ_API_KEY` in `.env`:
```ini
GROQ_API_KEY=gsk_your_groq_api_key_here
DEFAULT_MODEL=openai/gpt-oss-20b
JWT_SECRET=super-secret-jwt-key-team-athena-2026
```

### Step 2: Start Backend Server
```bash
# Activate virtual environment
.\.venv\Scripts\activate   # Windows
# source .venv/bin/activate # macOS/Linux

# Install backend requirements
pip install -r src/backend/requirements.txt

# Launch FastAPI server
uvicorn main:app --app-dir src/backend --host 127.0.0.1 --port 8000 --reload
```
Interactive Swagger API documentation is available at `http://127.0.0.1:8000/docs`.

### Step 3: Start Frontend Web UI
In a second terminal:
```bash
cd src/frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your web browser.

---

## 4. Default Seed Credentials & RBAC Access Matrix

| Role | Email | Password | Allowed Capabilities |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@athena.ai` | `admin123` | Full access: design, execute, configure agents, approve gates |
| **Designer** | `designer@athena.ai` | `designer123` | Create goals, customize DAG topologies, configure agents |
| **Manager** | `manager@athena.ai` | `manager123` | Run workflows, monitor live telemetry, inspect tokens |
| **Approver** | `approver@athena.ai` | `approver123` | Human-in-the-loop decision gate: approve, edit, or reject |

*The login page includes single-click demo role switcher buttons for instant evaluator access.*

---

## 5. Five-Minute Evaluator Demo Script

1. **Sign In**: Open `http://localhost:5173` and click **Admin** to log in instantly.
2. **AI Goal Synthesis**: Go to the **Designer** tab, type `Prepare a detailed market analysis report about H&M Brand`, and click **AI Generate**. Watch the 4-node DAG generate on the React Flow canvas.
3. **Execution & Real-Time Monitoring**: Click **Open Live Monitor**. Observe independent tasks executing in parallel, watch telemetry logs stream over WebSockets, and track token consumption.
4. **Human Approval Gate**: When the `Reviewer` task completes generation, the workflow pauses with status `PAUSED`. An amber banner appears with a preview of the drafted report. Click **Approve & Finalize Report**.
5. **View & Export Final Report**: Status changes to `COMPLETED`. Click **View Compiled Report** to view the rich, styled executive report with full table formatting, headers, and bullet points. Toggle between visual report and raw markdown source, or click **Download .md** to save the report locally.
