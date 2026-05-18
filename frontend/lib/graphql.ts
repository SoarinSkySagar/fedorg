import { GraphQLClient, gql } from "graphql-request"

const client = new GraphQLClient(
  process.env.NEXT_PUBLIC_INDEXER_GRAPHQL_URL ?? "http://localhost:42069/graphql"
)

// ─── Types ────────────────────────────────────────────────────────────────────

export type ClientStats = {
  totalRounds: number
  fltEarned: string // formatted ether string
  rank: number
}

export type ActiveModel = {
  id: string
  name: string
  accuracy: number | null
  datasetSize: number | null
  roundsRemaining: number
}

export type ActivityEvent = {
  id: string
  type: "round_joined" | "reward_received" | "training_started" | "slashed"
  description: string
  timestamp: number
  txHash?: string
}

export type ModelDetail = {
  id: string
  owner: string
  metricKind: string
  currentRound: number
  active: boolean
  createdAt: number
}

export type Round = {
  id: string
  roundNumber: number
  participants: number
  userStatus: "participated" | "not_joined" | "slashed" | null
  timestamp: number
  gasUsed: string | null
}

export type Participant = {
  address: string
  roundsParticipated: number
  fltEarned: string
}

export type AuditEvent = {
  id: string
  type: string
  description: string
  txHash: string
  timestamp: number
}

export type RoundStatus = {
  id: string
  phase: number // 0-4
  modelId: string
  startedAt: number
  endsAt: number
  completed: boolean
  fltEarned: string | null
}

export type RoundParticipant = {
  address: string
  status: "training" | "submitted" | "verified" | "slashed"
  potVerified: boolean
}

// ─── Mock data (fallback when indexer is offline) ─────────────────────────────

function mockClientStats(): ClientStats {
  return { totalRounds: 0, fltEarned: "0", rank: 0 }
}

function mockActiveModels(): ActiveModel[] {
  return []
}

function mockActivity(): ActivityEvent[] {
  return []
}

function mockRounds(): Round[] {
  return []
}

function mockParticipants(): Participant[] {
  return []
}

function mockAuditEvents(): AuditEvent[] {
  return []
}

function mockRoundStatus(roundId: string): RoundStatus {
  return {
    id: roundId,
    phase: 0,
    modelId: "",
    startedAt: Date.now() / 1000,
    endsAt: Date.now() / 1000 + 3600,
    completed: false,
    fltEarned: null,
  }
}

function mockRoundParticipants(): RoundParticipant[] {
  return []
}

// ─── Query functions ──────────────────────────────────────────────────────────

export async function getClientStats(address: string): Promise<ClientStats> {
  try {
    const query = gql`
      query ClientStats($address: String!) {
        participations(where: { client: { id: $address } }) {
          items {
            id
            rewardAmount
            slashed
          }
        }
      }
    `
    const data = await client.request<{
      participations: {
        items: Array<{ id: string; rewardAmount: string; slashed: boolean }>
      }
    }>(query, { address: address.toLowerCase() })

    const items = data.participations.items
    const totalRounds = items.length
    const fltEarned = items.reduce(
      (acc, p) => acc + BigInt(p.rewardAmount ?? "0"),
      BigInt(0)
    )

    return {
      totalRounds,
      fltEarned: (Number(fltEarned) / 1e18).toFixed(2),
      rank: 0,
    }
  } catch (e) {
    console.warn("[graphql] getClientStats failed, using mock", e)
    return mockClientStats()
  }
}

export async function getActiveModels(address: string): Promise<ActiveModel[]> {
  try {
    const query = gql`
      query ActiveModels($address: String!) {
        participations(
          where: { client: { id: $address } }
          orderBy: "createdAt"
          orderDirection: "desc"
        ) {
          items {
            id
            model {
              id
              name
              latestAccuracy
              activeRoundsCount
            }
          }
        }
      }
    `
    const data = await client.request<{
      participations: {
        items: Array<{
          id: string
          model: {
            id: string
            name: string
            latestAccuracy: number | null
            activeRoundsCount: number
          }
        }>
      }
    }>(query, { address: address.toLowerCase() })

    const seen = new Set<string>()
    const models: ActiveModel[] = []
    for (const p of data.participations.items) {
      if (!seen.has(p.model.id)) {
        seen.add(p.model.id)
        models.push({
          id: p.model.id,
          name: p.model.name ?? `Model #${p.model.id}`,
          accuracy: p.model.latestAccuracy,
          datasetSize: null,
          roundsRemaining: p.model.activeRoundsCount ?? 0,
        })
      }
    }
    return models
  } catch (e) {
    console.warn("[graphql] getActiveModels failed, using mock", e)
    return mockActiveModels()
  }
}

export async function getRecentActivity(
  address: string,
  limit = 20
): Promise<ActivityEvent[]> {
  try {
    const query = gql`
      query RecentActivity($address: String!, $limit: Int!) {
        participations(
          where: { client: { id: $address } }
          orderBy: "createdAt"
          orderDirection: "desc"
          limit: $limit
        ) {
          items {
            id
            createdAt
            rewardAmount
            slashed
            round {
              id
            }
          }
        }
      }
    `
    const data = await client.request<{
      participations: {
        items: Array<{
          id: string
          createdAt: number
          rewardAmount: string
          slashed: boolean
          round: { id: string }
        }>
      }
    }>(query, { address: address.toLowerCase(), limit })

    return data.participations.items.map((p) => {
      if (p.slashed) {
        return {
          id: p.id,
          type: "slashed" as const,
          description: `Your submission for round #${p.round.id} was flagged and your deposit was reduced.`,
          timestamp: p.createdAt,
        }
      }
      if (p.rewardAmount && BigInt(p.rewardAmount) > 0) {
        return {
          id: p.id,
          type: "reward_received" as const,
          description: `You earned ${(Number(p.rewardAmount) / 1e18).toFixed(2)} FLT for round #${p.round.id}.`,
          timestamp: p.createdAt,
        }
      }
      return {
        id: p.id,
        type: "round_joined" as const,
        description: `Joined round #${p.round.id}.`,
        timestamp: p.createdAt,
      }
    })
  } catch (e) {
    console.warn("[graphql] getRecentActivity failed, using mock", e)
    return mockActivity()
  }
}

export async function getModel(modelId: string): Promise<ModelDetail | null> {
  try {
    const query = gql`
      query GetModel($id: BigInt!) {
        model(id: $id) {
          id
          owner
          metricKind
          currentRound
          active
          createdAt
        }
      }
    `
    const data = await client.request<{
      model: {
        id: string
        owner: string
        metricKind: string
        currentRound: number
        active: boolean
        createdAt: number
      } | null
    }>(query, { id: modelId })

    if (!data.model) return null
    return {
      id: data.model.id,
      owner: data.model.owner,
      metricKind: data.model.metricKind,
      currentRound: data.model.currentRound,
      active: data.model.active,
      createdAt: Number(data.model.createdAt),
    }
  } catch (e) {
    console.warn("[graphql] getModel failed", e)
    return null
  }
}

export async function getModelRounds(modelId: string): Promise<Round[]> {
  try {
    const query = gql`
      query ModelRounds($modelId: BigInt!) {
        rounds(
          where: { modelId: $modelId }
          orderBy: "roundNumber"
          orderDirection: "desc"
        ) {
          items {
            id
            roundNumber
            participantCount
            timestamp
            gasUsed
          }
        }
      }
    `
    const data = await client.request<{
      rounds: {
        items: Array<{
          id: string
          roundNumber: number
          participantCount: number
          timestamp: number
          gasUsed: string
        }>
      }
    }>(query, { modelId })

    return data.rounds.items.map((r) => ({
      id: r.id,
      roundNumber: Number(r.roundNumber),
      participants: r.participantCount,
      userStatus: null,
      timestamp: Number(r.timestamp),
      gasUsed: r.gasUsed ?? null,
    }))
  } catch (e) {
    console.warn("[graphql] getModelRounds failed, using mock", e)
    return mockRounds()
  }
}

export async function getModelParticipants(
  modelId: string
): Promise<Participant[]> {
  try {
    const query = gql`
      query ModelParticipants($modelId: String!) {
        participations(where: { model: { id: $modelId } }) {
          items {
            client {
              id
              totalRounds
              totalRewards
            }
          }
        }
      }
    `
    const data = await client.request<{
      participations: {
        items: Array<{
          client: {
            id: string
            totalRounds: number
            totalRewards: string
          }
        }>
      }
    }>(query, { modelId })

    const seen = new Set<string>()
    const participants: Participant[] = []
    for (const p of data.participations.items) {
      if (!seen.has(p.client.id)) {
        seen.add(p.client.id)
        participants.push({
          address: p.client.id,
          roundsParticipated: p.client.totalRounds ?? 0,
          fltEarned: (Number(p.client.totalRewards ?? "0") / 1e18).toFixed(2),
        })
      }
    }
    return participants
  } catch (e) {
    console.warn("[graphql] getModelParticipants failed, using mock", e)
    return mockParticipants()
  }
}

export async function getModelAuditEvents(
  modelId: string
): Promise<AuditEvent[]> {
  try {
    const query = gql`
      query ModelAuditEvents($modelId: String!) {
        auditEvents(
          where: { model: { id: $modelId } }
          orderBy: "timestamp"
          orderDirection: "desc"
        ) {
          items {
            id
            eventType
            description
            txHash
            timestamp
          }
        }
      }
    `
    const data = await client.request<{
      auditEvents: {
        items: Array<{
          id: string
          eventType: string
          description: string
          txHash: string
          timestamp: number
        }>
      }
    }>(query, { modelId })

    return data.auditEvents.items.map((item) => ({
      id: item.id,
      type: item.eventType,
      description: item.description,
      txHash: item.txHash,
      timestamp: item.timestamp,
    }))
  } catch (e) {
    console.warn("[graphql] getModelAuditEvents failed, using mock", e)
    return mockAuditEvents()
  }
}

export async function getRoundStatus(roundId: string): Promise<RoundStatus> {
  try {
    const query = gql`
      query RoundStatus($roundId: String!) {
        round(id: $roundId) {
          id
          phase
          model {
            id
          }
          startedAt
          endsAt
          completed
          totalRewardAmount
        }
      }
    `
    const data = await client.request<{
      round: {
        id: string
        phase: number
        model: { id: string }
        startedAt: number
        endsAt: number
        completed: boolean
        totalRewardAmount: string | null
      }
    }>(query, { roundId })

    const r = data.round
    return {
      id: r.id,
      phase: r.phase ?? 0,
      modelId: r.model.id,
      startedAt: r.startedAt,
      endsAt: r.endsAt,
      completed: r.completed,
      fltEarned: r.totalRewardAmount
        ? (Number(r.totalRewardAmount) / 1e18).toFixed(2)
        : null,
    }
  } catch (e) {
    console.warn("[graphql] getRoundStatus failed, using mock", e)
    return mockRoundStatus(roundId)
  }
}

export async function getRoundParticipants(
  roundId: string
): Promise<RoundParticipant[]> {
  try {
    const query = gql`
      query RoundParticipants($roundId: String!) {
        participations(where: { round: { id: $roundId } }) {
          items {
            client {
              id
            }
            status
            potVerified
          }
        }
      }
    `
    const data = await client.request<{
      participations: {
        items: Array<{
          client: { id: string }
          status: string
          potVerified: boolean
        }>
      }
    }>(query, { roundId })

    return data.participations.items.map((p) => ({
      address: p.client.id,
      status: (p.status ?? "training") as RoundParticipant["status"],
      potVerified: p.potVerified ?? false,
    }))
  } catch (e) {
    console.warn("[graphql] getRoundParticipants failed, using mock", e)
    return mockRoundParticipants()
  }
}
