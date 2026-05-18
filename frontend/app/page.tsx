import Link from "next/link"
import { Suspense } from "react"
import { HeroAnimation } from "@/components/landing/hero-animation"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { SignInGate } from "@/components/wallet/sign-in-gate"
import { Skeleton } from "@/components/ui/skeleton"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { ShieldCheck, Cpu, Zap } from "lucide-react"

const FEATURES = [
  {
    icon: ShieldCheck,
    title: "Data stays yours",
    description:
      "Your patient records never leave your servers. Only encrypted model updates are shared — mathematically proven to reveal nothing about individual records.",
  },
  {
    icon: Cpu,
    title: "Provably honest",
    description:
      "Every training step is verified on-chain using proof-of-training. Dishonest participants are automatically detected and their stake deposit is reduced.",
  },
  {
    icon: Zap,
    title: "Zero config",
    description:
      "Connect your data source, join a model, and your local trainer runs automatically. No infrastructure to manage, no ML expertise required.",
  },
]

const HOW_IT_WORKS = [
  "Hospitals contribute local training to a shared model",
  "Each site trains on its own data — nothing leaves the building",
  "Encrypted weight updates are aggregated on-chain",
  "A better global model is distributed back to everyone",
]

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Nav */}
      <header className="flex h-14 items-center justify-between border-b px-4 md:px-8">
        <span className="text-lg font-bold tracking-tight">Onchain FL</span>
        <nav className="flex items-center gap-4">
          <Link
            href="/about"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            About
          </Link>
          <Link
            href="/security"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Security
          </Link>
          <Link
            href="/docs"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Docs
          </Link>
          <ThemeToggle />
          <Suspense fallback={<Skeleton className="h-9 w-24 rounded-md" />}>
            <SignInGate />
          </Suspense>
        </nav>
      </header>

      {/* Hero */}
      <section className="flex flex-col items-center justify-center gap-8 px-4 py-24 text-center md:py-32">
        <div className="max-w-3xl space-y-4">
          <h1 className="text-4xl font-bold tracking-tight md:text-6xl">
            Collaborative AI for Healthcare,{" "}
            <span className="text-primary">Without Sharing Patient Data</span>
          </h1>
          <p className="text-lg text-muted-foreground md:text-xl">
            Train better diagnostic models across hospitals using federated
            learning — verified on-chain, rewarded automatically, and fully
            auditable.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 justify-center">
          <Button size="lg" asChild>
            <Link href="/onboarding/role">Get started</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link href="/about">Learn more</Link>
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 pb-20 md:px-8">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-center text-2xl font-semibold mb-10">
            Built for real-world healthcare constraints
          </h2>
          <div className="grid gap-6 md:grid-cols-3">
            {FEATURES.map((f) => {
              const Icon = f.icon
              return (
                <Card key={f.title}>
                  <CardContent className="flex flex-col gap-3 pt-6">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="font-semibold">{f.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {f.description}
                    </p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-muted/40 px-4 py-20 md:px-8">
        <div className="mx-auto max-w-4xl flex flex-col gap-12">
          <h2 className="text-center text-2xl font-semibold">How it works</h2>
          <HeroAnimation steps={HOW_IT_WORKS} />
        </div>
      </section>

      {/* Final CTA */}
      <section className="flex flex-col items-center gap-6 px-4 py-20 text-center">
        <h2 className="text-2xl font-semibold">Ready to participate?</h2>
        <p className="text-muted-foreground max-w-md">
          Join the network in minutes. No patient data ever leaves your
          institution.
        </p>
        <div className="flex flex-wrap gap-3 justify-center">
          <Button size="lg" asChild>
            <Link href="/onboarding/role">Get started</Link>
          </Button>
          <Suspense fallback={<Skeleton className="h-11 w-24 rounded-md" />}>
            <SignInGate />
          </Suspense>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t px-4 py-6 text-center text-xs text-muted-foreground">
        <p>
          Built by Group 28, ECE, Heritage Institute of Technology, Kolkata ·{" "}
          <Link href="/security" className="hover:underline">
            Security
          </Link>{" "}
          ·{" "}
          <Link href="/about" className="hover:underline">
            About
          </Link>
        </p>
      </footer>
    </div>
  )
}
