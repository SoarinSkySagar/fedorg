declare global {
  interface Window {
    posthog?: {
      capture(event: string, props?: Record<string, unknown>): void
    }
  }
}

export function reportError(error: unknown, context = "app") {
  const message = error instanceof Error ? error.message : String(error)
  const digest = (error as { digest?: string }).digest

  if (typeof window !== "undefined" && window.posthog) {
    window.posthog.capture("frontend_error", { context, message, digest })
  }
  console.error(`[${context}]`, error)
}
