-- ============================================================================
-- Itnavideo Unified Autonomous AI Workforce — Database Schema
-- Covers:
--   1. public.agent_workforce_runs        (top-level product & internal runs)
--   2. public.agent_tasks                 (per-agent execution & artifacts)
--   3. public.agent_quality_inspections   (post-render MP4 audio/visual QA)
--   4. public.agent_memory                (brand & global failure/pattern memory)
-- ============================================================================

create table if not exists public.agent_workforce_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  scope text not null default 'product' check (scope in ('product', 'internal')),
  studio_type text not null,
  goal text not null,
  creative_brief_json jsonb not null default '{}'::jsonb,
  status text not null default 'planning' check (
    status in (
      'planning',
      'producing',
      'inspecting',
      'improving',
      'approved',
      'completed_with_warnings',
      'failed'
    )
  ),
  retry_count integer not null default 0 check (retry_count >= 0 and retry_count <= 5),
  max_retries integer not null default 2 check (max_retries >= 0 and max_retries <= 5),
  final_quality_score integer check (final_quality_score is null or (final_quality_score >= 0 and final_quality_score <= 100)),
  render_job_id text,
  metadata_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_agent_workforce_runs_user_created
  on public.agent_workforce_runs (user_id, created_at desc);

create index if not exists idx_agent_workforce_runs_studio_status
  on public.agent_workforce_runs (studio_type, status);

create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_workforce_runs (id) on delete cascade,
  agent_role text not null,
  status text not null default 'running' check (status in ('pending', 'running', 'completed', 'failed', 'skipped')),
  input_summary text,
  output_artifact_json jsonb not null default '{}'::jsonb,
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_tasks_run_id
  on public.agent_tasks (run_id, created_at asc);

create table if not exists public.agent_quality_inspections (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.agent_workforce_runs (id) on delete cascade,
  cycle_number integer not null default 0,
  render_id text,
  audio_metrics_json jsonb not null default '{}'::jsonb,
  visual_score integer not null default 0 check (visual_score >= 0 and visual_score <= 100),
  defects_json jsonb not null default '[]'::jsonb,
  passed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_agent_quality_inspections_run_id
  on public.agent_quality_inspections (run_id, cycle_number asc);

create table if not exists public.agent_memory (
  id uuid primary key default gen_random_uuid(),
  memory_scope text not null check (memory_scope in ('brand', 'global')),
  user_id uuid references auth.users (id) on delete cascade,
  studio_type text not null,
  memory_key text not null,
  value_json jsonb not null default '{}'::jsonb,
  confidence numeric(4, 3) not null default 0.800,
  updated_at timestamptz not null default now(),
  unique (memory_scope, user_id, studio_type, memory_key)
);

create index if not exists idx_agent_memory_lookup
  on public.agent_memory (memory_scope, studio_type, user_id);

-- ============================================================================
-- Mandatory Row-Level Security (RLS)
-- ============================================================================

alter table public.agent_workforce_runs enable row level security;
alter table public.agent_workforce_runs force row level security;

alter table public.agent_tasks enable row level security;
alter table public.agent_tasks force row level security;

alter table public.agent_quality_inspections enable row level security;
alter table public.agent_quality_inspections force row level security;

alter table public.agent_memory enable row level security;
alter table public.agent_memory force row level security;

-- Authenticated users can read their own workforce runs & inspections
drop policy if exists "Users read own workforce runs" on public.agent_workforce_runs;
create policy "Users read own workforce runs"
  on public.agent_workforce_runs
  for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users read own agent tasks" on public.agent_tasks;
create policy "Users read own agent tasks"
  on public.agent_tasks
  for select
  to authenticated
  using (
    exists (
      select 1 from public.agent_workforce_runs r
      where r.id = agent_tasks.run_id and r.user_id = auth.uid()
    )
  );

drop policy if exists "Users read own quality inspections" on public.agent_quality_inspections;
create policy "Users read own quality inspections"
  on public.agent_quality_inspections
  for select
  to authenticated
  using (
    exists (
      select 1 from public.agent_workforce_runs r
      where r.id = agent_quality_inspections.run_id and r.user_id = auth.uid()
    )
  );

drop policy if exists "Users read own brand memory" on public.agent_memory;
create policy "Users read own brand memory"
  on public.agent_memory
  for select
  to authenticated
  using (memory_scope = 'brand' and user_id = auth.uid());

