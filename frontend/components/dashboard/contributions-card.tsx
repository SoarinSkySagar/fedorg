import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"

interface ContributionsCardProps {
  rounds: number
  ethEarned: string
  rank: number
  loading?: boolean
}

export function ContributionsCard({
  rounds,
  ethEarned,
  rank,
  loading,
}: ContributionsCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-4 w-24" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your contributions</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div>
          <p className="text-3xl font-bold tabular-nums">{rounds}</p>
          <p className="text-sm text-muted-foreground">Rounds completed</p>
        </div>
        <div>
          <p className="text-3xl font-bold tabular-nums">{ethEarned} ETH</p>
          <p className="text-sm text-muted-foreground">Rewards earned</p>
        </div>
        {rank > 0 && (
          <div>
            <p className="text-3xl font-bold tabular-nums">#{rank}</p>
            <p className="text-sm text-muted-foreground">Your rank</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
