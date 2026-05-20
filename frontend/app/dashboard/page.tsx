"use client"

import { useEffect, useRef } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import { getClientStats, getActiveModels, getRecentActivity } from "@/lib/graphql"
import { StatusCard } from "@/components/dashboard/status-card"
import { ContributionsCard } from "@/components/dashboard/contributions-card"
import { ModelsCard } from "@/components/dashboard/models-card"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { ActivityTimeline } from "@/components/dashboard/activity-timeline"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ShieldCheck, PlusCircle } from "lucide-react"
import { toast } from "sonner"

export default function DashboardPage() {
  const { address } = useAccount()

  const { data: stats, isLoading: loadingStats } = useQuery({
    queryKey: ["client-stats", address],
    queryFn: () => getClientStats(address!),
    enabled: !!address,
  })

  const { data: models, isLoading: loadingModels } = useQuery({
    queryKey: ["active-models", address],
    queryFn: () => getActiveModels(address!),
    enabled: !!address,
  })

  const { data: activity, isLoading: loadingActivity } = useQuery({
    queryKey: ["recent-activity", address],
    queryFn: () => getRecentActivity(address!, 20),
    enabled: !!address,
    refetchInterval: 15000,
  })

  // Toast notifications for new events (runs whenever activity list changes)
  const seenEventIds = useRef<Set<string>>(new Set())
  useEffect(() => {
    if (!activity) return
    for (const event of activity) {
      if (seenEventIds.current.has(event.id)) continue
      seenEventIds.current.add(event.id)
      // Don't toast on initial load — only on subsequent changes
      if (seenEventIds.current.size <= activity.length) continue
      if (event.type === "reward_received") {
        toast.success("Reward received", { description: event.description })
      } else if (event.type === "slashed") {
        toast.error("Slashing event", { description: event.description })
      }
    }
  }, [activity])

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto">
      {/* Quick actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick actions</CardTitle>
          <CardDescription>Everything you need to participate in the network.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/onboarding/stake">
              <ShieldCheck className="mr-2 size-4" />
              Stake to participate
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/owner/models/new">
              <PlusCircle className="mr-2 size-4" />
              Register a model
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/dashboard/owner/models">
              View my models
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Status banner */}
      <StatusCard
        activeModels={models?.length ?? 0}
        nextRoundMinutes={null}
        loading={loadingModels}
      />

      {/* Mid row */}
      <div className="grid gap-6 md:grid-cols-3">
        <ContributionsCard
          rounds={stats?.totalRounds ?? 0}
          ethEarned={stats?.ethEarned ?? "0"}
          rank={stats?.rank ?? 0}
          loading={loadingStats}
        />
        <ModelsCard models={models ?? []} loading={loadingModels} />
        <BalanceCard />
      </div>

      {/* Activity timeline */}
      <ActivityTimeline events={activity ?? []} loading={loadingActivity} />
    </div>
  )
}
