# Autonomous AI Agent Workflow Orchestration Platform

**Course:** CIS 641 — System Analysis and Design<br>
**Team:** Athena<br>
**Team Member:** Yogesh Aravind Karthikeya Kancherla<br>
**GitHub Repository:** [https://github.com/kanchery/GVSU-CIS641-ATHENA](https://github.com/kanchery/GVSU-CIS641-ATHENA)

---

## Project Overview

This project is an enterprise-grade autonomous AI agent workflow orchestration platform that enables multiple specialized AI agents to collaborate seamlessly on complex knowledge-work tasks. A user enters an overall high-level goal, and an AI orchestrator decomposes the goal into a structured Directed Acyclic Graph (DAG) of actionable tasks.

These tasks are assigned to specialized agents (`Researcher`, `Analyst`, `Writer`, and `Reviewer`) and executed sequentially or concurrently in parallel waves based on prerequisite dependencies. The platform provides real-time telemetry over WebSockets, enforces strict tool security via the Model Context Protocol (MCP), provides topological DAG cycle validation via Kahn's algorithm, incorporates human-in-the-loop approval gates for critical actions, and compiles synthesized outputs into interactive, styled executive Markdown reports.

---

## Main Features

- **Interactive Workflow Designer**: React Flow visual DAG canvas to inspect tasks, dependencies, and assigned agents.
- **AI Orchestration & Goal Decomposition**: Automatic goal-to-DAG breakdown with Kahn's algorithm cycle detection and LLM self-correction.
- **Parallel Task Execution**: Wave-based execution running independent tasks concurrently via `asyncio.gather`.
- **Model Context Protocol (MCP) Tools**: Per-agent tool whitelisting (`web_search`, `read_file`, `write_file`, `send_email_mock`) with prompt-injection defense.
- **Human-in-the-Loop Governance**: Pauses high-impact actions for executive sign-off, live payload editing, or rejection.
- **Real-Time Monitoring & Telemetry**: WebSocket streaming of task status transitions, run logs, and token metrics.
- **Compiled Markdown Visualizer**: Formats and styles synthesized agent reports with one-click `.md` export.

---

## Project Documents

- **[Final Software Requirements Specification (Final SRS)](docs/software_requirements_specification_final.md)**
- **[Midterm Software Requirements Specification](docs/software_requirements_specification.md)**
- **[System Request Document (PDF)](docs/System%20Request.pdf)**
- **[Team Athena Midterm Presentation Slides (PDF)](docs/Team_Athena_Mid-Term%20Presentation.pdf)**
- **[Formal Project Proposal Template](docs/proposal-template.md)**
  
- **[Team Athena Final Presentation (PDF)](docs/Team_Athena_Final_Presentation.pdf)**

---

## Project Diagrams & Artifacts

- **[Use Case Diagram 1 (PDF)](artifacts/use-case-diagram-1.pdf)**
- **[Use Case Diagram 2 (PDF)](artifacts/use-case-diagram-2.pdf)**
- **[Activity Diagram 1: DAG Synthesis (PDF)](artifacts/ACTIVITY%201.pdf)**
- **[Activity Diagram 2: Execution Engine (PDF)](artifacts/ACTIVITY%202.pdf)**
- **[CRC Card and Class Diagram (PDF)](artifacts/crc-card-and-class-diagram.pdf)**
- **[Artifacts Catalog Readme](artifacts/README.md)**
- **[Class And Object Diagram (PDF)](artifacts/Class%20And%20Object%20Diagram.pdf)**
  
---

## Student Website

- [Yogesh Aravind Karthikeya Kancherla](https://kanchery.github.io/CIS641-HW2-Kancherla/)
