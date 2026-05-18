"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { useWriteContract, usePublicClient } from "wagmi"
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { CONTRACTS } from "@/lib/contracts"

const METRICS = [
  { value: "accuracy", label: "Accuracy" },
  { value: "auc", label: "AUC" },
  { value: "f1", label: "F1 score" },
]

const schema = z.object({
  name: z.string().min(2, "Model name must be at least 2 characters."),
  architectureDescription: z
    .string()
    .min(10, "Please describe the architecture in at least 10 characters."),
  metricKind: z.enum(["accuracy", "auc", "f1"] as const, {
    error: "Please select an evaluation metric.",
  }),
})

type FormValues = z.infer<typeof schema>

export default function NewModelPage() {
  const router = useRouter()
  const { writeContractAsync } = useWriteContract()
  const publicClient = usePublicClient()

  const [submitting, setSubmitting] = useState(false)
  const [registeredId, setRegisteredId] = useState<string | null>(null)
  const [txError, setTxError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema as any),
  })

  const selectedMetric = watch("metricKind")

  async function onSubmit(data: FormValues) {
    setSubmitting(true)
    setTxError(null)

    try {
      const hash = await writeContractAsync({
        address: CONTRACTS.modelRegistry.address,
        abi: CONTRACTS.modelRegistry.abi,
        functionName: "registerModel",
        args: [data.architectureDescription, data.metricKind],
      })

      await publicClient?.waitForTransactionReceipt({ hash })
      localStorage.setItem("registered_model_name_" + hash, data.name)
      setRegisteredId(hash)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      const isUserRejected =
        msg.toLowerCase().includes("user rejected") ||
        msg.toLowerCase().includes("denied")
      setTxError(
        isUserRejected
          ? "You declined the request. Try again when you're ready."
          : "The model could not be registered. Please check your connection and try again."
      )
    } finally {
      setSubmitting(false)
    }
  }

  if (registeredId) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="flex flex-col items-center gap-5 py-10">
            <CheckCircle2 className="size-12 text-green-500" />
            <div className="text-center space-y-1">
              <h2 className="text-lg font-semibold">Model registered!</h2>
              <p className="text-sm text-muted-foreground">
                Your model has been registered on-chain.
              </p>
            </div>
            <Button
              onClick={() =>
                router.push(`/dashboard/owner/models/${registeredId}`)
              }
            >
              Manage this model
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Register a new model</CardTitle>
          <CardDescription>
            Provide your model details. Participating institutions will train
            locally on their data and submit encrypted weight updates.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Model name</Label>
              <Input
                id="name"
                placeholder="e.g. Chest X-Ray Classifier v2"
                {...register("name")}
                aria-invalid={!!errors.name}
              />
              {errors.name && (
                <p className="text-sm text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="architectureDescription">
                Architecture description
              </Label>
              <textarea
                id="architectureDescription"
                rows={4}
                placeholder="e.g. ResNet-50 backbone with a 2-layer classification head, input 224×224 RGB images."
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive"
                aria-invalid={!!errors.architectureDescription}
                {...register("architectureDescription")}
              />
              {errors.architectureDescription && (
                <p className="text-sm text-destructive">
                  {errors.architectureDescription.message}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="metricKind">Evaluation metric</Label>
              <Select
                value={selectedMetric}
                onValueChange={(v) =>
                  setValue("metricKind", v as FormValues["metricKind"], {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger
                  id="metricKind"
                  className="w-full"
                  aria-invalid={!!errors.metricKind}
                >
                  <SelectValue placeholder="Select a metric" />
                </SelectTrigger>
                <SelectContent>
                  {METRICS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.metricKind && (
                <p className="text-sm text-destructive">
                  {errors.metricKind.message}
                </p>
              )}
            </div>

            {txError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
                <span>{txError}</span>
              </div>
            )}

            <Button type="submit" disabled={submitting} className="w-full mt-2">
              {submitting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Registering model…
                </>
              ) : (
                "Register model"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
