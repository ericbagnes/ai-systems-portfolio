# 0001. Workflows, Agent, Tools (WAT)

Status: accepted

## Context
Agents that do everything through free form reasoning are inconsistent and their errors compound
across steps. Business operations need the same result every run.

## Decision
Split the system three ways. Workflows are markdown SOPs. The agent reads the workflow, decides,
sequences and recovers. Tools are deterministic scripts that do the execution. Check for an
existing tool before writing one. Add what is learned (limits, quirks, fixes) back into the workflow.

## Consequences
- Behavior that must be repeatable lives in code with tests, not in a prompt.
- Workflows are documentation and instructions at once, so they stay current because the agent uses them.
- Cost: a script has to exist before an agent can rely on it; one off work stays slower.
