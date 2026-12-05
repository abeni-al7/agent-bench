CREATE TABLE IF NOT EXISTS runs (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  variant_id text NOT NULL,
  parent_run_id bigint REFERENCES runs(id),
  model text NOT NULL,
  tools boolean NOT NULL,
  instructions text NOT NULL,
  suggestion jsonb,
  metrics jsonb NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS results (
  run_id bigint NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
  case_id text NOT NULL,
  split text NOT NULL CHECK (split IN ('train', 'test')),
  expected text NOT NULL,
  predicted text,
  escalate_expected boolean NOT NULL,
  escalate_predicted boolean,
  correct boolean NOT NULL,
  reason text,
  tool_calls jsonb NOT NULL DEFAULT '[]',
  steps integer NOT NULL,
  tokens integer NOT NULL,
  latency_ms integer NOT NULL,
  error text,
  PRIMARY KEY (run_id, case_id)
);

CREATE INDEX IF NOT EXISTS results_case_idx ON results (case_id);
