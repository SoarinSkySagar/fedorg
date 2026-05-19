-- P5.3 Derived metric views.
-- These views are defined over the Ponder-managed tables and are applied
-- manually after Ponder has created the base schema.
-- Run: psql $DATABASE_URL -f migrations/001_views.sql
--
-- NOTE: Table names match the onchainTable definitions in ponder.schema.ts.
-- Ponder places all tables in the schema returned by PONDER_NAMESPACE_BUILD.schema
-- (default: "ponder"). Adjust the schema prefix if your deployment differs.

-- ── round_summaries ────────────────────────────────────────────────────────
-- Per-round aggregates: participant count, slashed count, total gas.
CREATE OR REPLACE VIEW round_summaries AS
SELECT
  r.id                                                AS round_id,
  r.model_id,
  r.round_number,
  r.timestamp,
  r.gas_used                                          AS total_gas,
  COUNT(p.client)                                     AS participant_count,
  COUNT(p.client) FILTER (WHERE p.slashed  = TRUE)   AS slashed_count,
  COUNT(p.client) FILTER (WHERE p.verified = TRUE)   AS verified_count
FROM "Round" r
LEFT JOIN "Participation" p ON r.id = p.round_id
GROUP BY r.id, r.model_id, r.round_number, r.timestamp, r.gas_used;

-- ── client_leaderboard ────────────────────────────────────────────────────
-- Per-client lifetime stats: rounds participated, ETH earned, slash count.
CREATE OR REPLACE VIEW client_leaderboard AS
SELECT
  p.client,
  COUNT(DISTINCT p.round_id)                        AS rounds_participated,
  COALESCE(SUM(rw.amount_wei), 0)                   AS total_rewards_wei,
  COUNT(p.client) FILTER (WHERE p.slashed = TRUE)   AS slash_count,
  COUNT(p.client) FILTER (WHERE p.verified = TRUE)  AS verified_count
FROM "Participation" p
LEFT JOIN "Reward" rw ON p.round_id = rw.round_id AND p.client = rw.client
GROUP BY p.client
ORDER BY total_rewards_wei DESC;

-- ── model_progress ────────────────────────────────────────────────────────
-- Per-model time series: one row per round ordered by round number.
-- `accuracy` will be NULL until the indexer is extended to fetch IPFS metadata.
CREATE OR REPLACE VIEW model_progress AS
SELECT
  r.model_id,
  r.round_number,
  r.id          AS round_id,
  r.cid,
  r.timestamp,
  NULL::float8  AS accuracy
FROM "Round" r
ORDER BY r.model_id, r.round_number;
