# Phase Execution Index

This folder contains the implementation roadmap broken into phases.

## Naming and Mapping Rules
- Every phase plan file in `/phases` must have a matching report file in `/reports`.
- Mapping convention:
  - `phases/phase-01-foundation.md` -> `reports/report-01-phase-01.md`
  - `phases/phase-02-core-chat-ui.md` -> `reports/report-02-phase-02.md`
  - `phases/phase-03-orchestration-and-tools.md` -> `reports/report-03-phase-03.md`
  - `phases/phase-04-library-and-persistence.md` -> `reports/report-04-phase-04.md`
  - `phases/phase-05-polish-and-release.md` -> `reports/report-05-phase-05.md`

## Execution Rules
- Implement one phase at a time.
- Do not start the next phase until the current phase report is complete.
- Every report must include:
  - what was implemented
  - issues/errors found
  - root cause
  - fix applied
  - validation done
  - remaining risks

## Status
- Current phase: `Phase 5 Completed - Release Ready`
