-- Recommendation only: production backend owns migrations and row-level security.
create table if not exists api_job (id text primary key, status text not null, progress integer not null default 0, created_at timestamptz not null);
create table if not exists audit_entry (id text primary key, company_id text, branch_id text, actor_id text not null, action text not null, previous_hash text not null, hash text not null, at timestamptz not null);
