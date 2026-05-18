"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useAccount, useWriteContract, useConfig } from "wagmi"
import { waitForTransactionReceipt } from "wagmi/actions"
import { parseEther } from "viem"
import { CheckCircle2, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { CONTRACTS } from "@/lib/contracts"

type Step = {
  label: string
  status: "pending" | "loading" | "done" | "error"
}

const INITIAL_STEPS: Step[] = [
  { label: "Preparing your deposit…", status: "pending" },
  { label: "Authorising the staking contract…", status: "pending" },
  { label: "Finalising your deposit…", status: "pending" },
]

export default function StakePage() {
  const router = useRouter()
  const { address } = useAccount()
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
      setError("No account found. Please sign in and try again.")
      return
    }

    setStarted(true)
    setError(null)
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "pending" })))

    try {
      // Step 1: mint FLT
      setStepStatus(0, "loading")
      const mintHash = await writeContractAsync({
        address: CONTRACTS.flt.address,
        abi: CONTRACTS.flt.abi,
        functionName: "mint",
        args: [address, parseEther("100")],
      })
      await waitForTransactionReceipt(config, { hash: mintHash })
      setStepStatus(0, "done")

      // Step 2: approve staking pool
      setStepStatus(1, "loading")
      const approveHash = await writeContractAsync({
        address: CONTRACTS.flt.address,
        abi: CONTRACTS.flt.abi,
        functionName: "approve",
        args: [CONTRACTS.stakingPool.address, parseEther("100")],
      })
      await waitForTransactionReceipt(config, { hash: approveHash })
      setStepStatus(1, "done")

      // Step 3: stake
      setStepStatus(2, "loading")
      const stakeHash = await writeContractAsync({
        address: CONTRACTS.stakingPool.address,
        abi: CONTRACTS.stakingPool.abi,
        functionName: "stake",
        args: [parseEther("100")],
      })
      await waitForTransactionReceipt(config, { hash: stakeHash })
      setStepStatus(2, "done")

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
          deposit of 100 FLT. This deposit is held in a smart contract and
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
              You&apos;re all set. You now have a 100 FLT deposit. Redirecting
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
