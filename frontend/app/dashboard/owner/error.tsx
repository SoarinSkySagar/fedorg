"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { reportError } from "@/lib/telemetry"

export default function OwnerError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    reportError(error, "dashboard/owner")
  }, [error])

  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <h2 className="text-xl font-semibold">Could not load model management</h2>
      <p className="text-muted-foreground max-w-sm text-sm">
        An unexpected error occurred. Your on-chain data is safe.
      </p>
      <div className="flex gap-2">
        <Button onClick={reset} size="sm">Retry</Button>
        <Button variant="outline" size="sm" asChild>
          <Link href="/dashboard/owner/models">My models</Link>
        </Button>
      </div>
    </div>
  )
}
