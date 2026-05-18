"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { BrainCircuit } from "lucide-react"

interface StatusCardProps {
  activeModels: number
  nextRoundMinutes: number | null
  loading?: boolean
}

function formatCountdown(totalSeconds: number): string {
  if (totalSeconds <= 0) return "closing now"
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  if (m === 0) return `${s}s`
  return `${m}m ${s}s`
}

export function StatusCard({ activeModels, nextRoundMinutes, loading }: StatusCardProps) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    nextRoundMinutes !== null ? nextRoundMinutes * 60 : null
  )

  useEffect(() => {
    if (nextRoundMinutes === null) return
    setSecondsLeft(nextRoundMinutes * 60)
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev === null || prev <= 0) return 0
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(id)
  }, [nextRoundMinutes])

  if (loading) {
    return (
      <Card className="bg-primary text-primary-foreground">
        <CardContent className="flex flex-col gap-2 py-6">
          <Skeleton className="h-6 w-2/3 bg-primary-foreground/20" />
          <Skeleton className="h-4 w-1/3 bg-primary-foreground/20" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="bg-primary text-primary-foreground">
      <CardContent className="flex items-center gap-4 py-6">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary-foreground/20 shrink-0">
          <BrainCircuit className="size-6" />
        </div>
        <div>
          {activeModels === 0 ? (
            <>
              <p className="text-lg font-semibold">You&apos;re not enrolled in any models yet.</p>
              <p className="text-sm opacity-80">Browse available models and join a training round.</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold">
                You&apos;re participating in {activeModels} active{" "}
                {activeModels === 1 ? "model" : "models"}.
              </p>
              {secondsLeft !== null ? (
                <p className="text-sm opacity-80">
                  Next round closes in {formatCountdown(secondsLeft)}.
                </p>
              ) : (
                <p className="text-sm opacity-80">No upcoming rounds scheduled.</p>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
