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

  const { data: rounds, isLoading: loadingRounds } = useQuery({
    queryKey: ["model-rounds", id],
    queryFn: () => getModelRounds(id),
  })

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
          <Button variant="outline" asChild>
            <a
              href={`${IPFS_GATEWAY}/placeholder`}
              target="_blank"
              rel="noopener noreferrer"
              download
            >
              <Download className="mr-2 size-4" />
              Download latest model
            </a>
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
            <DialogTitle>Start a new round</DialogTitle>
            <DialogDescription>
              Configure this training round. All settings are recorded on-chain.
            </DialogDescription>
          </DialogHeader>

          <form
            id="start-round-form"
            onSubmit={handleSubmit(onStartRound)}
            className="flex flex-col gap-4"
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="targetAccuracy">Target accuracy (0–1)</Label>
              <Input
                id="targetAccuracy"
                type="number"
                step="0.01"
                min={0}
                max={1}
                placeholder="0.85"
                {...register("targetAccuracy", { valueAsNumber: true })}
                aria-invalid={!!errors.targetAccuracy}
              />
              {errors.targetAccuracy && (
                <p className="text-sm text-destructive">
                  {errors.targetAccuracy.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="numParticipants">
                Number of participants (2–100)
              </Label>
              <Input
                id="numParticipants"
                type="number"
                min={2}
                max={100}
                placeholder="10"
                {...register("numParticipants", { valueAsNumber: true })}
                aria-invalid={!!errors.numParticipants}
              />
              {errors.numParticipants && (
                <p className="text-sm text-destructive">
                  {errors.numParticipants.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="localEpochs">Local training epochs</Label>
              <Input
                id="localEpochs"
                type="number"
                min={1}
                placeholder="5"
                {...register("localEpochs", { valueAsNumber: true })}
                aria-invalid={!!errors.localEpochs}
              />
              {errors.localEpochs && (
                <p className="text-sm text-destructive">
                  {errors.localEpochs.message}
                </p>
              )}
            </div>

            {txError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{txError}</span>
              </div>
            )}
          </form>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="start-round-form"
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Round starting…
                </>
              ) : (
                "Start round"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
