"use client"

import { use, useEffect, useRef } from "react"
import { useQuery } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import { getRoundStatus, getRoundParticipants } from "@/lib/graphql"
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

export default function RoundMonitorPage({
  params,
}: {
  params: Promise<{ roundId: string }>
}) {
  const { roundId } = use(params)
  const { address } = useAccount()
  const confettiFired = useRef(false)

  const { data: roundStatus, isLoading: loadingStatus } = useQuery({
    queryKey: ["round-status", roundId],
    queryFn: () => getRoundStatus(roundId),
    refetchInterval: 5000,
  })

  const { data: participants, isLoading: loadingParticipants } = useQuery({
    queryKey: ["round-participants", roundId],
    queryFn: () => getRoundParticipants(roundId),
    refetchInterval: 5000,
  })

  // Fire confetti when round completes
  useEffect(() => {
    if (roundStatus?.completed && !confettiFired.current) {
      confettiFired.current = true
      import("canvas-confetti").then((m) => {
        m.default({ particleCount: 150, spread: 70, origin: { y: 0.6 } })
      })
    }
  }, [roundStatus?.completed])

  const userParticipant = participants?.find(
    (p) =>
      address && p.address.toLowerCase() === address.toLowerCase()
  )

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Round #{roundId.slice(0, 8)}</h1>
        <p className="text-sm text-muted-foreground">
          Live round monitor — updates every 5 seconds
        </p>
      </div>

      {/* Phase stepper */}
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

      {/* Round complete card */}
      {roundStatus?.completed && (
        <Card className="border-green-500 bg-green-50 dark:bg-green-950/30">
          <CardHeader>
            <CardTitle className="text-green-700 dark:text-green-300">
              Round complete!
            </CardTitle>
            <CardDescription>
              {roundStatus.fltEarned
                ? `You earned ${roundStatus.fltEarned} FLT for your contribution.`
                : "Training has finished and rewards are being distributed."}
            </CardDescription>
          </CardHeader>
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
                      <Badge
                        variant={STATUS_VARIANT[p.status] ?? "outline"}
                      >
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
