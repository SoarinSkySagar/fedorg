import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold">
        You&apos;re in the right place, but this page doesn&apos;t exist.
      </h1>
      <p className="text-muted-foreground">
        The page you&apos;re looking for may have moved or never existed.
      </p>
      <Button asChild>
        <Link href="/">Go home</Link>
      </Button>
    </main>
  )
}
