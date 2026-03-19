# Phase 3 - Orchestration and Tool Execution

## Goal
Implement deterministic orchestration pipeline behind conversational prompts.

## Scope
- Add intent classification and slot extraction.
- Add orchestrator with tool execution plan.
- Add provider result normalization and ranking.

## Deliverables
- Orchestrator service with pluggable provider calls.
- Intent map for search, details, compare, save, and library queries.
- Normalizer that converts provider responses to domain models.
- Reliable fallback behavior when tools fail.

## Detailed Tasks
1. Add intent classifier.
2. Add slot extraction schema.
3. Build tool planner and executor.
4. Add normalization layer.
5. Add ranking and filtering logic.
6. Add retries/timeouts for flaky provider responses.
7. Add telemetry for each orchestration step.

## Acceptance Criteria
- Prompts route to the right intent class.
- Tool failures return graceful fallback payloads.
- Response payload remains schema-valid under failures.
