"use client"

import { motion, AnimatePresence } from "framer-motion"
import { useEffect, useState } from "react"
import { Hospital, Cpu, Link2, Server, Globe } from "lucide-react"

const STEPS = [
  {
    icon: Hospital,
    label: "Data stays at hospital",
    description: "Patient records never leave your servers",
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    icon: Cpu,
    label: "Local training",
    description: "Model trains on private local data",
    color: "text-purple-500",
    bg: "bg-purple-500/10",
  },
  {
    icon: Link2,
    label: "Hash committed on-chain",
    description: "Proof-of-training anchored to Base Sepolia",
    color: "text-yellow-500",
    bg: "bg-yellow-500/10",
  },
  {
    icon: Server,
    label: "Parameters sent to aggregator",
    description: "Encrypted weight updates only",
    color: "text-orange-500",
    bg: "bg-orange-500/10",
  },
  {
    icon: Globe,
    label: "Global model returned",
    description: "Better model distributed to all participants",
    color: "text-green-500",
    bg: "bg-green-500/10",
  },
]

// Total loop = 5 steps × 1.4s = 7s < 8s limit
const STEP_DURATION = 1400
const TOTAL_DURATION = STEPS.length * STEP_DURATION

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function HeroAnimation({ steps: _steps }: { steps?: string[] }) {
  const [activeStep, setActiveStep] = useState(0)
  const [completed, setCompleted] = useState<number[]>([])

  useEffect(() => {
    const interval = setInterval(() => {
      setActiveStep((prev) => {
        const next = (prev + 1) % STEPS.length
        if (next === 0) setCompleted([])
        else setCompleted((c) => [...c, prev])
        return next
      })
    }, STEP_DURATION)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="w-full">
      {/* Desktop: horizontal flow */}
      <div className="hidden md:flex items-center justify-center gap-0 w-full">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const isActive = activeStep === i
          const isDone = completed.includes(i)
          return (
            <div key={i} className="flex items-center flex-1 min-w-0">
              <motion.div
                className="flex flex-col items-center gap-3 flex-1 px-2"
                animate={{ opacity: isActive || isDone ? 1 : 0.4 }}
                transition={{ duration: 0.3 }}
              >
                <motion.div
                  className={`flex size-14 items-center justify-center rounded-full border-2 transition-colors ${
                    isDone
                      ? "border-green-500 bg-green-500/10 text-green-500"
                      : isActive
                      ? `border-current ${step.bg} ${step.color}`
                      : "border-border text-muted-foreground"
                  }`}
                  animate={
                    isActive
                      ? { scale: [1, 1.12, 1], transition: { duration: 0.6, repeat: Infinity } }
                      : { scale: 1 }
                  }
                >
                  <Icon className="size-6" />
                </motion.div>

                <div className="text-center">
                  <AnimatePresence mode="wait">
                    {isActive && (
                      <motion.p
                        key="label"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className={`text-xs font-semibold ${step.color}`}
                      >
                        {step.label}
                      </motion.p>
                    )}
                  </AnimatePresence>
                  {!isActive && (
                    <p className="text-xs text-muted-foreground">{step.label}</p>
                  )}
                </div>
              </motion.div>

              {/* Arrow connector */}
              {i < STEPS.length - 1 && (
                <div className="flex items-center shrink-0 w-8">
                  <motion.div
                    className="h-0.5 w-full bg-border origin-left"
                    animate={{
                      scaleX: isDone ? 1 : 0,
                      backgroundColor: isDone ? "rgb(34 197 94)" : undefined,
                    }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Mobile: vertical steps */}
      <div className="flex flex-col gap-4 md:hidden">
        {STEPS.map((step, i) => {
          const Icon = step.icon
          const isActive = activeStep === i
          const isDone = completed.includes(i)
          return (
            <motion.div
              key={i}
              className="flex items-center gap-4"
              animate={{ opacity: isActive || isDone ? 1 : 0.4 }}
              transition={{ duration: 0.3 }}
            >
              <motion.div
                className={`flex size-10 shrink-0 items-center justify-center rounded-full border-2 ${
                  isDone
                    ? "border-green-500 bg-green-500/10 text-green-500"
                    : isActive
                    ? `border-current ${step.bg} ${step.color}`
                    : "border-border text-muted-foreground"
                }`}
                animate={
                  isActive
                    ? { scale: [1, 1.1, 1], transition: { duration: 0.6, repeat: Infinity } }
                    : { scale: 1 }
                }
              >
                <Icon className="size-5" />
              </motion.div>
              <div>
                <p
                  className={`text-sm font-medium ${
                    isActive ? step.color : isDone ? "text-green-600 dark:text-green-400" : ""
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-xs text-muted-foreground">{step.description}</p>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Progress bar */}
      <div className="mt-6 h-1 w-full rounded-full bg-muted overflow-hidden">
        <motion.div
          className="h-full bg-primary rounded-full"
          animate={{
            width: `${((activeStep + 1) / STEPS.length) * 100}%`,
          }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        />
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Step {activeStep + 1} of {STEPS.length} — {STEPS[activeStep].description}
      </p>
    </div>
  )
}

// Export for use without the wrapper (old API compat)
export { TOTAL_DURATION }
