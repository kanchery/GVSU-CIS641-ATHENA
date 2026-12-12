
# Team Athena — Autonomous AI Agent Workflow Orchestration Platform

**Course:** CIS 641 — System Analysis and Design  
**Institution:** Grand Valley State University  
**Team Member:** Yogesh Aravind Karthikeya Kancherla

---

## Project Overview

Athena is an autonomous, full-stack AI agent workflow orchestration platform. Users provide high-level natural-language goals, and an AI orchestrator generates a Directed Acyclic Graph (DAG) of actionable tasks.

Tasks are assigned to specialized autonomous agents (`Researcher`, `Analyst`, `Writer`, and `Reviewer`), which execute independent tasks concurrently while respecting prerequisite dependencies.

Athena combines automated workflow planning, specialized agent execution, human oversight, real-time monitoring, and structured report generation within a unified application.

## Key Features

- **Interactive Visual Workflow Designer:** Built with React Flow for visual inspection of tasks, dependencies, and assigned agents.
- **DAG Topological Validation:** Validates task graphs using Kahn's algorithm with automated LLM correction.
- **Specialized AI Agents:** Researcher, Analyst, Writer, and Reviewer agents with configurable model settings and system prompts.
- **Parallel Task Execution:** Executes independent tasks concurrently using Python asynchronous scheduling.
- **Local Tool Management:** Enforces per-agent tool permissions (`web_search`, `read_file`, `write_file`, `send_email_mock`) with response caching and filtering of recognized prompt injection patterns.
- **Human-in-the-Loop Approval Gates:** Requests human sign-off for designated tasks, supporting approval, output editing, and rejection.
- **Real-Time Workflow Monitoring:** Provides WebSocket-based status updates, execution logs, and token consumption metrics.
- **Checkpointing and Task Recovery:** Supports SQLite persistence, automatic retries, and selective task recovery.
- **Visual Markdown Report Compiler:** Compiles recorded agent outputs into formatted reports with visual rendering and Markdown export.
- **Authentication and Authorization:** Implements JWT authentication and role-based authorization.

---

## Technology Stack

| Component | Technology |
| :--- | :--- |
| Frontend | React, TypeScript, Vite, React Flow, Tailwind CSS |
| Backend | Python, FastAPI, SQLAlchemy, Pydantic |
| Database | SQLite |
| AI Inference | Groq API and OpenAI-compatible Python SDK |
| Workflow Execution | Directed Acyclic Graphs and Python asyncio |
| Graph Validation | Kahn's Topological Sorting Algorithm |
| Communication | REST API and WebSockets |
| Authentication | JWT and bcrypt |
| Report Rendering | Markdown and marked |
| Documentation Hosting | GitHub Pages and Jekyll |

---

## Directory Layout

```text
GVSU-CIS641-ATHENA/
├── artifacts/
│   ├── ACTIVITY 1.pdf
│   ├── ACTIVITY 2.pdf
│   ├── crc-card-and-class-diagram.pdf
│   ├── Class And Object Diagram.pdf
│   ├── use-case-diagram-1.pdf
│   ├── use-case-diagram-2.pdf
│   └── README.md
├── docs/
│   ├── software_requirements_specification_final.md
│   ├── software_requirements_specification.md
│   ├── System Request.pdf
│   ├── Team_Athena_Mid-Term Presentation.pdf
│   ├── Team_Athena_Final_Presentation.pdf
│   ├── proposal-template.md
│   └── README.md
├── meetings/
│   └── README.md
├── src/
│   ├── backend/
│   ├── frontend/
│   └── README.md
├── tests/
│   ├── README.md
│   └── test_core.py
├── website/
│   └── README.md
├── .env.example
├── .gitignore
├── _config.yml
├── index.md
├── LICENSE
└── README.md
```

---

## Installation & Run Instructions

### Prerequisites

Ensure the following are installed or available:

- Git
- Python 3.12
- Node.js 24 and npm
- Google Chrome or a modern desktop browser
- Internet connection
- A valid Groq API key
- Available local ports 8000 and 5173

The installation has been verified using Python 3.12 and Node.js 24.

A Groq API key can be obtained from the [Groq Console](https://console.groq.com/).

### Step 1: Clone the Repository

```bash
git clone https://github.com/kanchery/GVSU-CIS641-ATHENA.git
cd GVSU-CIS641-ATHENA
```

### Step 2: Configure Environment Variables

For a fresh installation, create a local `.env` file from the provided `.env.example` template.

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS/Linux:**

```bash
cp .env.example .env
```

Open the `.env` file in a text editor and configure the following values:

```ini
GROQ_API_KEY=your_groq_api_key_here
DEFAULT_MODEL=openai/gpt-oss-20b
JWT_SECRET=your_private_random_secret_here
```

Replace the API key and JWT secret placeholders with your own values.

Save the file before starting the backend. Keep the `.env` file local to protect application credentials.

### Step 3: Start the Backend Server

Run the following commands from the repository root.

**Windows PowerShell:**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r src/backend/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --app-dir src/backend --host 127.0.0.1 --port 8000
```

**macOS/Linux:**

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r src/backend/requirements.txt
.venv/bin/python -m uvicorn main:app --app-dir src/backend --host 127.0.0.1 --port 8000
```

Keep the backend terminal running.

Verify that the backend is operational by opening:

http://127.0.0.1:8000/health

The expected response includes `"status": "ok"`.

Interactive FastAPI documentation is available at:

http://127.0.0.1:8000/docs

### Step 4: Start the Frontend

Open a second terminal from the repository root while keeping the backend running.

**Windows PowerShell:**

```powershell
cd src/frontend
npm.cmd ci
npm.cmd run dev
```

**macOS/Linux:**

```bash
cd src/frontend
npm ci
npm run dev
```

The Vite development server should display:

```text
Local: http://localhost:5173/
```

If the Vite command cannot locate Node.js on Windows and Node.js is installed in its default location, execute the following from `src/frontend`:

```powershell
& 'C:\Program Files\nodejs\node.exe' .\node_modules\vite\bin\vite.js
```

Keep the frontend terminal running.

### Step 5: Access the Application

Open the following URL in your browser:

http://localhost:5173

The login interface provides four Quick Switch Demo Roles:

- Admin
- Designer
- Manager
- Approver

Select the **Admin** demo role to explore workflow generation, monitoring, agent configuration, and human approval features.

Both backend and frontend terminals must remain running while using Athena.

---

## Application Demonstration

The following procedure demonstrates Athena's core workflow capabilities.

1. Sign in using the Admin demo role.
2. Open the Workflow Designer.
3. Enter a prompt of choice or the following demonstration prompt:

   > Write a short report on the benefits and risks of AI assistants in universities. Analyze benefits and risks in parallel, combine the findings, and require human approval before finalizing. Use general examples.

4. Click **AI Generate** to generate the workflow graph.
5. Click **Open Live Monitor** to observe task execution.
6. Review the assigned agents, task statuses, execution logs, and token usage.
7. When the human approval gate appears, review the generated output.
8. Select **Approve & Finalize Report**.
9. Wait for the workflow to complete.
10. Select **View Compiled Report** to inspect, copy, or download the generated Markdown report.

If necessary, select **Refresh** in the workflow monitor to retrieve the latest workflow status.

This demonstration illustrates AI-powered workflow generation, parallel task execution, context propagation, human oversight, monitoring, and report compilation.

The local demonstration uses simulated web-search and email tool responses. Live AI inference requires a valid Groq API key and available API quota.

---

## Project Documentation

- [Final Software Requirements Specification](docs/software_requirements_specification_final.md)
- [Midterm Software Requirements Specification](docs/software_requirements_specification.md)
- [System Request Document (PDF)](docs/System%20Request.pdf)
- [Midterm Presentation (PDF)](docs/Team_Athena_Mid-Term%20Presentation.pdf)
- [Final Project Presentation (PDF)](docs/Team_Athena_Final_Presentation.pdf)
- [Design Artifacts Catalog](artifacts/README.md)
- [Source Code Documentation](src/README.md)
- [Testing Documentation](tests/README.md)
- [Project Website](https://kanchery.github.io/GVSU-CIS641-ATHENA/)

---

## License

This project is licensed under the [GNU General Public License v3.0](LICENSE).
