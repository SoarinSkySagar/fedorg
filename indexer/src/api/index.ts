import { db } from "ponder:api";
import schema from "ponder:schema";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { client, graphql, sql } from "ponder";

const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS ?? "http://localhost:3000"
).split(",");

const app = new Hono();

// CORS — allow the frontend origin (and all origins in dev).
app.use(
  "*",
  cors({
    origin: (origin) =>
      ALLOWED_ORIGINS.includes("*") || ALLOWED_ORIGINS.includes(origin)
        ? origin
        : ALLOWED_ORIGINS[0]!,
    allowMethods: ["GET", "POST", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  }),
);

// ── Ponder built-in middleware ─────────────────────────────────────────────

// @ponder/client – SQL-over-HTTP for the frontend SDK
app.use("/sql/*", client({ db, schema }));

// GraphQL — auto-generated schema from ponder.schema.ts (tables + relations).
// WebSocket subscriptions for Round and Participation are enabled automatically.
app.use("/", graphql({ db, schema }));
app.use("/graphql", graphql({ db, schema }));

// ── Derived-view REST resolvers (P5.3 / P5.4) ─────────────────────────────
// These query the SQL views created by migrations/001_views.sql.
// They satisfy the P5.4 "custom resolver" requirement without reimplementing
// the GraphQL server — REST is intentional given Ponder's middleware design.

// GET /api/round-summaries?modelId=1
app.get("/api/round-summaries", async (c) => {
  const modelId = c.req.query("modelId");
  let query: ReturnType<typeof db.execute>;

  if (modelId !== undefined) {
    query = db.execute(
      sql`SELECT * FROM round_summaries WHERE model_id = ${BigInt(modelId)} ORDER BY round_number`,
    );
  } else {
    query = db.execute(
      sql`SELECT * FROM round_summaries ORDER BY model_id, round_number`,
    );
  }

  const result = await query;
  return c.json({ data: result.rows });
});

// GET /api/client-leaderboard?limit=20
app.get("/api/client-leaderboard", async (c) => {
  const limit = parseInt(c.req.query("limit") ?? "50");
  const result = await db.execute(
    sql`SELECT * FROM client_leaderboard LIMIT ${limit}`,
  );
  return c.json({ data: result.rows });
});

// GET /api/model-progress?modelId=1  (modelId is required)
app.get("/api/model-progress", async (c) => {
  const modelId = c.req.query("modelId");
  if (!modelId) {
    return c.json({ error: "modelId query parameter is required" }, 400);
  }
  const result = await db.execute(
    sql`SELECT * FROM model_progress WHERE model_id = ${BigInt(modelId)} ORDER BY round_number`,
  );
  return c.json({ data: result.rows });
});

export default app;
