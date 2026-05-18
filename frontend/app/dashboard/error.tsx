"use client"

import { useEffect } from "react"
import { Button } from "@/components/ui/button"
import { reportError } from "@/lib/telemetry"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportError(error, "dashboard")
  }, [error])

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Dashboard error</h2>
      <p className="text-muted-foreground max-w-sm text-sm">
        Something went wrong loading this section. Your data is safe.
      </p>
      <Button onClick={reset} size="sm">
        Try again
      </Button>
    </div>
  )
}
