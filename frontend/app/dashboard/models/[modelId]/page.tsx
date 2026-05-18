"use client"

import { use } from "react"
import { useQuery } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import {
  getModelRounds,
  getModelParticipants,
  getModelAuditEvents,
} from "@/lib/graphql"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import { ExternalLink } from "lucide-react"

function shortenAddr(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`
}

function timeAgo(timestamp: number): string {
  const diff = Math.floor(Date.now() / 1000 - timestamp)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export default function ModelDetailPage({
  params,
}: {
  params: Promise<{ modelId: string }>
}) {
  const { modelId } = use(params)
  const { address } = useAccount()

  const { data: rounds, isLoading: loadingRounds } = useQuery({
    queryKey: ["model-rounds", modelId],
    queryFn: () => getModelRounds(modelId),
  })

  const { data: participants, isLoading: loadingParticipants } = useQuery({
    queryKey: ["model-participants", modelId],
    queryFn: () => getModelParticipants(modelId),
  })

  const { data: auditEvents, isLoading: loadingAudit } = useQuery({
    queryKey: ["model-audit", modelId],
    queryFn: () => getModelAuditEvents(modelId),
  })

  // Build accuracy series from rounds for the performance chart
  const accuracyData =
    rounds
      ?.filter((r) => r.userStatus !== null)
      .map((r, i) => ({ round: r.roundNumber ?? i + 1, accuracy: null }))
      .reverse() ?? []

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">
            Model #{modelId.slice(0, 8)}
          </h1>
          <p className="text-sm text-muted-foreground font-mono">
            {shortenAddr(modelId.length >= 10 ? modelId : "0x0000000000")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{rounds?.length ?? 0} rounds</Badge>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="rounds">
        <TabsList>
          <TabsTrigger value="rounds">Rounds</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="participants">Participants</TabsTrigger>
          <TabsTrigger value="audit">Audit trail</TabsTrigger>
        </TabsList>

        {/* Rounds tab */}
        <TabsContent value="rounds">
          {loadingRounds ? (
            <div className="flex flex-col gap-2 mt-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !rounds || rounds.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-4 text-center py-8">
              No rounds have been run yet.
            </p>
          ) : (
            <Table className="mt-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Round #</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Your status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rounds.map((round) => (
                  <TableRow key={round.id}>
                    <TableCell className="font-medium">
                      {round.roundNumber}
                    </TableCell>
                    <TableCell>{round.participants}</TableCell>
                    <TableCell>
                      {round.userStatus === "participated" && (
                        <Badge variant="secondary">Participated</Badge>
                      )}
                      {round.userStatus === "slashed" && (
                        <Badge variant="destructive">Flagged</Badge>
                      )}
                      {(round.userStatus === "not_joined" ||
                        round.userStatus === null) && (
                        <Badge variant="outline">Not joined</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {timeAgo(round.timestamp)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        {/* Performance tab */}
        <TabsContent value="performance">
          <div className="mt-4">
            {accuracyData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No performance data available yet.
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={accuracyData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="round"
                    label={{ value: "Round", position: "insideBottom", offset: -5 }}
                  />
                  <YAxis
                    domain={[0, 1]}
                    tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
                  />
                  <Tooltip
                    formatter={(value) =>
                      value != null
                        ? [`${(Number(value) * 100).toFixed(2)}%`, "Accuracy"]
                        : ["-", "Accuracy"]
                    }
                  />
                  <Line
                    type="monotone"
                    dataKey="accuracy"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </TabsContent>

        {/* Participants tab */}
        <TabsContent value="participants">
          {loadingParticipants ? (
            <div className="flex flex-col gap-2 mt-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !participants || participants.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-4 text-center py-8">
              No participants yet.
            </p>
          ) : (
            <Table className="mt-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Account</TableHead>
                  <TableHead>Rounds</TableHead>
                  <TableHead>FLT earned</TableHead>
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
                    <TableCell>{p.roundsParticipated}</TableCell>
                    <TableCell>{p.fltEarned} FLT</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>

        {/* Audit tab */}
        <TabsContent value="audit">
          {loadingAudit ? (
            <div className="flex flex-col gap-2 mt-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !auditEvents || auditEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-4 text-center py-8">
              No audit events recorded.
            </p>
          ) : (
            <Table className="mt-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>On-chain record</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditEvents.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-medium capitalize">
                      {ev.type.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {ev.description}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {timeAgo(ev.timestamp)}
                    </TableCell>
                    <TableCell>
                      <a
                        href={`https://sepolia.basescan.org/tx/${ev.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-primary hover:underline"
                      >
                        View on explorer
                        <ExternalLink className="size-3" />
                      </a>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
