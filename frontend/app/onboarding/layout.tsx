export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-background">
      <div className="w-full max-w-2xl flex flex-col gap-8">
        <div className="text-center">
          <span className="text-xl font-bold tracking-tight">Onchain FL</span>
        </div>
        <main className="w-full">{children}</main>
      </div>
    </div>
  )
}
