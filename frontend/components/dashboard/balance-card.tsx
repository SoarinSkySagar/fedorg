"use client"

import { useAccount, useReadContract } from "wagmi"
import { formatEther } from "viem"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTRACTS } from "@/lib/contracts"

export function BalanceCard() {
  const { address } = useAccount()

  const { data: rawBalance, isLoading: loadingBalance } = useReadContract({
    address: CONTRACTS.flt.address,
    abi: CONTRACTS.flt.abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const { data: rawStake, isLoading: loadingStake } = useReadContract({
    address: CONTRACTS.stakingPool.address,
    abi: CONTRACTS.stakingPool.abi,
    functionName: "stakes",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const loading = loadingBalance || loadingStake

  const balance = rawBalance !== undefined ? formatEther(rawBalance as bigint) : null
  const stake = rawStake !== undefined ? formatEther(rawStake as bigint) : null
  const available =
    balance !== null && stake !== null
      ? (parseFloat(balance) - parseFloat(stake)).toFixed(4)
      : null

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-20" />
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-24" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Balance</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <p className="text-3xl font-bold tabular-nums">
            {balance !== null ? parseFloat(balance).toFixed(2) : "—"}{" "}
            <span className="text-lg font-medium text-muted-foreground">FLT</span>
          </p>
          <p className="text-sm text-muted-foreground">Total balance</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums">
            {stake !== null ? parseFloat(stake).toFixed(2) : "—"}{" "}
            <span className="text-base font-medium text-muted-foreground">FLT</span>
          </p>
          <p className="text-sm text-muted-foreground">Stake deposit</p>
        </div>
        <div>
          <p className="text-xl font-semibold tabular-nums">
            {available !== null ? available : "—"}{" "}
            <span className="text-sm font-medium text-muted-foreground">FLT</span>
          </p>
          <p className="text-sm text-muted-foreground">Available to withdraw</p>
        </div>
      </CardContent>
    </Card>
  )
}
