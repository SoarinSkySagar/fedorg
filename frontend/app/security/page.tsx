import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ShieldCheck, Eye, Users } from "lucide-react"

export default function SecurityPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex h-14 items-center border-b px-4 md:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Onchain FL
        </Link>
      </header>

      <main className="mx-auto max-w-3xl flex flex-col gap-10 px-4 py-16">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Security overview</h1>
          <p className="text-muted-foreground">
            How Onchain FL protects patient privacy, ensures honest training, and
            guards against coordinated attacks.
          </p>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-5 text-primary" />
              <CardTitle>How we protect patient data</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground space-y-3">
            <p>
              Raw patient data never leaves the institution&apos;s servers. Only
              model weight updates — computed locally using the institution&apos;s own
              data — are transmitted to the aggregator. These updates are
              mathematically structured so that nothing about individual records
              can be reconstructed from them.
            </p>
            <p>
              All weight updates are encrypted end-to-end using threshold
              cryptography before they leave the local machine. The aggregator
              operates on ciphertexts and cannot inspect individual contributions.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Eye className="size-5 text-primary" />
              <CardTitle>How we ensure honest training</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground space-y-3">
            <p>
              Each participant must submit a cryptographic proof-of-training (PoT)
              alongside their weight update. The PoT demonstrates — without
              revealing the training data — that the update was produced by running
              the prescribed number of local epochs on a dataset of the claimed
              size.
            </p>
            <p>
              The VerificationOracle smart contract checks every submitted proof
              on-chain before accepting the update. Participants who submit invalid
              proofs or fabricated gradients are flagged and lose a portion of
              their stake deposit.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Users className="size-5 text-primary" />
              <CardTitle>How we protect against collusion</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground space-y-3">
            <p>
              The stake-deposit mechanism makes collusion economically expensive.
              Each participant stakes 100 FLT (roughly equivalent to the expected
              reward from several rounds). If a group of participants attempts to
              poison the global model, Byzantine-robust aggregation identifies
              their updates as statistical outliers and their stakes are slashed.
            </p>
            <p>
              All on-chain decisions — including slash events and reward
              distributions — are recorded immutably on Base Sepolia and can be
              independently audited by any third party at any time.
            </p>
          </CardContent>
        </Card>

        <div className="flex gap-4 text-sm">
          <Link href="/about" className="text-primary hover:underline font-medium">
            ← Back to About
          </Link>
        </div>
      </main>
    </div>
  )
}
