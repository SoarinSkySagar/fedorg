"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { reportError } from "@/lib/telemetry"

export default function ModelsError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportError(error, "dashboard/models")
  }, [error])

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Could not load model</h2>
      <p className="text-muted-foreground max-w-sm text-sm">
        The indexer may be unavailable. Try again or return to the dashboard.
      </p>
      <div className="flex gap-2">
        <Button onClick={reset} size="sm">Retry</Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      </div>
    </div>
  )
}
