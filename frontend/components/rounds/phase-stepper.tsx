import { CheckCircle2, Download, Dumbbell, Upload, ShieldCheck, Gift } from "lucide-react"
import { cn } from "@/lib/utils"

const PHASES = [
  { label: "Distributing model", icon: Download },
  { label: "Local training", icon: Dumbbell },
  { label: "Submitting parameters", icon: Upload },
  { label: "Verifying", icon: ShieldCheck },
  { label: "Rewards sent", icon: Gift },
]

interface PhaseStepperProps {
  currentPhase: number // 0-4
}

export function PhaseStepper({ currentPhase }: PhaseStepperProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center gap-0 md:gap-0 w-full">
      {PHASES.map((phase, i) => {
        const Icon = phase.icon
        const isCompleted = i < currentPhase
        const isActive = i === currentPhase
        const isFuture = i > currentPhase

        return (
          <div key={i} className="flex md:flex-col items-center md:flex-1 gap-3 md:gap-2">
            {/* Step indicator */}
            <div className="flex md:flex-col items-center gap-3 md:gap-2">
              <div
                className={cn(
                  "flex size-10 items-center justify-center rounded-full border-2 shrink-0 transition-colors",
                  isCompleted &&
                    "border-green-500 bg-green-500 text-white",
                  isActive &&
                    "border-primary bg-primary text-primary-foreground",
                  isFuture &&
                    "border-muted-foreground/30 text-muted-foreground/50"
                )}
              >
                {isCompleted ? (
                  <CheckCircle2 className="size-5" />
                ) : (
                  <Icon className="size-5" />
                )}
              </div>

              {/* Connector line — horizontal on md+, vertical on mobile */}
              {i < PHASES.length - 1 && (
                <div
                  className={cn(
                    "md:hidden h-8 w-0.5",
                    i < currentPhase ? "bg-green-500" : "bg-border"
                  )}
                />
              )}
            </div>

            {/* Label */}
            <span
              className={cn(
                "text-xs font-medium text-center hidden md:block",
                isCompleted && "text-green-600 dark:text-green-400",
                isActive && "text-primary",
                isFuture && "text-muted-foreground/50"
              )}
            >
              {phase.label}
            </span>
            {/* Mobile label inline */}
            <span
              className={cn(
                "text-sm font-medium md:hidden",
                isCompleted && "text-green-600 dark:text-green-400",
                isActive && "text-primary",
                isFuture && "text-muted-foreground/50"
              )}
            >
              {phase.label}
            </span>

            {/* Horizontal connector (desktop) */}
            {i < PHASES.length - 1 && (
              <div
                className={cn(
                  "hidden md:block h-0.5 flex-1",
                  i < currentPhase ? "bg-green-500" : "bg-border"
                )}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
