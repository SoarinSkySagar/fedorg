"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { reportError } from "@/lib/telemetry"

export default function RoundsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportError(error, "dashboard/rounds")
  }, [error])

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Could not load round</h2>
      <p className="text-muted-foreground max-w-sm text-sm">
        Live data is unavailable. The WebSocket connection may have dropped.
      </p>
      <div className="flex gap-2">
        <Button onClick={reset} size="sm">Reconnect</Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
