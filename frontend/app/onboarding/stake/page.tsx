"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAccount, useWriteContract, useConfig } from "wagmi"
import { waitForTransactionReceipt } from "wagmi/actions"
import { parseEther } from "viem"
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { CONTRACTS } from "@/lib/contracts"
import { formatUsdFromEth } from "@/lib/currency"

type Step = {
  label: string
  status: "pending" | "loading" | "done" | "error"
}

const INITIAL_STEPS: Step[] = [
  { label: "Confirming your ETH deposit…", status: "pending" },
  { label: "Finalising your deposit…", status: "pending" },
]

const STAKE_AMOUNT_ETH = "0.01"
const stakeAmount = parseEther(STAKE_AMOUNT_ETH)
const stakeUsd = formatUsdFromEth(STAKE_AMOUNT_ETH)

export default function StakePage() {
  const router = useRouter()
  const { address, isConnected } = useAccount()

  // Redirect to connect step if wallet not signed in
  useEffect(() => {
    if (!isConnected) {
      router.replace("/onboarding/connect?next=/onboarding/stake")
    }
  }, [isConnected, router])
  const { writeContractAsync } = useWriteContract()
  const config = useConfig()

  const [steps, setSteps] = useState<Step[]>(INITIAL_STEPS)
  const [started, setStarted] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function setStepStatus(index: number, status: Step["status"]) {
    setSteps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, status } : s))
    )
  }

  async function handleDeposit() {
    if (!address) {
      router.replace("/onboarding/connect?next=/onboarding/stake")
      return
    }

    setStarted(true)
    setError(null)
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "pending" })))

    try {
      setStepStatus(0, "loading")
      const stakeHash = await writeContractAsync({
        address: CONTRACTS.stakingPool.address,
        abi: CONTRACTS.stakingPool.abi,
        functionName: "stake",
        value: stakeAmount,
      })
      await waitForTransactionReceipt(config, { hash: stakeHash })
      setStepStatus(0, "done")
      setStepStatus(1, "done")

      setDone(true)
      setTimeout(() => router.push("/dashboard"), 2000)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      const isUserRejected =
        msg.toLowerCase().includes("user rejected") ||
        msg.toLowerCase().includes("denied")

      setError(
        isUserRejected
          ? "You declined the request in your account. Try again when you're ready."
          : "The deposit could not be completed. Please check your connection and try again."
      )

      // Mark the currently loading step as errored
      setSteps((prev) =>
        prev.map((s) => (s.status === "loading" ? { ...s, status: "error" } : s))
      )
    }
  }

  function handleRetry() {
    setStarted(false)
    setError(null)
    setSteps(INITIAL_STEPS)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Make your stake deposit</CardTitle>
        <CardDescription>
          To join training rounds and earn rewards, you need to make a stake
          deposit of {STAKE_AMOUNT_ETH} ETH ({stakeUsd}). This deposit is held in a smart contract and
          returned to you when you leave the network — unless your submissions
          are found to be dishonest, in which case a small portion is forfeited.
          Think of it as a security bond that proves you&apos;re a serious
          participant.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {/* Step list */}
        {started && (
          <ol className="flex flex-col gap-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-center gap-3 text-sm">
                {step.status === "done" && (
                  <CheckCircle2 className="size-5 text-green-500 shrink-0" />
                )}
                {step.status === "loading" && (
                  <Loader2 className="size-5 animate-spin text-primary shrink-0" />
                )}
                {step.status === "error" && (
                  <AlertCircle className="size-5 text-destructive shrink-0" />
                )}
                {step.status === "pending" && (
                  <span className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                )}
                <span
                  className={
                    step.status === "done"
                      ? "text-muted-foreground line-through"
                      : step.status === "loading"
                      ? "font-medium"
                      : "text-muted-foreground"
                  }
                >
                  {step.label}
                </span>
              </li>
            ))}
          </ol>
        )}

        {/* Success */}
        {done && (
          <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 p-4 text-sm text-green-800 dark:text-green-200">
            <CheckCircle2 className="size-5 shrink-0" />
            <span>
              You&apos;re all set. You now have a {STAKE_AMOUNT_ETH} ETH deposit. Redirecting
              to your dashboard…
            </span>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <div className="flex items-start gap-2">
              <AlertCircle className="size-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              Try again
            </Button>
          </div>
        )}

        {/* CTA */}
        {!started && !done && (
          <Button onClick={handleDeposit} size="lg" className="w-full">
            Deposit and continue
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
