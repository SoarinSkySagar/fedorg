import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import type { ActiveModel } from "@/lib/graphql"

interface ModelsCardProps {
  models: ActiveModel[]
  loading?: boolean
}

export function ModelsCard({ models, loading }: ModelsCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-28" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active models</CardTitle>
      </CardHeader>
      <CardContent>
        {models.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <p className="text-sm text-muted-foreground">
              You haven&apos;t joined any models yet.
            </p>
            <Link
              href="/dashboard/models"
              className="text-sm font-medium text-primary hover:underline"
            >
              Browse available models →
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col divide-y">
            {models.map((model) => (
              <li key={model.id}>
                <Link
                  href={`/dashboard/models/${model.id}`}
                  className="flex items-center justify-between py-3 hover:bg-accent/50 -mx-2 px-2 rounded-md transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{model.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {model.roundsRemaining} round
                      {model.roundsRemaining !== 1 ? "s" : ""} remaining
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {model.accuracy !== null ? (
                      <Badge variant="secondary">
                        {(model.accuracy * 100).toFixed(1)}%
                      </Badge>
                    ) : (
                      <Badge variant="outline">N/A</Badge>
                    )}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
