import Link from "next/link"
import { readdir } from "fs/promises"
import path from "path"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { FileText, ArrowLeft } from "lucide-react"

const DOCS_DIR = path.join(process.cwd(), "..", "docs")

const DOC_META: Record<string, { title: string; description: string }> = {
  "architecture": {
    title: "Architecture",
    description: "System design, component responsibilities, and integration contracts",
  },
  "pot-protocol": {
    title: "Proof-of-Training Protocol",
    description: "PoT commitments, verification, slashing, and reward eligibility",
  },
  "slither-pre-deploy": {
    title: "Security Audit",
    description: "Slither static analysis results and remediation notes",
  },
  "CHANGELOG": {
    title: "Changelog",
    description: "Release notes and version history",
  },
  "p7.1-pr-description": {
    title: "P7.1 Deployment",
    description: "Base Sepolia deployment notes and PR description",
  },
}

async function getDocFiles(): Promise<string[]> {
  try {
    const files = await readdir(DOCS_DIR)
    return files
      .filter((f) => f.endsWith(".md"))
      .map((f) => f.replace(/\.md$/, ""))
  } catch {
    return []
  }
}

export default async function DocsIndexPage() {
  const slugs = await getDocFiles()

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex h-14 items-center gap-4 border-b px-4 md:px-8">
        <Link
          href="/"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Back to home"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Home
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium">Documentation</span>
      </header>

      <main className="mx-auto max-w-3xl flex flex-col gap-8 px-4 py-12 w-full">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight">Documentation</h1>
          <p className="text-muted-foreground">
            Technical reference for the Onchain FL protocol.
          </p>
        </div>

        {slugs.length === 0 ? (
          <p className="text-muted-foreground">No documentation files found.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {slugs.map((slug) => {
              const meta = DOC_META[slug] ?? {
                title: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
                description: "",
              }
              return (
                <Link key={slug} href={`/docs/${slug}`}>
                  <Card className="h-full transition-shadow hover:shadow-md">
                    <CardHeader className="pb-2">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <FileText className="size-4 text-muted-foreground" aria-hidden />
                        {meta.title}
                      </CardTitle>
                    </CardHeader>
                    {meta.description && (
                      <CardContent>
                        <p className="text-sm text-muted-foreground">{meta.description}</p>
                      </CardContent>
                    )}
                  </Card>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
