"use client"

import { use, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useWriteContract, usePublicClient } from "wagmi"
import { useQuery } from "@tanstack/react-query"
import { getModelRounds } from "@/lib/graphql"
import { CONTRACTS } from "@/lib/contracts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Loader2, AlertCircle, Download, Play } from "lucide-react"
import { toast } from "sonner"

const IPFS_GATEWAY =
  process.env.NEXT_PUBLIC_IPFS_GATEWAY ?? "https://ipfs.io/ipfs"

const roundSchema = z.object({
  targetAccuracy: z
    .number({ error: "Enter a number between 0 and 1." })
    .min(0, "Must be at least 0.")
    .max(1, "Must be at most 1."),
  numParticipants: z
    .number({ error: "Enter a whole number." })
    .int()
    .min(2, "At least 2 participants required.")
    .max(100, "Maximum 100 participants."),
  localEpochs: z
    .number({ error: "Enter a whole number." })
    .int()
    .min(1, "Must be at least 1 epoch."),
})

type RoundFormValues = z.infer<typeof roundSchema>

function shortenId(id: string) {
  return `${id.slice(0, 6)}…${id.slice(-4)}`
}

export default function OwnerModelManagePage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const { writeContractAsync } = useWriteContract()
  const publicClient = usePublicClient()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [txError, setTxError] = useState<string | null>(null)
  const [roundStarted, setRoundStarted] = useState(false)
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null)

  const { data: rounds, isLoading: loadingRounds } = useQuery({
    queryKey: ["model-rounds", id],
    queryFn: () => getModelRounds(id),
  })

  async function handleDownload(cid: string) {
    const url = `${IPFS_GATEWAY}/${cid}`
    setDownloadProgress(0)
    try {
      const response = await fetch(url)
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)

      const contentLength = response.headers.get("content-length")
      const total = contentLength ? parseInt(contentLength, 10) : 0
      const reader = response.body.getReader()
      const chunks: Uint8Array<ArrayBuffer>[] = []
      let loaded = 0

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        chunks.push(value)
        loaded += value.length
        if (total > 0) setDownloadProgress(Math.round((loaded / total) * 100))
      }

      const blob = new Blob(chunks as BlobPart[])
      const a = document.createElement("a")
      a.href = URL.createObjectURL(blob)
      a.download = `model-${id}-latest.bin`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(a.href)
      toast.success("Model downloaded successfully")
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      toast.error("Download failed", { description: msg })
    } finally {
      setDownloadProgress(null)
    }
  }

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<RoundFormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(roundSchema as any),
  })

  async function onStartRound(data: RoundFormValues) {
    setSubmitting(true)
    setTxError(null)

    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.modelRegistry.address,
        abi: CONTRACTS.modelRegistry.abi,
        functionName: "commitRound",
        args: [
          BigInt(id),
          BigInt(Math.round(data.targetAccuracy * 1e18)),
          BigInt(data.numParticipants),
          BigInt(data.localEpochs),
        ],
      })

      await publicClient?.waitForTransactionReceipt({ hash })
      setRoundStarted(true)
      setDialogOpen(false)
      reset()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      const isUserRejected =
        msg.toLowerCase().includes("user rejected") ||
        msg.toLowerCase().includes("denied")
      setTxError(
        isUserRejected
          ? "You declined the request. Try again when you're ready."
          : "The round could not be started. Please check your connection and try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Model management</h1>
          <p className="text-sm text-muted-foreground font-mono">
            {shortenId(id)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            disabled={downloadProgress !== null}
            onClick={() => handleDownload("placeholder")}
          >
            {downloadProgress !== null ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                {downloadProgress}%
              </>
            ) : (
              <>
                <Download className="mr-2 size-4" />
                Download latest model
              </>
            )}
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Play className="mr-2 size-4" />
            Start new round
          </Button>
        </div>
      </div>

      {/* Success banner */}
      {roundStarted && (
        <div className="rounded-lg border border-green-500 bg-green-50 dark:bg-green-950/30 p-4 text-sm text-green-700 dark:text-green-300">
          Round started successfully! Participants will begin receiving the model shortly.
        </div>
      )}

      {/* Rounds list */}
      <Card>
        <CardHeader>
          <CardTitle>Recent rounds</CardTitle>
          <CardDescription>
            All training rounds for this model.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingRounds ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !rounds || rounds.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              No rounds yet. Start your first round above.
            </p>
          ) : (
            <ul className="flex flex-col divide-y">
              {rounds.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between py-3"
                >
                  <span className="font-medium text-sm">
                    Round #{r.roundNumber}
                  </span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">
                      {r.participants} participant
                      {r.participants !== 1 ? "s" : ""}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {/* Start round dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start training rounds</DialogTitle>
            <DialogDescription>
              Rounds are coordinated by the Flower aggregation server. Run this command in a terminal to start 50 rounds for this model.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Make sure hospital client daemons are running first (<code className="text-xs bg-muted px-1 py-0.5 rounded">bash scripts/run-demo.sh</code>), then run:
            </p>
            <pre className="rounded-md bg-muted px-4 py-3 text-xs font-mono overflow-x-auto whitespace-pre-wrap break-all">
{`. server/.venv/bin/activate && python -m onchain_fl_server.flower \\
  --model-id ${id} \\
  --num-rounds 50 \\
  --min-clients 4`}
            </pre>
            <p className="text-sm text-muted-foreground">
              The aggregator will commit each round on-chain automatically after aggregation. Rounds appear in the table above as they complete.
            </p>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
