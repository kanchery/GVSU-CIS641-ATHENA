
# Autonomous AI Agent Workflow Orchestration Platform

**Course:** CIS 641 — System Analysis and Design  
**Team:** Athena  
**Team Member:** Yogesh Aravind Karthikeya Kancherla  
**GitHub Repository:** [Team Athena Repository](https://github.com/kanchery/GVSU-CIS641-ATHENA)

---

## Project Overview

Athena is a full-stack AI agent workflow orchestration platform that enables specialized AI agents to collaborate on complex, multi-step tasks.

A user enters a high-level natural-language goal, and an AI orchestrator generates a structured Directed Acyclic Graph (DAG) of actionable tasks. These tasks are assigned to specialized agents (`Researcher`, `Analyst`, `Writer`, and `Reviewer`) and executed according to their prerequisite dependencies.

The platform combines automated workflow planning, parallel task execution, human oversight, real-time monitoring, and structured Markdown report generation.

---

## Main Features

- **Interactive Workflow Designer:** React Flow-based workflow visualization for inspecting tasks, dependencies, and assigned agents.
- **AI Orchestration:** Automatic goal decomposition, task assignment, and DAG validation using Kahn's algorithm.
- **Parallel Task Execution:** Concurrent execution of independent tasks using Python asynchronous scheduling.
- **Local Tool Management:** Per-agent tool permissions, response caching, and filtering of recognized prompt injection patterns.
- **Human-in-the-Loop Approval:** Human review, approval, editing, and rejection of designated task outputs.
- **Real-Time Workflow Monitoring:** WebSocket-based status updates, execution logs, task progress, and token usage metrics.
- **Task Recovery:** SQLite persistence, checkpointing, automatic retries, and selective task recovery.
- **Markdown Report Generation:** Visual report rendering, clipboard copying, and Markdown export.
- **Authentication and Authorization:** JWT authentication and role-based authorization.

---

## Project Documents

- **[Final Software Requirements Specification (Final SRS)](docs/software_requirements_specification_final.md)**
- **[Midterm Software Requirements Specification](docs/software_requirements_specification.md)**
- **[System Request Document (PDF)](docs/System%20Request.pdf)**
- **[Formal Project Proposal Template](docs/proposal-template.md)**
- **[Team Athena Midterm Presentation (PDF)](docs/Team_Athena_Mid-Term%20Presentation.pdf)**
- **[Team Athena Final Presentation (PDF)](docs/Team_Athena_Final_Presentation.pdf)**

---

## Project Diagrams & Artifacts

- **[Use Case Diagram 1: Create and Configure Workflow (PDF)](artifacts/use-case-diagram-1.pdf)**
- **[Use Case Diagram 2: Execute and Monitor Workflow (PDF)](artifacts/use-case-diagram-2.pdf)**
- **[Activity Diagram 1: Create a Workflow (PDF)](artifacts/ACTIVITY%201.pdf)**
- **[Activity Diagram 2: Execute a Workflow (PDF)](artifacts/ACTIVITY%202.pdf)**
- **[CRC Card and Rough Class Diagram (PDF)](artifacts/crc-card-and-class-diagram.pdf)**
- **[Class and Object Diagram (PDF)](artifacts/Class%20And%20Object%20Diagram.pdf)**
- **[Artifacts Catalog](artifacts/README.md)**

---

## Installation & Testing

- **[Installation and Application Demonstration Instructions](https://github.com/kanchery/GVSU-CIS641-ATHENA#installation--run-instructions)**
- **[Source Code Documentation](src/README.md)**
- **[Testing Documentation](tests/README.md)**

---

## Student Website

- [Yogesh Aravind Karthikeya Kancherla](https://kanchery.github.io/CIS641-HW2-Kancherla/)
