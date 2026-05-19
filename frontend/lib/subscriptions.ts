"use client"

import { createClient } from "graphql-ws"

let _client: ReturnType<typeof createClient> | null = null

function getWsClient() {
  if (typeof window === "undefined") return null
  if (!_client) {
    _client = createClient({
      url:
        process.env.NEXT_PUBLIC_INDEXER_WS_URL ??
        "ws://localhost:42069/graphql",
      retryAttempts: 3,
      shouldRetry: () => true,
    })
  }
  return _client
}

export function subscribeToRoundUpdates(
  roundId: string,
  onData: (data: {
    phase?: number
    completed?: boolean
    totalRewardAmountWei?: string | null
  }) => void,
  onError?: (err: unknown) => void
): () => void {
  const client = getWsClient()
  if (!client) return () => {}

  return client.subscribe(
    {
      query: `subscription RoundUpdates($id: String!) {
        round(id: $id) {
          id
          phase: currentPhase
          completed
          totalRewardAmountWei
        }
      }`,
      variables: { id: roundId },
    },
    {
      next({ data }) {
        const r = (data as { round?: typeof data })?.round
        if (r) onData(r as Parameters<typeof onData>[0])
      },
      error(err) {
        onError?.(err)
      },
      complete() {},
    }
  )
}

export function subscribeToParticipationUpdates(
  roundId: string,
  onRefresh: () => void,
  onError?: (err: unknown) => void
): () => void {
  const client = getWsClient()
  if (!client) return () => {}

  return client.subscribe(
    {
      query: `subscription ParticipationUpdates($roundId: String!) {
        participations(where: { roundId: $roundId }) {
          items {
            client
            verified
            slashed
          }
        }
      }`,
      variables: { roundId },
    },
    {
      next() {
        onRefresh()
      },
      error(err) {
        onError?.(err)
      },
      complete() {},
    }
  )
}
