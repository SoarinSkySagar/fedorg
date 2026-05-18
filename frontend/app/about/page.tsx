import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex h-14 items-center border-b px-4 md:px-8">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Onchain FL
        </Link>
      </header>

      <main className="mx-auto max-w-3xl flex flex-col gap-10 px-4 py-16">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">About this project</h1>
          <p className="text-muted-foreground">
            Onchain FL is a B.Tech thesis project exploring the intersection of
            federated learning, blockchain, and healthcare AI.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>The team</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              <strong>Group 28</strong>, Department of Electronics and Communication
              Engineering
            </p>
            <p>Heritage Institute of Technology, Kolkata</p>
            <p className="text-muted-foreground">
              Supervisor: <strong>Prof. Md. Shahanawaz</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Project description</CardTitle>
          </CardHeader>
          <CardContent className="text-sm leading-relaxed text-muted-foreground space-y-3">
            <p>
              Onchain FL enables multiple healthcare institutions to collaborate
              on training machine learning models without ever sharing raw patient
              data. Each institution trains a copy of the global model on its own
              local dataset and submits only encrypted weight updates to an
              on-chain aggregator.
            </p>
            <p>
              The system uses a proof-of-training protocol to verify that each
              participant actually performed the training it claims, and a
              stake-deposit mechanism to make dishonest behaviour economically
              irrational. Rewards (in the form of FLT tokens) are distributed
              automatically to honest participants after each round.
            </p>
            <p>
              IPFS is used for storing model weights and gradient updates, with
              content hashes anchored to Base Sepolia for immutable auditability.
            </p>
          </CardContent>
        </Card>

        <div className="flex gap-4 text-sm">
          <Link
            href="/security"
            className="text-primary hover:underline font-medium"
          >
            Read our security overview →
          </Link>
        </div>
      </main>
    </div>
  )
}
