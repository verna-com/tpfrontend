# Data model recommendation

Use PostgreSQL with opaque IDs, company/branch indexes, immutable stock/ledger/audit tables, version columns for mutable resources, soft archival flags, and row-level security predicates derived from server grants. Core relationships are Group → Company → Branch → DivisionAssignment; Party → PartyCompanyProfile; InterCompanyTransaction → origin/mirror documents; AuditEntry → previous hash. See `api-contract/schema.sql` for the minimal contract seed.
