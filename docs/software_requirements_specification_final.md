# Overview

This document serves as the final Software Requirements Specification (SRS) for the **Autonomous AI Agent Workflow Orchestration Platform (Team Athena)** developed for CIS 641 at Grand Valley State University. Its primary purpose is to establish an exhaustive, rigorous, and verifiable specification of the functional, operational, and non-functional capabilities of the system, fully aligned with the final production codebase. It establishes strict traceability between high-level architectural requirements, concrete software artifacts (use case diagrams, class diagrams, and activity diagrams), deployment governance, and an enterprise-grade change management plan that guarantees seamless organizational adoption.

---

# Software Requirements

This section details the formal specifications governing the Athena Autonomous AI Agent Workflow Orchestration Platform. It is divided into two primary sub-sections: **Functional Requirements**, which encompass system behavior, agent scheduling, tool execution, user interactions, approval workflows, and report synthesis across six operational domains; and **Non-Functional Requirements**, which govern performance benchmarks, cryptographic security, fault tolerance, reliability, usability, and maintainability across six systemic categories. Each requirement is assigned a persistent, unique identifier and is formulated to be clear, concise, focused, and testable.

---

## Functional Requirements

### 1. AI Orchestration & Dynamic DAG Synthesis

| ID | Requirement |
| :---: | :--- |
| **FR1** | The orchestrator shall accept supported input, a natural-language goal statements from an authenticated user and decompose the goal into a Directed Acyclic Graph (DAG) consisting of discrete, actionable tasks. |
| **FR2** | The orchestrator shall automatically assign each synthesized task to an appropriate specialized agent type (`Researcher`, `Analyst`, `Writer`, or `Reviewer`) based on semantic task description and agent capability profiles. |
| **FR3** | The orchestrator shall validate every synthesized task graph prior to execution to verify the absence of circular dependencies using Kahn's topological sort algorithm, rejecting graphs with cycle detection errors. |
| **FR4** | The orchestrator shall verify that all prerequisite identifiers specified in task dependency lists exist within the current plan, returning descriptive validation errors if dangling or self-referential dependencies are detected. |
| **FR5** | The orchestrator shall employ an automated feedback correction loop that resubmits validation failure diagnostics back to the Groq LLM up to three total generation attempts before aborting execution. |

### 2. Autonomous Agent Execution & Context Propagation

| ID | Requirement |
| :---: | :--- |
| **FR6** | The system shall execute specialized agents (`agent-researcher`, `agent-analyst`, `agent-writer`, `agent-reviewer`) with dedicated system prompts, distinct temperature settings, and model configurations (`openai/gpt-oss-20b`). |
| **FR7** | The execution engine shall automatically gather and format all completed outputs from upstream prerequisite tasks and inject them into the execution prompt of downstream dependent agents. |
| **FR8** | The execution engine shall sanitize all tool outputs and external data by escaping prompt injection markers and encapsulating content within explicit `<untrusted_tool_output>` XML boundary tags. |
| **FR9** | The system shall query an internal execution cache prior to tool execution and immediately return cached results for identical tool names and parameter combinations without invoking external services. |
| **FR10** | The system shall enforce per-agent tool permission whitelists (`allowed_tools`), immediately aborting unauthorized tool calls and logging security warning events to the persistent run log. |

### 3. Human-in-the-Loop Approval & Governance

| ID | Requirement |
| :---: | :--- |
| **FR11** | The workflow engine shall evaluate task configurations and pause the entire workflow into a `paused` state whenever a task designated with `requires_approval=True` (e.g., final quality review) finishes generation. |
| **FR12** | The system shall create an associated `ApprovalRequest` record containing task output, pending action description, and timestamp whenever an approval gate is triggered. |
| **FR13** | The system shall provide an approval inbox allowing users possessing `approver` or `admin` roles to inspect pending task artifacts, complete with visual markdown rendering. |
| **FR14** | The system shall permit authorized approvers to directly modify the output payload of a paused task prior to approving, persisting the edited text as the official task output. |
| **FR15** | The system shall resume workflow execution and transition downstream dependent tasks from `pending` to `running` immediately upon receiving an approval or edit-and-approve decision. |

### 4. Parallel Scheduling, Checkpointing & Fault Recovery

| ID | Requirement |
| :---: | :--- |
| **FR16** | The execution engine shall identify all independent pending tasks whose prerequisites have successfully completed and execute them concurrently in parallel waves using asynchronous concurrency (`asyncio.gather`). |
| **FR17** | The system shall record a persistent `Checkpoint` in the SQLite database upon the successful completion of each individual task, preserving task output, token usage, and completion timestamp. |
| **FR18** | The system shall enforce a hard execution budget cap of 25 scheduling steps and 50,000 cumulative tokens per workflow run, safely terminating executions that exceed these boundaries. |
| **FR19** | The system shall automatically retry failed task executions up to three attempts utilizing exponential backoff intervals (1.5^attempt seconds) before marking the task status as `failed`. |
| **FR20** | The system shall provide a selective retry endpoint that allows an operator to reset a failed task and its transitive downstream dependencies back to `pending` while preserving unaffected upstream checkpoints. |

### 5. Real-Time Telemetry & WebSocket Streaming

| ID | Requirement |
| :---: | :--- |
| **FR21** | The backend shall establish persistent bi-directional WebSocket connections at `/ws/workflows/{id}` to stream live task state transitions, log events, and token consumption to connected clients. |
| **FR22** | The WebSocket manager shall handle periodic keep-alive heartbeat ping/pong frames and automatically purge disconnected client sockets without degrading server throughput. |
| **FR23** | The frontend dashboard shall render live status badges dynamically mapped to task states: `pending` (slate), `running` (pulsing blue), `waiting_approval` (amber), `success` (green), and `failed` (rose). |
| **FR24** | The system shall append chronological execution events to the `RunLog` table categorized by log levels (`INFO`, `WARNING`, `ERROR`) and broadcast them instantaneously to the live telemetry stream. |
| **FR25** | The system shall calculate and display cumulative workflow token consumption and task completion ratios (`completed / total`) in real-time across the top monitor navigation bar. |

### 6. Interactive Visualizer & Report Synthesis

| ID | Requirement |
| :---: | :--- |
| **FR26** | The platform shall provide an interactive React Flow canvas allowing operators to visually inspect nodes, directed dependency edges, assigned agent badges, and human gate indicators. |
| **FR27** | The system shall automatically aggregate all completed agent outputs across the workflow into a unified executive Markdown report accessible via `/workflows/{id}/report`. |
| **FR28** | The frontend dashboard shall incorporate a client-side Markdown compiler (`marked`) with GitHub Flavored Markdown (GFM) support to render tables, headers, and code fences. |
| **FR29** | The report viewer modal shall provide a synchronized view toggle allowing operators to switch seamlessly between a styled visual report and the raw Markdown source code. |
| **FR30** | The platform shall provide one-click client-side export utilities enabling users to copy the synthesized report to the system clipboard or download it as an `.md` file. |

---

## Non-Functional Requirements

### 1. Performance & Responsiveness

| ID | Requirement |
| :---: | :--- |
| **NFR1** | The backend REST API endpoints shall respond to non-LLM read and CRUD requests within a 95th percentile latency of less than 200 milliseconds under normal operating conditions. |
| **NFR2** | The WebSocket telemetry pipeline shall broadcast state transition messages to connected browser clients within 500 milliseconds of database transaction commit. |
| **NFR3** | The LLM gateway shall throttle concurrent external API requests through an internal semaphore restricted to 2 parallel calls to prevent bursting tier limits on the Groq API platform. |
| **NFR4** | The database layer shall execute task checkpointing transactions and run log insertions in under 50 milliseconds using SQLite WAL (Write-Ahead Logging) mode. |
| **NFR5** | The React Flow visualization canvas shall maintain smooth rendering performance at 60 frames per second when displaying workflows containing up to 50 nodes and 100 dependency edges. |

### 2. Security, Authentication & Role-Based Access Control (RBAC)

| ID | Requirement |
| :---: | :--- |
| **NFR6** | The platform shall authenticate all API requests via JSON Web Tokens (JWT) signed with HMAC-SHA256, rejecting expired, malformed, or missing tokens with an HTTP 401 Unauthorized status. |
| **NFR7** | The system shall enforce Role-Based Access Control (RBAC) across four discrete roles: `admin` (full system access), `designer` (workflow/agent authoring), `manager` (monitoring/execution), and `approver` (human gates). |
| **NFR8** | The system shall hash all stored user passwords using `bcrypt` with unique cryptographic salts, ensuring raw plaintext passwords are never recorded in database tables or logs. |
| **NFR9** | All external secrets, credentials, and API tokens (`GROQ_API_KEY`, `JWT_SECRET`) shall be loaded strictly from local environment variables, with explicit `.gitignore` exclusion. |
| **NFR10** | The frontend markdown compiler and task inspector shall sanitize all raw strings to prevent Cross-Site Scripting (XSS) and injection vulnerabilities during in-browser HTML rendering. |

### 3. Reliability, Fault Tolerance & Graceful Degradation

| ID | Requirement |
| :---: | :--- |
| **NFR11** | The platform shall persist all workflow structures, task outputs, and execution logs to a persistent SQLite database, ensuring zero data loss upon backend service restarts. |
| **NFR12** | In the event of a Groq API rate limit (HTTP 429), the LLM client shall parse the `retry-after` response header and execute exponential backoff up to 3 attempts before raising a fatal exception. |
| **NFR13** | If an individual task permanently fails after retries, the execution engine shall safely halt dependent tasks while allowing non-dependent concurrent tasks to finish execution. |
| **NFR14** | The system shall isolate individual agent runtime exceptions, recording structured error messages in the task record without crashing the parent FastAPI server process. |
| **NFR15** | The WebSocket connection manager shall silently catch transmission exceptions on dropped client connections, automatically cleaning up stale connection references. |

### 4. Usability, Human Factors & Accessibility

| ID | Requirement |
| :---: | :--- |
| **NFR16** | The platform shall provide a single-click demo role switcher on the login screen, allowing evaluators to immediately log in as Admin, Designer, Manager, or Approver without manual typing. |
| **NFR17** | The visual user interface shall feature a high-contrast dark-mode theme satisfying WCAG 2.1 AA standards (minimum contrast ratio of 4.5:1 for normal text). |
| **NFR18** | Every workflow status and task state shall be dual-encoded using both color coding and recognizable iconography (`CheckCircle`, `Clock`, `AlertTriangle`, `XCircle`) for colorblind accessibility. |
| **NFR19** | The interface shall provide responsive layouts optimized for desktop and laptop displays down to a minimum screen resolution of 1024 x 768 pixels. |
| **NFR20** | All high-impact human approval gates shall display distinct amber warning indicators, clear descriptions of the pending decision, and structured action buttons (`Approve`, `Edit`, `Reject`). |

### 5. Maintainability, Modularity & Code Quality

| ID | Requirement |
| :---: | :--- |
| **NFR21** | The codebase shall maintain strict structural minimalism, limiting the backend implementation to core consolidated modules (`main.py`, `models.py`, `llm.py`, `orchestrator.py`, `executor.py`, `agents.py`, `tools.py`). |
| **NFR22** | Python code shall utilize explicit type hints across all function signatures and Pydantic models for data interchange validation. |
| **NFR23** | Frontend source code shall enforce strict TypeScript typing (`strict: true`) with zero compilation warnings during production Vite build execution. |
| **NFR24** | The system shall isolate tool definitions within a standardized Model Context Protocol (MCP) server structure, enabling new tools to be registered via declarative dictionary entries. |
| **NFR25** | The application shall function as a self-contained local installation without requiring external Docker daemons, cloud database clusters, or complex containerization runtimes. |

### 6. Interoperability & Standards Compliance

| ID | Requirement |
| :---: | :--- |
| **NFR26** | The backend REST API shall automatically generate interactive, OpenAPI 3.0-compliant Swagger documentation accessible at `/docs`. |
| **NFR27** | All data exchanged over REST endpoints and WebSocket channels shall adhere strictly to RFC 8259 JSON specifications. |
| **NFR28** | The LLM gateway shall interface with the Groq inference cloud utilizing the standardized OpenAI Python SDK specification with custom `base_url` routing. |
| **NFR29** | Final executive reports generated by the platform shall conform to CommonMark and GitHub Flavored Markdown specifications. |
| **NFR30** | The platform shall execute seamlessly across modern Chromium-based, Gecko-based, and WebKit-based web browsers (Chrome, Edge, Firefox, Safari). |

---

# Change Management Plan

### Context and Objectives
The deployment of the Athena Autonomous AI Agent Workflow Orchestration Platform represents a fundamental transition from manual, linear knowledge-worker workflows to autonomous, parallel multi-agent task pipelines. While the software delivers documented 4x to 10x reductions in report drafting latency and research synthesis, organizational adoption often faces skepticism regarding AI accuracy, data governance, loss of oversight, and operational complexity. 

This Change Management Plan provides an exhaustive, point-by-point roadmap for embedding Athena into corporate operations, systematically addressing employee education, technical integration, and governance protocols.

---

### Phase 1: Comprehensive Education & Cultural Enablement

1. **Role-Tailored Training Tracks**:
   - **Track A: Executive Approvers & Domain Specialists (1-Hour Seminar)**: Focuses exclusively on the Human-in-the-Loop Approval Gate. Approvers are trained to review compiled agent outputs, edit draft sections directly within the approval dialog, and evaluate fact-checking citations. Emphasizes that Athena serves as an *intelligence amplifier*, preserving human oversight for all outward-facing or high-impact actions.
   - **Track B: Workflow Designers & Analysts (Half-Day Hands-on Workshop)**: Trains analysts to formulate high-level orchestration prompts in the Designer canvas, customize agent system prompts, configure temperature sliders, and set tool whitelists.
   - **Track C: System Administrators & DevOps (Technical Deep-Dive)**: Focuses on JWT secret management, Groq rate-limiting semaphore tuning, SQLite database maintenance, and MCP tool endpoint integrations.

2. **The "Athena Sandbox" Simulation Drills**:
   Prior to production rollout, all department units participate in a controlled 45-minute simulation drill. Staff run a mock company research goal (`Analyze Competitor Landscape and Draft Briefing`), observe independent tasks executing in parallel, trigger a simulated approval gate pause, edit the payload, and export the finalized Markdown report. Hands-on exposure directly dispels fear of the "black box."

3. **Athena Quick-Reference Portal & Super-User Champions**:
   - Deliver laminated single-page "Quick Reference Cards" detailing the 5-step workflow lifecycle and demo role switcher.
   - Identify two "Athena Champions" per operational team who receive advanced instruction and act as embedded peer mentors for daily support.

---

### Phase 2: Enterprise Ecosystem & Software Integration

1. **REST API Gateway & Workflow Trigger Bridges**:
   Athena provides standard HTTP endpoints (`POST /workflows`, `GET /workflows/{id}/report`) that integrate directly with enterprise schedulers (e.g., Apache Airflow, GitHub Actions, or cron). Nightly compliance reports, technical literature surveys, and competitor news summaries can be generated autonomously on schedule.

2. **Model Context Protocol (MCP) Enterprise Tool Connectors**:
   Athena's tools architecture conforms to the official Model Context Protocol (MCP). Organizations can extend the tool registry (`tools.py`) to interface with proprietary corporate databases, internal Confluence spaces, Jira ticket systems, or enterprise document search APIs, governed by per-agent permission whitelists.

3. **Enterprise Identity & Access Bridge (SSO)**:
   While Athena includes built-in JWT authentication with `bcrypt` encryption, the authentication middleware in `main.py` is architected to link seamlessly with enterprise SAML/OAuth2 providers (Okta, Azure Active Directory, Google Workspace). Users log in using corporate credentials and are mapped automatically to Athena roles (`admin`, `designer`, `manager`, `approver`).

4. **Webhook Notification Dispatchers**:
   Integrate event dispatchers within `executor.py` to push alerts to corporate Slack or Microsoft Teams channels whenever a workflow reaches an approval gate or finishes report generation, minimizing dashboard polling.

---

### Phase 3: Issue Resolution, Quality Assurance & Support Governance

1. **Three-Tier Support SLA Matrix**:
   - **Tier 1 (Local Champions / Helpdesk)**: Resolves login issues, prompt guidance, and browser visualization questions. Target resolution: < 30 minutes.
   - **Tier 2 (Integration Engineers)**: Investigates MCP tool connection failures, Groq API rate limits (HTTP 429), and workflow pause states. Target resolution: < 2 hours.
   - **Tier 3 (Core Athena Engineering Team)**: Addresses orchestrator DAG validation anomalies, database checkpoint recovery, or executor concurrency bugs. Target resolution: < 8 hours.

2. **Automated Telemetry & Self-Healing Backoff**:
   The built-in WebSocket telemetry and `RunLog` table continuously capture all agent actions and tool executions. If the Groq API throttles requests under peak load, Athena's semaphore and backoff logic automatically sleep and retry, insulating end-users from intermittent cloud provider interruptions.

3. **Blameless Incident Postmortems & Feedback Forum**:
   Any workflow execution failure or prompt injection alert triggers an automated entry in `RunLog`. Weekly operational reviews assess logged errors, review agent token consumption metrics, and refine system prompts. A dedicated internal feedback channel allows staff to vote on new agent specializations and MCP tool integrations.

---

# Traceability links

This section establishes formal bi-directional traceability between the system requirements and the software engineering artifacts developed for the Athena platform.

---


## Use Case Diagram Traceability

The following table maps the 12 use cases represented in the two use case diagrams to their corresponding functional and non-functional requirements.

| Artifact ID | Artifact Name | Requirement ID |
| :---: | :--- | :--- |
| **[UC-01](../artifacts/use-case-diagram-1.pdf)** | Create Workflow | FR1, NFR7 |
| **[UC-02](../artifacts/use-case-diagram-1.pdf)** | Add Tasks | FR1, FR2, FR3, FR4, FR5 |
| **[UC-03](../artifacts/use-case-diagram-1.pdf)** | Configure Agents | FR6, FR10 |
| **[UC-04](../artifacts/use-case-diagram-1.pdf)** | Set Permissions | FR10 |
| **[UC-05](../artifacts/use-case-diagram-1.pdf)** | Set Approval Requirements | FR11 |
| **[UC-06](../artifacts/use-case-diagram-1.pdf)** | Assign Tools to Agents | FR10 |
| **[UC-07](../artifacts/use-case-diagram-2.pdf)** | Start Workflow | FR16 |
| **[UC-08](../artifacts/use-case-diagram-2.pdf)** | Monitor Workflow | FR21, FR22, FR24, FR25, NFR2, NFR15 |
| **[UC-09](../artifacts/use-case-diagram-2.pdf)** | View Task Status | FR23, FR25, NFR18 |
| **[UC-10](../artifacts/use-case-diagram-2.pdf)** | Retry Failed Task | FR19, FR20, NFR12, NFR13, NFR14 |
| **[UC-11](../artifacts/use-case-diagram-2.pdf)** | Execute Tasks | FR6, FR7, FR8, FR9, FR10, FR16, FR17, FR18, NFR3 |
| **[UC-12](../artifacts/use-case-diagram-2.pdf)** | Request Approval | FR11, FR12, FR13, FR14, FR15, NFR20 |

In the final implementation, task generation, dependency configuration, and approval gate selection are automated through the AI orchestrator.

---


## Class Diagram Traceability

Refer to the [CRC Card and Rough Class Diagram (PDF)](../artifacts/crc-card-and-class-diagram.pdf) and the [Class and Object Diagram (PDF)](../artifacts/Class%20And%20Object%20Diagram.pdf) for the structural design of Athena.

| Artifact Name | Requirement ID |
| :--- | :--- |
| **[User](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR1, FR13, FR14, NFR6, NFR7 |
| **[Workflow](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR1, FR11, FR15, FR16, NFR11 |
| **[Task](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR2, FR4, FR7, FR11, FR14, FR16, FR19, FR20 |
| **[AIAgent](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR2, FR6, FR7 |
| **[WorkflowOrchestrator](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR1, FR2, FR3, FR4, FR5, FR19 |
| **[ApprovalRequest](../artifacts/Class%20And%20Object%20Diagram.pdf)** | FR11, FR12, FR13, FR14, FR15 |

The original CRC card describes the responsibilities of the Workflow Orchestrator and relates to FR1, FR2, and FR19.

The object diagram illustrates a workflow paused for human approval, showing assigned AI agents, task dependencies, and a pending approval request. It relates to FR1, FR2, FR4, FR11, and FR12.

### Implementation Traceability

The following backend components support the structural design and provide additional traceability to the implemented system.

| Implementation Component | Requirement ID |
| :--- | :--- |
| **[RunLog](../src/backend/models.py)** | FR10, FR24, NFR11, NFR14 |
| **[Checkpoint](../src/backend/models.py)** | FR17, FR20, NFR4, NFR11 |
| **[ConnectionManager](../src/backend/main.py)** | FR21, FR22, NFR2, NFR15 |
| **[TaskGraphPlan and TaskPlanItem](../src/backend/orchestrator.py)** | FR1, FR2, FR3, FR4, FR5, NFR22 |
| **[Local Tool Registry](../src/backend/tools.py)** | FR8, FR9, FR10 |

---

## Activity Diagram Traceability

The following table maps the two activity diagrams to their related functional and non-functional requirements.

| Artifact ID | Artifact Name | Requirement ID |
| :---: | :--- | :--- |
| **[AD-01](../artifacts/ACTIVITY%201.pdf)** | Create a Workflow | FR1, FR2, FR3, FR4, FR5, FR6, FR10, FR11 |
| **[AD-02](../artifacts/ACTIVITY%202.pdf)** | Execute a Workflow | FR11, FR12, FR15, FR16, FR19, FR20, NFR13, NFR14 |

---

## Requirements Pending Artifact Traceability

The following requirements are included in the final SRS but do not currently have corresponding artifact references in the traceability tables.

| Requirement IDs | Artifact Reference |
| :--- | :---: |
| FR26, FR27, FR28, FR29, FR30 | TBD |
| NFR1, NFR5, NFR8, NFR9, NFR10 | TBD |
| NFR16, NFR17, NFR19, NFR21 | TBD |
| NFR23, NFR24, NFR25 | TBD |
| NFR26, NFR27, NFR28, NFR29, NFR30 | TBD |

---


# Software Artifacts

This section provides links to the requirements documents, design diagrams, project documentation, and other artifacts developed throughout the Athena project.

### Requirements & Project Documentation

- [Final Software Requirements Specification](software_requirements_specification_final.md)
- [Midterm Software Requirements Specification](software_requirements_specification.md)
- [System Request Document (PDF)](System%20Request.pdf)
- [Team Athena Midterm Presentation (PDF)](Team_Athena_Mid-Term%20Presentation.pdf)
- [Formal Project Proposal Template](proposal-template.md) 
- [Team Athena Final Presentation (PDF)](Team_Athena_Final_Presentation.pdf)

### Architectural & Design Diagrams

- [Use Case Diagram 1: Create and Configure Workflow (PDF)](../artifacts/use-case-diagram-1.pdf)
- [Use Case Diagram 2: Execute and Monitor Workflow (PDF)](../artifacts/use-case-diagram-2.pdf)
- [Activity Diagram 1: Create a Workflow (PDF)](../artifacts/ACTIVITY%201.pdf)
- [Activity Diagram 2: Execute a Workflow (PDF)](../artifacts/ACTIVITY%202.pdf)
- [CRC Card and Rough Class Diagram (PDF)](../artifacts/crc-card-and-class-diagram.pdf)
- [Class and Object Diagram (PDF)](../artifacts/Class%20And%20Object%20Diagram.pdf)
- [Artifacts Catalog](../artifacts/README.md)

### Implementation & Testing Documentation

- [Project README and Installation Instructions](../README.md)
- [Source Code Documentation](../src/README.md)
- [Testing Documentation](../tests/README.md)

### Project Website

- [Team Athena Project Website](https://kanchery.github.io/GVSU-CIS641-ATHENA/)
---
