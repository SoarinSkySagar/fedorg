"use client"

import { motion } from "framer-motion"
import { Hospital, Cpu, Link2, Globe } from "lucide-react"

const ICONS = [Hospital, Cpu, Link2, Globe]

const containerVariants = {
  animate: {
    transition: {
      staggerChildren: 0.5,
      repeat: Infinity,
      repeatDelay: 2,
    },
  },
}

const itemVariants = {
  initial: { opacity: 0, y: 20 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4 },
  },
}

interface HeroAnimationProps {
  steps: string[]
}

export function HeroAnimation({ steps }: HeroAnimationProps) {
  return (
    <motion.div
      className="grid gap-6 sm:grid-cols-2 md:grid-cols-4"
      variants={containerVariants}
      initial="initial"
      animate="animate"
    >
      {steps.map((step, i) => {
        const Icon = ICONS[i] ?? Globe
        return (
          <motion.div
            key={i}
            variants={itemVariants}
            className="flex flex-col items-center gap-3 rounded-xl border bg-card p-6 text-center"
          >
            <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon className="size-6" />
            </div>
            <div className="flex size-6 items-center justify-center rounded-full bg-muted text-xs font-bold text-muted-foreground">
              {i + 1}
            </div>
            <p className="text-sm leading-snug">{step}</p>
          </motion.div>
        )
      })}
    </motion.div>
  )
}
