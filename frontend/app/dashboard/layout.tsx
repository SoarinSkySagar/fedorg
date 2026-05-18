"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  BrainCircuit,
  RefreshCw,
  Coins,
  PlusCircle,
  List,
} from "lucide-react"
import { AccountPill } from "@/components/wallet/account-pill"
import { ThemeToggle } from "@/components/ui/theme-toggle"
import { cn } from "@/lib/utils"

type NavItem = {
  href: string
  label: string
  icon: React.ElementType
  ownerOnly?: boolean
}

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/models", label: "Models", icon: BrainCircuit },
  { href: "/dashboard/rounds", label: "Rounds", icon: RefreshCw },
  { href: "/dashboard/rewards", label: "Rewards", icon: Coins },
]

const OWNER_NAV: NavItem[] = [
  { href: "/dashboard/owner/models", label: "My Models", icon: List, ownerOnly: true },
  { href: "/dashboard/owner/models/new", label: "Register Model", icon: PlusCircle, ownerOnly: true },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [role, setRole] = useState<string | null>(null)

  useEffect(() => {
    setRole(localStorage.getItem("onboarding_role"))
  }, [])

  const isOwner = role === "owner"
  const allNav = isOwner ? [...NAV, ...OWNER_NAV] : NAV

  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 flex-col border-r bg-card">
        <div className="flex h-14 items-center px-6 border-b">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Onchain FL
          </Link>
        </div>

        <nav className="flex-1 flex flex-col gap-1 p-3 overflow-y-auto">
          {allNav.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <Icon className="size-4 shrink-0" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top bar */}
        <header className="flex h-14 items-center justify-between border-b px-4 md:px-6">
          {/* Mobile: logo */}
          <Link href="/" className="text-base font-bold tracking-tight md:hidden">
            Onchain FL
          </Link>
          <div className="hidden md:block" />

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AccountPill />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 md:p-6 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
