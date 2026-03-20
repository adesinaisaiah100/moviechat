# Software Architecture Index

This folder contains the Mermaid flow diagrams for the MovieChat system.  
Use this index as the entry point for architecture review and implementation alignment.

## Diagram Index

- [00 - Overall Architecture](./00-overall-architecture.md)
- [01 - Frontend Architecture](./01-frontend-architecture.md)
- [02 - Backend Architecture](./02-backend-architecture.md)
- [03 - AI Orchestration Architecture](./03-ai-orchestration-architecture.md)
- [04 - Data and Persistence Architecture](./04-data-and-persistence-architecture.md)
- [05 - Deployment and Security Architecture](./05-deployment-and-security-architecture.md)
- [06 - Server Runtime Architecture](./06-server-runtime-architecture.md)

## Phase Mapping (1–5)

### Phase 1 — Foundation
Reference: [`/C:/Users/Isaiah/moviechat/phases/phase-01-foundation.md`](../phases/phase-01-foundation.md)

- Primary diagrams:
  - [00 - Overall Architecture](./00-overall-architecture.md)
  - [02 - Backend Architecture](./02-backend-architecture.md)
  - [04 - Data and Persistence Architecture](./04-data-and-persistence-architecture.md)
- Why: defines base stack, boundaries, contracts, and initial data model assumptions.

### Phase 2 — Core Chat UI
Reference: [`/C:/Users/Isaiah/moviechat/phases/phase-02-core-chat-ui.md`](../phases/phase-02-core-chat-ui.md)

- Primary diagrams:
  - [01 - Frontend Architecture](./01-frontend-architecture.md)
  - [06 - Server Runtime Architecture](./06-server-runtime-architecture.md)
- Why: maps chat shell, block rendering, trailer modal, session UX, and frontend-to-API flow.

### Phase 3 — Orchestration and Tools
Reference: [`/C:/Users/Isaiah/moviechat/phases/phase-03-orchestration-and-tools.md`](../phases/phase-03-orchestration-and-tools.md)

- Primary diagrams:
  - [03 - AI Orchestration Architecture](./03-ai-orchestration-architecture.md)
  - [00 - Overall Architecture](./00-overall-architecture.md)
  - [06 - Server Runtime Architecture](./06-server-runtime-architecture.md)
- Why: details intent routing, tool planning, provider execution, and normalized output contracts.

### Phase 4 — Library and Persistence
Reference: [`/C:/Users/Isaiah/moviechat/phases/phase-04-library-and-persistence.md`](../phases/phase-04-library-and-persistence.md)

- Primary diagrams:
  - [04 - Data and Persistence Architecture](./04-data-and-persistence-architecture.md)
  - [02 - Backend Architecture](./02-backend-architecture.md)
  - [06 - Server Runtime Architecture](./06-server-runtime-architecture.md)
- Why: covers Supabase tables, repositories, library CRUD, chat history/session persistence, and cache behavior.

### Phase 5 — Polish and Release
Reference: [`/C:/Users/Isaiah/moviechat/phases/phase-05-polish-and-release.md`](../phases/phase-05-polish-and-release.md)

- Primary diagrams:
  - [05 - Deployment and Security Architecture](./05-deployment-and-security-architecture.md)
  - [01 - Frontend Architecture](./01-frontend-architecture.md)
  - [02 - Backend Architecture](./02-backend-architecture.md)
- Why: focuses on release hardening, auth boundaries, rate limiting, failure handling, and deployment posture.

## Recommended Reading Order

1. [00 - Overall Architecture](./00-overall-architecture.md)
2. [01 - Frontend Architecture](./01-frontend-architecture.md)
3. [02 - Backend Architecture](./02-backend-architecture.md)
4. [03 - AI Orchestration Architecture](./03-ai-orchestration-architecture.md)
5. [04 - Data and Persistence Architecture](./04-data-and-persistence-architecture.md)
6. [06 - Server Runtime Architecture](./06-server-runtime-architecture.md)
7. [05 - Deployment and Security Architecture](./05-deployment-and-security-architecture.md)
