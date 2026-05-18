import { onchainTable } from "ponder";

export const Round = onchainTable("Round", (p) => ({
  id: p.text().primaryKey(),
  modelId: p.bigint().notNull(),
  roundNumber: p.bigint().notNull(),
  cid: p.text().notNull(),
  timestamp: p.bigint().notNull(),
}));
