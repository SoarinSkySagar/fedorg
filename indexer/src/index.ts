import { ponder } from "ponder:registry";
import * as schema from "ponder:schema";
import { eq, and, like } from "ponder";

// ── ModelRegistry.NewModelRegistered ──────────────────────────────────────
ponder.on("ModelRegistry:NewModelRegistered", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction } = event;

  console.info(
    `[NewModelRegistered] modelId=${args.modelId} tx=${transaction.hash} block=${block.number}`,
  );

  await db.insert(schema.Model).values({
    id: args.modelId,
    owner: args.owner,
    architectureHash: args.architectureHash,
    metricKind: args.metricKind,
    currentRound: 0n,
    active: true,
    createdAt: block.timestamp,
    registryTxHash: transaction.hash,
  }).onConflictDoNothing();
});

// ── ModelRegistry.RoundCommitted ───────────────────────────────────────────
// Creates the Round and one Participation row per participant.
ponder.on("ModelRegistry:RoundCommitted", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction, transactionReceipt } = event;

  const roundId = `${args.modelId}-${args.roundId}`;

  console.info(
    `[RoundCommitted] roundId=${roundId} tx=${transaction.hash} block=${block.number}`,
  );

  await db.insert(schema.Round).values({
    id: roundId,
    modelId: args.modelId,
    roundNumber: args.roundId,
    cid: args.cid,
    timestamp: block.timestamp,
    txHash: transaction.hash,
    gasUsed: transactionReceipt.gasUsed,
    participantCount: args.participants.length,
  }).onConflictDoNothing();

  // Update Model.currentRound
  await db.update(schema.Model, { id: args.modelId }).set({
    currentRound: args.roundId,
  });

  // Create one Participation row per participant
  const participations = args.participants.map((client, i) => ({
    roundId,
    client,
    datasetSize: args.datasetSizes[i] ?? 0n,
    potCommittedAt: null as bigint | null,
    potHash: null as `0x${string}` | null,
    verified: false,
    slashed: false,
  }));

  for (const p of participations) {
    await db.insert(schema.Participation).values(p).onConflictDoNothing();
  }
});

// ── VerificationOracle.PoTCommitted ───────────────────────────────────────
// Client has committed a training hash; find and update their Participation.
// The oracle's `round` param equals the per-model roundNumber (bigint).
ponder.on("VerificationOracle:PoTCommitted", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction } = event;

  console.info(
    `[PoTCommitted] round=${args.roundId} client=${args.client} tx=${transaction.hash} block=${block.number}`,
  );

  // Find matching Participation: roundId ends with "-${args.roundId}"
  const rows = await db.sql
    .select({ roundId: schema.Participation.roundId, client: schema.Participation.client })
    .from(schema.Participation)
    .where(
      and(
        eq(schema.Participation.client, args.client),
        like(schema.Participation.roundId, `%-${args.roundId}`),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    console.warn(
      `[PoTCommitted] no Participation found for round=${args.roundId} client=${args.client}`,
    );
    return;
  }

  await db.update(schema.Participation, { roundId: row.roundId, client: args.client }).set({
    potCommittedAt: block.timestamp,
    potHash: args.hash,
  });
});

// ── VerificationOracle.PoTConfirmed ───────────────────────────────────────
ponder.on("VerificationOracle:PoTConfirmed", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction } = event;

  console.info(
    `[PoTConfirmed] round=${args.roundId} client=${args.client} tx=${transaction.hash} block=${block.number}`,
  );

  const rows = await db.sql
    .select({ roundId: schema.Participation.roundId })
    .from(schema.Participation)
    .where(
      and(
        eq(schema.Participation.client, args.client),
        like(schema.Participation.roundId, `%-${args.roundId}`),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    console.warn(
      `[PoTConfirmed] no Participation found for round=${args.roundId} client=${args.client}`,
    );
    return;
  }

  await db.update(schema.Participation, { roundId: row.roundId, client: args.client }).set({
    verified: true,
  });
});

// ── VerificationOracle.PoTRejected ────────────────────────────────────────
// Creates a Slash record and marks the Participation as slashed.
ponder.on("VerificationOracle:PoTRejected", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction } = event;

  console.info(
    `[PoTRejected] round=${args.roundId} client=${args.client} tx=${transaction.hash} block=${block.number}`,
  );

  const rows = await db.sql
    .select({ roundId: schema.Participation.roundId })
    .from(schema.Participation)
    .where(
      and(
        eq(schema.Participation.client, args.client),
        like(schema.Participation.roundId, `%-${args.roundId}`),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) {
    console.warn(
      `[PoTRejected] no Participation found for round=${args.roundId} client=${args.client}`,
    );
    return;
  }

  // Read current slashAmount from the VerificationOracle (same-block view call)
  const slashAmount = await context.client.readContract({
    abi: context.contracts.VerificationOracle.abi,
    address: context.contracts.VerificationOracle.address!,
    functionName: "slashAmount",
  }) as bigint;

  await db.insert(schema.Slash).values({
    id: transaction.hash,
    modelId: args.modelId,
    roundId: args.roundId,
    client: args.client,
    amountWei: slashAmount,
    reason: args.reason,
    txHash: transaction.hash,
    timestamp: block.timestamp,
  }).onConflictDoNothing();

  await db.update(schema.Participation, { roundId: row.roundId, client: args.client }).set({
    slashed: true,
  });
});

// ── StakingPool.Staked ────────────────────────────────────────────────────
ponder.on("StakingPool:Staked", async ({ event, context }) => {
  const { db } = context;
  const { args, transaction, block } = event;

  console.info(
    `[Staked] client=${args.client} amount=${args.amount} tx=${transaction.hash} block=${block.number}`,
  );

  await db.insert(schema.Stake).values({
    id: args.client,
    client: args.client,
    currentStakeWei: args.amount,
    lifetimeStakedWei: args.amount,
    lifetimeWithdrawnWei: 0n,
    lifetimeSlashedWei: 0n,
  }).onConflictDoUpdate((row) => ({
    currentStakeWei: row.currentStakeWei + args.amount,
    lifetimeStakedWei: row.lifetimeStakedWei + args.amount,
  }));
});

// ── StakingPool.Withdrawn ────────────────────────────────────────────────
ponder.on("StakingPool:Withdrawn", async ({ event, context }) => {
  const { db } = context;
  const { args, transaction, block } = event;

  console.info(
    `[Withdrawn] client=${args.client} amount=${args.amount} tx=${transaction.hash} block=${block.number}`,
  );

  const existing = await db.find(schema.Stake, { id: args.client });
  if (!existing) return;

  await db.update(schema.Stake, { id: args.client }).set((row) => ({
    currentStakeWei: row.currentStakeWei - args.amount,
    lifetimeWithdrawnWei: row.lifetimeWithdrawnWei + args.amount,
  }));
});

// ── StakingPool.Slashed ──────────────────────────────────────────────────
ponder.on("StakingPool:Slashed", async ({ event, context }) => {
  const { db } = context;
  const { args, transaction, block } = event;

  console.info(
    `[Slashed] client=${args.client} amount=${args.amount} round=${args.roundId} tx=${transaction.hash} block=${block.number}`,
  );

  const existing = await db.find(schema.Stake, { id: args.client });
  if (!existing) return;

  await db.update(schema.Stake, { id: args.client }).set((row) => ({
    currentStakeWei: row.currentStakeWei - args.amount,
    lifetimeSlashedWei: row.lifetimeSlashedWei + args.amount,
  }));
});

// ── RewardDistributor.RewardDistributed ──────────────────────────────────
ponder.on("RewardDistributor:RewardDistributed", async ({ event, context }) => {
  const { db } = context;
  const { args, block, transaction, transactionReceipt } = event;

  const roundId = `${args.modelId}-${args.roundId}`;

  console.info(
    `[RewardDistributed] roundId=${roundId} tx=${transaction.hash} block=${block.number}`,
  );

  for (let i = 0; i < args.recipients.length; i++) {
    const client = args.recipients[i]!;
    const amount = args.amounts[i] ?? 0n;

    await db.insert(schema.Reward).values({
      roundId,
      client,
      amountWei: amount,
      distributedAt: block.timestamp,
      txHash: transaction.hash,
    }).onConflictDoNothing();
  }
});
