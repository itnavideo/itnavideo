-- Durable Render State Machine + Transactional Credit Ledger
-- Run this migration in Supabase SQL Editor.

CREATE TABLE IF NOT EXISTS public.render_jobs (
  render_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  provider TEXT NOT NULL CHECK (provider IN ('aws_lambda', 'gcp_cloud_run')),
  mode TEXT NOT NULL,
  title TEXT,
  state TEXT NOT NULL DEFAULT 'reserved'
    CHECK (state IN ('reserved', 'dispatching', 'rendering', 'uploading', 'completed', 'cancelling', 'cancelled', 'failed')),
  credit_state TEXT NOT NULL DEFAULT 'reserved'
    CHECK (credit_state IN ('reserved', 'committed', 'released')),
  reserved_credit_units INTEGER NOT NULL DEFAULT 0,
  bucket_name TEXT,
  output_key TEXT,
  execution_name TEXT,
  payload_hash TEXT,
  idempotency_key TEXT UNIQUE,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_render_jobs_user_created
  ON public.render_jobs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_render_jobs_active_state
  ON public.render_jobs (state)
  WHERE state IN ('reserved', 'dispatching', 'rendering', 'uploading', 'cancelling');

-- Mandatory Row-Level Security (AGENTS.md Section 8)
ALTER TABLE public.render_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.render_jobs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own render jobs" ON public.render_jobs;
CREATE POLICY "Users can view own render jobs"
  ON public.render_jobs
  FOR SELECT
  USING (auth.uid()::text = user_id);

-- Atomic once-only terminal transition & credit settlement RPC
CREATE OR REPLACE FUNCTION public.settle_render_job(
  p_render_id TEXT,
  p_next_state TEXT,
  p_next_credit_state TEXT,
  p_output_key TEXT DEFAULT NULL,
  p_error_message TEXT DEFAULT NULL
)
RETURNS TABLE (
  settled BOOLEAN,
  render_id TEXT,
  user_id TEXT,
  state TEXT,
  credit_state TEXT,
  reserved_credit_units INTEGER,
  output_key TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.render_jobs%ROWTYPE;
BEGIN
  UPDATE public.render_jobs AS rj
  SET
    state = p_next_state,
    credit_state = p_next_credit_state,
    output_key = COALESCE(p_output_key, rj.output_key),
    error_message = COALESCE(p_error_message, rj.error_message),
    updated_at = now(),
    settled_at = now()
  WHERE rj.render_id = p_render_id
    AND rj.state IN ('reserved', 'dispatching', 'rendering', 'uploading', 'cancelling')
    AND rj.credit_state = 'reserved'
  RETURNING * INTO v_row;

  IF FOUND THEN
    RETURN QUERY SELECT TRUE, v_row.render_id, v_row.user_id, v_row.state, v_row.credit_state, v_row.reserved_credit_units, v_row.output_key;
    RETURN;
  END IF;

  SELECT * INTO v_row FROM public.render_jobs WHERE public.render_jobs.render_id = p_render_id;
  IF FOUND THEN
    RETURN QUERY SELECT FALSE, v_row.render_id, v_row.user_id, v_row.state, v_row.credit_state, v_row.reserved_credit_units, v_row.output_key;
    RETURN;
  END IF;

  RETURN;
END;
$$;

-- Lock down RPC execution strictly to server service_role (never anon/authenticated)
REVOKE EXECUTE ON FUNCTION public.settle_render_job(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_render_job(TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

