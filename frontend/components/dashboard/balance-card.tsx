"use client"

import { useAccount, useBalance, useReadContract } from "wagmi"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { CONTRACTS } from "@/lib/contracts"
import { formatEth, formatUsdFromEth } from "@/lib/currency"

export function BalanceCard() {
  const { address } = useAccount()

  const { data: nativeBalance, isLoading: loadingBalance } = useBalance({ address })

  const { data: rawStake, isLoading: loadingStake } = useReadContract({
    address: CONTRACTS.stakingPool.address,
    abi: CONTRACTS.stakingPool.abi,
    functionName: "stakes",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const loading = loadingBalance || loadingStake

  const balance = nativeBalance ? formatEth(nativeBalance.value, 4) : null
  const stake = rawStake !== undefined ? formatEth(rawStake as bigint, 4) : null
  const balanceUsd = formatUsdFromEth(balance)
  const stakeUsd = formatUsdFromEth(stake)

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
        <CardTitle>Account funds</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div>
          <p className="text-3xl font-bold tabular-nums">
            {balance ?? "—"}{" "}
            <span className="text-lg font-medium text-muted-foreground">ETH</span>
          </p>
          <p className="text-sm text-muted-foreground">{balanceUsd ?? "USD estimate unavailable"}</p>
        </div>
        <div>
          <p className="text-2xl font-semibold tabular-nums">
            {stake ?? "—"}{" "}
            <span className="text-base font-medium text-muted-foreground">ETH</span>
          </p>
          <p className="text-sm text-muted-foreground">Stake deposit · {stakeUsd ?? "USD estimate unavailable"}</p>
        </div>
        <div>
          <p className="text-xl font-semibold tabular-nums">
            {balance ?? "—"}{" "}
            <span className="text-sm font-medium text-muted-foreground">ETH</span>
          </p>
          <p className="text-sm text-muted-foreground">Available in account</p>
        </div>
      </CardContent>
    </Card>
  )
}
