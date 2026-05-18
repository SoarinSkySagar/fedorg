"use client"

import { useRouter } from "next/navigation"
import { Hospital, FlaskConical, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

const roles = [
  {
    id: "hospital",
    icon: Hospital,
    title: "Hospital / Clinic",
    description:
      "Contribute your local dataset to collaborative training while keeping patient data on-site.",
    next: "/onboarding/hospital-profile",
  },
  {
    id: "owner",
    icon: FlaskConical,
    title: "Research Lab / Model Owner",
    description:
      "Register AI models, coordinate training rounds, and distribute rewards to contributors.",
    next: "/onboarding/model",
  },
  {
    id: "explorer",
    icon: Eye,
    title: "Just Exploring",
    description:
      "Browse the platform and see how collaborative federated learning works.",
    next: "/dashboard",
  },
]

export default function RolePage() {
  const router = useRouter()

  function handleSelect(role: (typeof roles)[number]) {
    localStorage.setItem("onboarding_role", role.id)
    router.push(role.next)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="text-center space-y-1">
        <h1 className="text-2xl font-semibold">How will you use Onchain FL?</h1>
        <p className="text-muted-foreground">
          Choose the option that best describes you. You can change this later.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {roles.map((role) => {
          const Icon = role.icon
          return (
            <Card
              key={role.id}
              className="cursor-pointer hover:border-primary transition-colors py-0"
            >
              <CardContent className="flex flex-col gap-4 p-6 h-full">
                <div className="flex size-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-6" />
                </div>
                <div className="flex-1 space-y-1">
                  <h2 className="font-semibold">{role.title}</h2>
                  <p className="text-sm text-muted-foreground leading-snug">
                    {role.description}
                  </p>
                </div>
                <Button
                  className="w-full"
                  onClick={() => handleSelect(role)}
                >
                  Continue
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
