import { readFile, readdir } from "fs/promises"
import path from "path"
import Link from "next/link"
import { notFound } from "next/navigation"
import { MDXRemote } from "next-mdx-remote/rsc"
import { ArrowLeft } from "lucide-react"

const DOCS_DIR = path.join(process.cwd(), "..", "docs")

export async function generateStaticParams() {
  try {
    const files = await readdir(DOCS_DIR)
    return files
      .filter((f) => f.endsWith(".md"))
      .map((f) => ({ slug: f.replace(/\.md$/, "") }))
  } catch {
    return []
  }
}

export default async function DocPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  let source: string
  try {
    source = await readFile(path.join(DOCS_DIR, `${slug}.md`), "utf8")
  } catch {
    notFound()
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="flex h-14 items-center gap-4 border-b px-4 md:px-8">
        <Link
          href="/docs"
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Back to docs"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Docs
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm font-medium capitalize">{slug.replace(/-/g, " ")}</span>
      </header>

      <main className="mx-auto max-w-3xl w-full px-4 py-12">
        <article className="prose prose-neutral dark:prose-invert max-w-none">
          <MDXRemote source={source} />
        </article>
      </main>
    </div>
  )
}
