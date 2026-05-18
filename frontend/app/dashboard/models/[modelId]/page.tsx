"use client"

import { use } from "react"
import { useQuery } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import {
  getModel,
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts"
import { ExternalLink } from "lucide-react"

const BASESCAN = process.env.NEXT_PUBLIC_BASESCAN_URL ?? "https://sepolia.basescan.org"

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

  const { data: model, isLoading: loadingModel } = useQuery({
    queryKey: ["model", modelId],
    queryFn: () => getModel(modelId),
  })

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

  // Gas chart data (real data from indexer)
  const gasData =
    rounds
      ?.filter((r) => r.gasUsed != null)
      .map((r) => ({
        round: r.roundNumber,
        gasUsed: Number(r.gasUsed),
      }))
      .reverse() ?? []

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {loadingModel ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-semibold">
              Model #{modelId}
            </h1>
            <p className="text-sm text-muted-foreground">
              Metric:{" "}
              <span className="font-medium capitalize">
                {model?.metricKind ?? "unknown"}
              </span>
              {model?.owner && (
                <>
                  {" "}· Owner:{" "}
                  <code className="font-mono text-xs">
                    {shortenAddr(model.owner)}
                  </code>
                </>
              )}
            </p>
          </div>
        )}
        <div className="flex items-center gap-2">
          {model?.active !== undefined && (
            <Badge variant={model.active ? "secondary" : "outline"}>
              {model.active ? "Active" : "Inactive"}
            </Badge>
          )}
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
                  <TableHead>Gas used</TableHead>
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
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {round.gasUsed != null
                        ? Number(round.gasUsed).toLocaleString()
                        : "—"}
                    </TableCell>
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
          <div className="mt-4 flex flex-col gap-8">
            {/* Accuracy curve placeholder */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Accuracy over rounds</h3>
              {rounds && rounds.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart
                    data={rounds
                      .slice()
                      .reverse()
                      .map((r, i) => ({ round: r.roundNumber, accuracy: null as number | null, index: i }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="round"
                      tick={{ fontSize: 11 }}
                      label={{ value: "Round", position: "insideBottom", offset: -5, fontSize: 11 }}
                    />
                    <YAxis
                      domain={[0, 1]}
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
                    />
                    <Tooltip
                      formatter={(value: unknown) => {
                        const n = typeof value === "number" ? value : null
                        return [n != null ? n.toFixed(4) : "n/a", "Accuracy"] as [string, string]
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="accuracy"
                      stroke="hsl(var(--primary))"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Accuracy data will appear once the indexer records round outcomes.
                </p>
              )}
            </div>

            {/* Gas per round */}
            <div>
              <h3 className="text-sm font-semibold mb-3">Gas used per round</h3>
              {gasData.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={gasData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis
                      dataKey="round"
                      tick={{ fontSize: 11 }}
                      label={{ value: "Round", position: "insideBottom", offset: -5, fontSize: 11 }}
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v: number) => v.toLocaleString()}
                    />
                    <Tooltip
                      formatter={(value: unknown) => [
                        typeof value === "number"
                          ? Math.round(value).toLocaleString()
                          : "—",
                        "Gas used",
                      ] as [string, string]}
                    />
                    <Bar
                      dataKey="gasUsed"
                      fill="hsl(var(--primary))"
                      radius={[3, 3, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No gas data available yet.
                </p>
              )}
            </div>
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

        {/* Audit trail tab — regulatory critical */}
        <TabsContent value="audit">
          {loadingAudit ? (
            <div className="flex flex-col gap-2 mt-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !auditEvents || auditEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground mt-4 text-center py-8">
              No audit events recorded yet.
            </p>
          ) : (
            <Table className="mt-2">
              <TableHeader>
                <TableRow>
                  <TableHead>Event</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>On-chain permalink</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditEvents.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="font-medium capitalize whitespace-nowrap">
                      {ev.type.replace(/_/g, " ")}
                    </TableCell>
                    <TableCell className="text-muted-foreground max-w-xs truncate">
                      {ev.description}
                    </TableCell>
                    <TableCell className="text-muted-foreground whitespace-nowrap">
                      {timeAgo(ev.timestamp)}
                    </TableCell>
                    <TableCell>
                      <a
                        href={`${BASESCAN}/tx/${ev.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-sm text-primary hover:underline whitespace-nowrap"
                      >
                        {ev.txHash.slice(0, 10)}…
                        <ExternalLink className="size-3 shrink-0" aria-hidden />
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
