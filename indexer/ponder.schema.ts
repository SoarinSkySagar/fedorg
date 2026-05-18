import { onchainTable, relations, primaryKey } from "ponder";

// ── Core entities ──────────────────────────────────────────────────────────

export const Model = onchainTable("Model", (p) => ({
  id: p.bigint().primaryKey(),           // modelId (uint256 from contract)
  owner: p.hex().notNull(),              // address
  architectureHash: p.hex().notNull(),   // bytes32
  metricKind: p.text().notNull(),
  currentRound: p.bigint().notNull(),
  active: p.boolean().notNull(),
  createdAt: p.bigint().notNull(),       // block.timestamp (unix seconds)
  registryTxHash: p.hex().notNull(),     // transaction.hash
}));

export const Round = onchainTable("Round", (p) => ({
  id: p.text().primaryKey(),             // "${modelId}-${roundNumber}"
  modelId: p.bigint().notNull(),
  roundNumber: p.bigint().notNull(),
  cid: p.text().notNull(),
  timestamp: p.bigint().notNull(),       // block.timestamp (unix seconds)
  txHash: p.hex().notNull(),
  gasUsed: p.bigint().notNull(),
  participantCount: p.integer().notNull(),
}));

export const Participation = onchainTable(
  "Participation",
  (p) => ({
    roundId: p.text().notNull(),         // references Round.id
    client: p.hex().notNull(),           // address
    datasetSize: p.bigint().notNull(),
    potCommittedAt: p.bigint(),          // nullable until PoTCommitted fires
    potHash: p.hex(),                    // nullable bytes32 (0x-prefixed hex)
    verified: p.boolean().notNull(),
    slashed: p.boolean().notNull(),
  }),
  (table) => ({
    pk: primaryKey({ columns: [table.roundId, table.client] }),
  }),
);

export const Stake = onchainTable("Stake", (p) => ({
  id: p.hex().primaryKey(),             // client address
  client: p.hex().notNull(),
  currentAmount: p.bigint().notNull(),
  lifetimeStaked: p.bigint().notNull(),
  lifetimeWithdrawn: p.bigint().notNull(),
  lifetimeSlashed: p.bigint().notNull(),
}));

export const Reward = onchainTable(
  "Reward",
  (p) => ({
    roundId: p.text().notNull(),         // references Round.id
    client: p.hex().notNull(),           // address
    amount: p.bigint().notNull(),
    distributedAt: p.bigint().notNull(), // block.timestamp (unix seconds)
    txHash: p.hex().notNull(),
  }),
  (table) => ({
    pk: primaryKey({ columns: [table.roundId, table.client] }),
  }),
);

export const Slash = onchainTable("Slash", (p) => ({
  id: p.hex().primaryKey(),             // transaction.hash
  client: p.hex().notNull(),
  amount: p.bigint().notNull(),
  round: p.bigint().notNull(),          // raw round param from VerificationOracle
  reason: p.text().notNull(),
  txHash: p.hex().notNull(),
  timestamp: p.bigint().notNull(),
}));

// ── Relations ──────────────────────────────────────────────────────────────

export const ModelRelations = relations(Model, ({ many }) => ({
  rounds: many(Round),
}));

export const RoundRelations = relations(Round, ({ one, many }) => ({
  model: one(Model, { fields: [Round.modelId], references: [Model.id] }),
  participations: many(Participation),
  rewards: many(Reward),
}));

export const ParticipationRelations = relations(Participation, ({ one }) => ({
  round: one(Round, { fields: [Participation.roundId], references: [Round.id] }),
}));

export const RewardRelations = relations(Reward, ({ one }) => ({
  round: one(Round, { fields: [Reward.roundId], references: [Round.id] }),
}));
