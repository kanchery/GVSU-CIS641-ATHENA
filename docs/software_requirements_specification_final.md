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
| **FR1** | The orchestrator shall accept a natural-language goal from an authenticated user with workflow creation permissions and generate a Directed Acyclic Graph (DAG) of actionable tasks. |
| **FR2** | The orchestrator shall assign generated tasks to suitable AI agents, including Researcher, Analyst, Writer, and Reviewer, based on their responsibilities. |
| **FR3** | The orchestrator shall validate generated task graphs using Kahn's algorithm to detect and reject circular dependencies. |
| **FR4** | The orchestrator shall detect missing dependencies, self-referencing dependencies, duplicate task identifiers, and invalid agent assignments. |
| **FR5** | The orchestrator shall return graph validation errors to the LLM for correction, allowing up to three total plan generation attempts. |

### 2. Autonomous Agent Execution & Context Propagation

| ID | Requirement |
| :---: | :--- |
| **FR6** | The system shall execute specialized AI agents using their configured system prompts, model settings, and temperature values. |
| **FR7** | The execution engine shall pass completed prerequisite task outputs to dependent agents as execution context. |
| **FR8** | The tool execution module shall filter recognized prompt injection patterns from successful tool responses and enclose the results within `<untrusted_tool_output>` tags. |
| **FR9** | The system shall maintain an in-memory tool response cache and reuse cached results for identical tool requests. |
| **FR10** | The system shall enforce per-agent tool permission lists and record unauthorized tool execution attempts in the run logs. |

### 3. Human-in-the-Loop Approval & Governance

| ID | Requirement |
| :---: | :--- |
| **FR11** | The workflow engine shall pause further task scheduling when a task requiring human approval reaches the `waiting_approval` state. |
| **FR12** | The system shall create a pending approval request associated with the relevant task and provide its output for human review. |
| **FR13** | The system shall allow authorized administrators, approvers, and managers to view pending approval requests. |
| **FR14** | The system shall allow administrators and approvers to approve, edit and approve, or reject a pending task output. |
| **FR15** | The system shall resume workflow execution following approval or edit and approval, and update task and workflow statuses according to the approval decision. |

### 4. Parallel Scheduling, Checkpointing & Fault Recovery

| ID | Requirement |
| :---: | :--- |
| **FR16** | The execution engine shall identify independent tasks whose prerequisites have completed successfully and execute them concurrently using `asyncio.gather`. |
| **FR17** | The execution engine shall persist task outputs and token usage through SQLite checkpoints for tasks completed directly by the execution engine. |
| **FR18** | The execution engine shall manage workflow execution using a 25-iteration scheduling limit per execution invocation and a 50,000-token monitoring threshold. |
| **FR19** | The execution engine shall attempt a task up to three times, applying exponential backoff between failed attempts before marking the task as failed. |
| **FR20** | The system shall support selective task recovery by resetting the selected task and its dependent tasks while preserving unaffected task results. |

### 5. Real-Time Telemetry & WebSocket Streaming

| ID | Requirement |
| :---: | :--- |
| **FR21** | The backend shall provide a WebSocket endpoint for streaming workflow and task status updates to connected clients. |
| **FR22** | The WebSocket manager shall respond to heartbeat messages and remove disconnected clients from its connection list. |
| **FR23** | The frontend shall display task status indicators for pending, running, waiting for approval, successful, and failed tasks. |
| **FR24** | The system shall record execution events in the RunLog table with timestamps and severity levels, and make these logs available through the workflow API. |
| **FR25** | The workflow monitor shall display cumulative task token usage and the ratio of successfully completed tasks to total tasks. |

### 6. Interactive Visualizer & Report Synthesis

| ID | Requirement |
| :---: | :--- |
| **FR26** | The system shall provide a React Flow canvas for visualizing workflow tasks, dependencies, assigned agents, and approval gate indicators. |
| **FR27** | The system shall compile recorded agent outputs and workflow status into a unified Markdown report accessible through the workflow report endpoint. |
| **FR28** | The frontend shall render Markdown content, including headings, lists, tables, and code blocks, using the marked library. |
| **FR29** | The report viewer shall allow users to switch between the rendered report and its raw Markdown representation. |
| **FR30** | The report viewer shall allow users to copy the report to the clipboard or download it as a Markdown file. |

---



## Non-Functional Requirements

### 1. Performance & Responsiveness

| ID | Requirement |
| :---: | :--- |
| **NFR1** | The backend shall target a response time below 200 milliseconds at the 95th percentile for non-LLM API requests under normal local operating conditions. |
| **NFR2** | The WebSocket telemetry system shall target delivery of workflow and task status updates within 500 milliseconds of the corresponding database update. |
| **NFR3** | The LLM gateway shall limit concurrent inference operations to two using an asynchronous semaphore to manage API request load. |
| **NFR4** | The database layer shall use SQLite for task checkpoints and execution logs, targeting transaction times below 50 milliseconds under normal local operating conditions. |
| **NFR5** | The React Flow canvas shall target smooth rendering at 60 frames per second when displaying workflows containing up to 50 nodes and 100 dependency edges. |

### 2. Security, Authentication & Role-Based Access Control (RBAC)

| ID | Requirement |
| :---: | :--- |
| **NFR6** | The backend shall authenticate protected REST API requests using JSON Web Tokens (JWT) signed with HMAC-SHA256 and validate token expiration and user identity. |
| **NFR7** | The system shall support role-based authorization for protected operations using four roles: Admin, Designer, Manager, and Approver. |
| **NFR8** | The system shall store user passwords as salted bcrypt hashes in the database. |
| **NFR9** | The application shall support environment-based configuration of the Groq API key and JWT signing secret, with the local `.env` file excluded from version control. |
| **NFR10** | The report viewer shall sanitize generated HTML before displaying Markdown content in the browser to reduce cross-site scripting risks. |

### 3. Reliability, Fault Tolerance & Graceful Degradation

| ID | Requirement |
| :---: | :--- |
| **NFR11** | The system shall persist workflow definitions, task outputs, checkpoints, approval records, and execution logs in SQLite for retrieval across backend restarts. |
| **NFR12** | The LLM gateway shall handle HTTP 429 rate-limit responses using retry delays based on exponential backoff or the available `Retry-After` header, with up to three outer retry-loop attempts. |
| **NFR13** | The execution engine shall prevent dependent tasks from starting when their prerequisite tasks have permanently failed. |
| **NFR14** | The execution engine shall handle agent execution exceptions and record the associated task errors for monitoring and recovery. |
| **NFR15** | The WebSocket connection manager shall remove disconnected clients and handle message transmission exceptions. |

### 4. Usability, Human Factors & Accessibility

| ID | Requirement |
| :---: | :--- |
| **NFR16** | The login interface shall provide quick-access demo accounts for Admin, Designer, Manager, and Approver roles. |
| **NFR17** | The interface shall use a consistent dark-mode theme and target a minimum contrast ratio of 4.5:1 for normal text. |
| **NFR18** | Running, completed, awaiting-approval, and failed task states shall be distinguishable through text labels, colors, and status icons. |
| **NFR19** | The interface shall provide a desktop and laptop layout with scrollable workflow execution, monitoring, and report display areas. |
| **NFR20** | Human approval requests shall be presented with clear descriptions, visual indicators, and action buttons for approval, editing, and rejection. |

### 5. Maintainability, Modularity & Code Quality

| ID | Requirement |
| :---: | :--- |
| **NFR21** | The backend shall maintain modular source files for API handling, data models, LLM communication, orchestration, execution, agents, and tools. |
| **NFR22** | The backend shall use Python type annotations and Pydantic models to support structured data validation and maintainability. |
| **NFR23** | The frontend shall enable strict TypeScript checking and provide a production build through Vite. |
| **NFR24** | The system shall maintain a centralized local tool registry that supports tool registration and per-agent permission enforcement. |
| **NFR25** | The application shall support local installation using Python, Node.js, SQLite, and a configured Groq API key. |

### 6. Interoperability & Standards Compliance

| ID | Requirement |
| :---: | :--- |
| **NFR26** | The FastAPI backend shall provide automatically generated OpenAPI documentation through the `/docs` endpoint. |
| **NFR27** | The system shall use JSON for REST API data exchange and structured WebSocket event messages. |
| **NFR28** | The LLM gateway shall communicate with Groq through its OpenAI-compatible API using the OpenAI Python SDK. |
| **NFR29** | The application shall generate Markdown report files and support GitHub Flavored Markdown rendering in the report viewer. |
| **NFR30** | The application shall support operation through a modern desktop web browser, with Google Chrome as the primary demonstration environment. |

Performance and accessibility measurements are acceptance targets for system evaluation. HTML sanitization under NFR10 is a security requirement that remains pending implementation in the current published version.

---

# Change Management Plan

The purpose of this change management plan is to support the gradual adoption of Athena within an organizational environment. Athena introduces an AI-assisted approach to workflow execution, allowing employees to automate multi-step tasks while maintaining visibility and human oversight. The adoption process will focus on employee training, integration with existing business processes, and continuous technical support.

## Phase 1: Employee Training and Adoption

### 1. Role-Based Training

Employees will receive training based on their responsibilities within Athena.

- **Administrators:** Manage agent configurations, user roles, application settings, and system maintenance.
- **Workflow Designers:** Create workflows from natural-language goals, inspect generated task graphs, and configure AI agents.
- **Workflow Managers:** Monitor workflow execution, review task progress, and manage task recovery.
- **Approvers:** Review generated outputs and approve, edit, or reject tasks requiring human approval.

Training will include practical demonstrations so that employees understand their responsibilities and how to use the platform effectively.

### 2. Hands-On Workshops

Employees will participate in guided workshops using sample business scenarios. For example, users can generate a workflow that analyzes a business problem, assigns tasks to appropriate AI agents, and produces a compiled report.

During these sessions, employees will practice workflow generation, parallel task execution, monitoring, human approval, and report export. Sample or non-sensitive information will be used during initial training.

### 3. Gradual Adoption

Athena will initially be introduced to a small pilot group. The group will evaluate the usefulness of generated reports, ease of use, and workflow reliability.

Feedback from the pilot will guide improvements before the platform is introduced to additional departments. Installation instructions, demonstrations, and project documentation will provide continued support for new users.

---

## Phase 2: Business and Software Integration

### 1. Application Setup and Deployment

The technical team will configure Athena using its Python backend, React frontend, SQLite database, and Groq API connection.

The initial deployment will follow the installation instructions provided in the project repository. The technical team will manage application configuration, API credentials, database maintenance, and software dependencies.

### 2. Integration with Existing Business Processes

Athena can support activities such as information analysis, report preparation, document review, and structured task coordination.

Its FastAPI backend provides REST endpoints for workflow creation, execution monitoring, approval management, and report retrieval. These endpoints provide a foundation for connecting Athena with existing organizational applications as integration needs arise.

Generated Markdown reports can be downloaded and shared through existing organizational documentation and reporting channels.

### 3. Access Control and Data Management

Employees will use application roles appropriate to their organizational responsibilities. JWT-based authentication and role-specific authorization will support controlled access to protected system operations.

The technical team will establish policies for API credentials, sensitive information, database backups, and AI-generated content. Human approval will be included in workflows where generated outputs require review before completion.

### 4. Future Integration Opportunities

Additional integrations with organizational databases, document management systems, notification services, and external tools may be introduced based on business requirements.

Each proposed integration will be evaluated for compatibility, security, cost, and organizational value before implementation.

---

## Phase 3: Issue Resolution and Continuous Improvement

### 1. Issue Reporting and Tracking

Employees will report technical issues and improvement suggestions through an established support channel.

Each issue will include a description, steps to reproduce it, expected behavior, and relevant screenshots or error messages when available. The technical team will prioritize issues based on their severity and impact on business operations.

### 2. System Monitoring and Troubleshooting

Athena's workflow monitor, execution logs, task status indicators, and token usage metrics will assist the technical team in identifying workflow execution problems.

Available retry mechanisms and selective task recovery will support troubleshooting and reduce unnecessary repetition of completed work. API rate limits, configuration errors, and application issues will be investigated using the relevant logs and system information.

### 3. Testing and Issue Resolution

Reported issues will be reproduced in a controlled development environment. After implementing a correction, the technical team will verify the affected functionality and check related workflow behavior before releasing the update.

Changes will be documented in the GitHub repository to maintain a record of improvements and resolved issues.

### 4. Continuous Feedback and Evaluation

Regular feedback sessions will help identify improvements in agent configuration, workflow generation, report quality, and user experience.

The organization will evaluate adoption using factors such as user satisfaction, workflow completion rates, report quality, and recurring technical issues. These findings will guide future development and support the long-term adoption of Athena.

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
