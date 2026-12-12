# Workflow reliability: preserve state and avoid duplicate sends

**Problem:** Concurrent workers can overwrite each other's updates. An interrupted email send can be retried even when the provider already accepted it.

**Built:** [Protected JSON transactions](../tools/protected_state.py) using a process lock, an atomic replacement and filesystem synchronization. [Delivery receipts](../tools/delivery_journal.py) use SQLite with an immediate transaction and a unique contact/step key.

**Behavior:** A worker claims an operation before sending. Later workers see the persisted claim and cannot interpret it as a fresh attempt. An uncertain result remains blocked pending provider reconciliation. Invalid receipt states or missing claims fail explicitly.

**Evidence:** `python -m pytest tests/test_reliability.py -q`. Tests use disposable paths, concurrent processes, interrupted mutations, competing delivery claims and database reopen.

**Limits:** These are reusable internal modules. The public example sends no messages. Local persistence is not an off-device backup; operators must still reconcile uncertainty and manage retention.
