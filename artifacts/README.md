# Software Engineering Design Artifacts

This directory contains the formal architectural, design, and behavioral engineering artifacts for the **Autonomous AI Agent Workflow Orchestration Platform (Team Athena)** for GVSU CIS 641.

---

## Artifact Index & Traceability Catalog

| Artifact File | Diagram Type | System Scope & Description | Requirements Traceability |
| :--- | :--- | :--- | :--- |
| **[use-case-diagram-1.pdf](use-case-diagram-1.pdf)** | Use Case Diagram | User authentication, goal formulation, dynamic DAG synthesis, and visual DAG canvas interactions. | FR1, FR2, FR3, FR4, FR5, FR13, FR26, NFR5, NFR6 |
| **[use-case-diagram-2.pdf](use-case-diagram-2.pdf)** | Use Case Diagram | Parallel agent wave execution, human-in-the-loop approval gates, live WebSocket telemetry, retry logic, and report compilation. | FR7, FR8, FR9, FR11, FR12, FR14, FR15, FR16, FR19, FR21, FR27, NFR2, NFR3, NFR20 |
| **[ACTIVITY 1.pdf](ACTIVITY%201.pdf)** | Activity Diagram | Natural language goal ingestion, Groq LLM plan synthesis, Kahn's topological sort cycle validation, and self-correction loop. | FR1, FR2, FR3, FR4, FR5, FR26, NFR22 |
| **[ACTIVITY 2.pdf](ACTIVITY%202.pdf)** | Activity Diagram | Parallel wave scheduling engine, prerequisite dependency resolution, `asyncio.gather` concurrency, and database checkpointing. | FR7, FR8, FR9, FR16, FR17, FR18, NFR3, NFR4 |
| **[crc-card-and-class-diagram.pdf](crc-card-and-class-diagram.pdf)** | CRC Cards & Class Diagram | Object-oriented domain model, SQLAlchemy database schema, Pydantic data contracts, and WebSocket ConnectionManager architecture. | FR2, FR6, FR7, FR10, FR11, FR14, FR17, FR21, NFR6, NFR11, NFR16, NFR24 |

---

## Related Project Links

- **[Final Software Requirements Specification (Final SRS)](../docs/software_requirements_specification_final.md)**
- **[Midterm Software Requirements Specification](../docs/software_requirements_specification.md)**
- **[Repository Main Readme](../README.md)**
- **[Term Project Web Portal](../index.md)**
