import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  CircleDot,
  Gift,
  Zap,
  ShieldAlert,
} from "lucide-react"
import type { ActivityEvent } from "@/lib/graphql"

interface ActivityTimelineProps {
  events: ActivityEvent[]
  loading?: boolean
}

function timeAgo(timestamp: number): string {
  const diff = Math.floor(Date.now() / 1000 - timestamp)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

const ICONS: Record<ActivityEvent["type"], React.ElementType> = {
  round_joined: CircleDot,
  reward_received: Gift,
  training_started: Zap,
  slashed: ShieldAlert,
}

const ICON_COLORS: Record<ActivityEvent["type"], string> = {
  round_joined: "text-blue-500",
  reward_received: "text-green-500",
  training_started: "text-yellow-500",
  slashed: "text-destructive",
}

export function ActivityTimeline({ events, loading }: ActivityTimelineProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-start gap-3">
              <Skeleton className="size-8 rounded-full shrink-0" />
              <div className="flex-1 flex flex-col gap-1.5">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent activity</CardTitle>
      </CardHeader>
      <CardContent>
        {events.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No activity yet. Join a training round to get started.
          </p>
        ) : (
          <ol className="flex flex-col gap-4">
            {events.map((event) => {
              const Icon = ICONS[event.type] ?? CircleDot
              const color = ICON_COLORS[event.type] ?? "text-muted-foreground"
              return (
                <li key={event.id} className="flex items-start gap-3">
                  <span
                    className={`flex size-8 items-center justify-center rounded-full bg-accent shrink-0 ${color}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{event.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {timeAgo(event.timestamp)}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
