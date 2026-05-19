"use client"

import { use, useEffect, useRef, useState, useCallback } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import { getRoundStatus, getRoundParticipants } from "@/lib/graphql"
import { subscribeToRoundUpdates, subscribeToParticipationUpdates } from "@/lib/subscriptions"
import { PhaseStepper } from "@/components/rounds/phase-stepper"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { toast } from "sonner"
import { ExternalLink } from "lucide-react"
import { formatUsdFromEth } from "@/lib/currency"

const BASESCAN = process.env.NEXT_PUBLIC_BASESCAN_URL ?? "https://sepolia.basescan.org"

function shortenAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

const STATUS_VARIANT: Record<
  string,
  "default" | "secondary" | "destructive" | "outline"
> = {
  training: "secondary",
  submitted: "default",
  verified: "secondary",
  slashed: "destructive",
}

// CountUp: animates a number from 0 to target over `duration` ms
function useCountUp(target: number, duration = 1200, active = true) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    if (!active || target === 0) {
      setValue(target)
      return
    }
    let start: number | null = null
    let frame: number
    const step = (ts: number) => {
      if (!start) start = ts
      const progress = Math.min((ts - start) / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(eased * target)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, active])
  return value
}

export default function RoundMonitorPage({
  params,
}: {
  params: Promise<{ roundId: string }>
}) {
  const { roundId } = use(params)
  const { address } = useAccount()
  const queryClient = useQueryClient()
  const confettiFired = useRef(false)
  const toastShown = useRef(false)

  const { data: roundStatus, isLoading: loadingStatus } = useQuery({
    queryKey: ["round-status", roundId],
    queryFn: () => getRoundStatus(roundId),
    // polling fallback — WS subscription overrides this in practice
    refetchInterval: (query) => (query.state.data?.completed ? false : 5000),
  })

  const { data: participants, isLoading: loadingParticipants } = useQuery({
    queryKey: ["round-participants", roundId],
    queryFn: () => getRoundParticipants(roundId),
    // spec: 2s polling is acceptable for participant table
    refetchInterval: (query) => (query.state.data ? 2000 : false),
  })

  // WebSocket subscription — overrides polling for round state changes
  const handleRoundUpdate = useCallback(
    (data: { phase?: number; completed?: boolean; totalRewardAmountWei?: string | null }) => {
      queryClient.setQueryData(
        ["round-status", roundId],
        (old: typeof roundStatus) => {
          if (!old) return old
          return {
            ...old,
            phase: data.phase ?? old.phase,
            completed: data.completed ?? old.completed,
            ethEarned:
              data.totalRewardAmountWei != null
                ? (Number(data.totalRewardAmountWei) / 1e18).toFixed(2)
                : old.ethEarned,
          }
        }
      )
    },
    [queryClient, roundId]
  )

  const refreshParticipants = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["round-participants", roundId] })
  }, [queryClient, roundId])

  useEffect(() => {
    const unsubRound = subscribeToRoundUpdates(roundId, handleRoundUpdate, (err) =>
      console.warn("[ws] round subscription error, falling back to polling", err)
    )
    const unsubPart = subscribeToParticipationUpdates(roundId, refreshParticipants, (err) =>
      console.warn("[ws] participation subscription error", err)
    )
    return () => {
      unsubRound()
      unsubPart()
    }
  }, [roundId, handleRoundUpdate, refreshParticipants])

  // Confetti + toast on round completion
  useEffect(() => {
    if (!roundStatus?.completed) return
    if (!confettiFired.current) {
      confettiFired.current = true
      import("canvas-confetti").then((m) => {
        m.default({ particleCount: 150, spread: 70, origin: { y: 0.6 } })
      })
    }
    if (!toastShown.current) {
      toastShown.current = true
      const earnedEth = roundStatus.ethEarned
      if (earnedEth && parseFloat(earnedEth) > 0) {
        toast.success(`Round complete! You earned ${earnedEth} ETH`, {
          description: "Rewards have been added to your account.",
          duration: 8000,
        })
      } else {
        toast.success("Round complete!", {
          description: "Training has finished and rewards are being distributed.",
          duration: 5000,
        })
      }
    }
  }, [roundStatus?.completed, roundStatus?.ethEarned])

  const ethAmount = parseFloat(roundStatus?.ethEarned ?? "0")
  const animatedEth = useCountUp(ethAmount, 1400, roundStatus?.completed === true)
  const rewardUsd = formatUsdFromEth(roundStatus?.ethEarned)

  const userParticipant = participants?.find(
    (p) => address && p.address.toLowerCase() === address.toLowerCase()
  )

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Round #{roundId.slice(0, 8)}</h1>
        <p className="text-sm text-muted-foreground">
          Live monitor — WebSocket-driven, polling every 2 s
        </p>
      </div>

      {/* Phase stepper — centerpiece */}
      <Card>
        <CardHeader>
          <CardTitle>Round progress</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingStatus ? (
            <div className="flex gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <Skeleton key={i} className="h-10 flex-1" />
              ))}
            </div>
          ) : (
            <PhaseStepper currentPhase={roundStatus?.phase ?? 0} />
          )}
        </CardContent>
      </Card>

      {/* Round complete card with CountUp */}
      {roundStatus?.completed && (
        <Card className="border-green-500 bg-green-50 dark:bg-green-950/30">
          <CardHeader>
            <CardTitle className="text-green-700 dark:text-green-300">
              Round complete!
            </CardTitle>
            <CardDescription>
              {ethAmount > 0 ? (
                <>
                  You earned{" "}
                  <span className="text-xl font-bold tabular-nums text-green-700 dark:text-green-300">
                    {animatedEth.toFixed(2)}
                  </span>{" "}
                  ETH for your contribution{rewardUsd ? ` (${rewardUsd})` : ""}.
                  {roundStatus.ethEarned && (
                    <> &nbsp;</>
                  )}
                </>
              ) : (
                "Training has finished and rewards are being distributed."
              )}
            </CardDescription>
          </CardHeader>
          {roundStatus.ethEarned && (
            <CardContent>
              <a
                href={`${BASESCAN}/address/${address}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-green-600 hover:underline"
              >
                View on Basescan
                <ExternalLink className="size-3" aria-hidden />
              </a>
            </CardContent>
          )}
        </Card>
      )}

      {/* User progress card */}
      {userParticipant && !roundStatus?.completed && (
        <Card>
          <CardHeader>
            <CardTitle>Your training status</CardTitle>
            <CardDescription>
              {userParticipant.status === "training"
                ? "Your local training is running. This may take a few minutes depending on your dataset size."
                : userParticipant.status === "submitted"
                ? "Your parameters have been submitted and are awaiting verification."
                : userParticipant.status === "verified"
                ? "Your submission has been verified. Waiting for other participants to finish."
                : "Your submission was flagged. Contact support if you believe this is an error."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Badge variant={STATUS_VARIANT[userParticipant.status] ?? "outline"}>
              {userParticipant.status.charAt(0).toUpperCase() +
                userParticipant.status.slice(1)}
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Participants table */}
      <Card>
        <CardHeader>
          <CardTitle>Participants</CardTitle>
          <CardDescription>
            Updates in real time — refreshes every 2 seconds
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingParticipants ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !participants || participants.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No participants yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Proof of training</TableHead>
                  <TableHead>Last updated</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {participants.map((p) => (
                  <TableRow key={p.address}>
                    <TableCell>
                      <code className="font-mono text-sm">
                        {shortenAddr(p.address)}
                      </code>
                      {address &&
                        p.address.toLowerCase() === address.toLowerCase() && (
                          <Badge variant="secondary" className="ml-2">
                            You
                          </Badge>
                        )}
                    </TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[p.status] ?? "outline"}>
                        {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.potVerified ? (
                        <Badge variant="secondary">Verified</Badge>
                      ) : (
                        <Badge variant="outline">Pending</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-xs">
                      —
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
