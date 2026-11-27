# Approval and workflow model

Phase 8 adds policy-driven approvals, automation rules, notifications, delegations, and append-only action history. Policies are selected by active date, document/action match, condition match, then highest priority and version. Requests freeze a JSON snapshot and hash; edits invalidate the request and require resubmission. Decisions are single-use and must pass self-approval and segregation-of-duties checks.

Approval steps support any-one, all, and n-of-m semantics, SLA hours, delegation, reminders, and escalation. Automation is constrained to tasks, notifications, tags, priorities, flags, approval requests, and escalation. It cannot edit money, post documents, delete data, or call external webhooks. Cooldowns, hourly limits, dry-run mode, and recursion depth one prevent floods.

This frontend is demonstration code. Production must enforce every gate, snapshot, authorization, and segregation rule on the server; the UI is never a security boundary. Phase 9 can plug group-wide policies into this model, while Phase 10 can consume rule-run and decision metrics for reporting.
