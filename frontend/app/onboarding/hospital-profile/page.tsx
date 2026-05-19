"use client"

import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

const COUNTRIES = [
  { value: "in", label: "India" },
  { value: "us", label: "United States" },
  { value: "gb", label: "United Kingdom" },
  { value: "de", label: "Germany" },
  { value: "fr", label: "France" },
  { value: "ca", label: "Canada" },
  { value: "au", label: "Australia" },
  { value: "jp", label: "Japan" },
  { value: "cn", label: "China" },
  { value: "br", label: "Brazil" },
  { value: "za", label: "South Africa" },
  { value: "ng", label: "Nigeria" },
  { value: "mx", label: "Mexico" },
  { value: "sg", label: "Singapore" },
  { value: "ae", label: "United Arab Emirates" },
  { value: "se", label: "Sweden" },
  { value: "nl", label: "Netherlands" },
  { value: "ch", label: "Switzerland" },
  { value: "it", label: "Italy" },
  { value: "kr", label: "South Korea" },
]

const DATA_TYPES = [
  {
    value: "imaging",
    label: "Medical Imaging",
    description: "CT scans, MRIs, X-rays, and other image-based data.",
  },
  {
    value: "ehr",
    label: "Electronic Health Records",
    description: "Structured clinical data, labs, diagnoses, and notes.",
  },
  {
    value: "mixed",
    label: "Mixed",
    description: "Combination of imaging and structured clinical data.",
  },
]

const schema = z.object({
  institutionName: z.string().min(2, "Institution name must be at least 2 characters."),
  country: z.string().min(1, "Please select a country."),
  dataType: z.enum(["imaging", "ehr", "mixed"]),
})

type FormValues = z.infer<typeof schema>

export default function HospitalProfilePage() {
  const router = useRouter()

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

  const selectedCountry = watch("country")
  const selectedDataType = watch("dataType")

  function onSubmit(data: FormValues) {
    localStorage.setItem("onboarding_hospital_profile", JSON.stringify(data))
    router.push("/onboarding/connect?next=/onboarding/stake")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tell us about your institution</CardTitle>
        <CardDescription>
          This information helps match you with the right training programs.
          Nothing is shared publicly without your consent.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
          {/* Institution name */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="institutionName">Institution name</Label>
            <Input
              id="institutionName"
              placeholder="e.g. Heritage Institute of Medical Sciences"
              {...register("institutionName")}
              aria-invalid={!!errors.institutionName}
            />
            {errors.institutionName && (
              <p className="text-sm text-destructive">
                {errors.institutionName.message}
              </p>
            )}
          </div>

          {/* Country */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="country">Country</Label>
            <Select
              value={selectedCountry}
              onValueChange={(v) => setValue("country", v, { shouldValidate: true })}
            >
              <SelectTrigger id="country" className="w-full" aria-invalid={!!errors.country}>
                <SelectValue placeholder="Select your country" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.country && (
              <p className="text-sm text-destructive">{errors.country.message}</p>
            )}
          </div>

          {/* Primary data type */}
          <div className="flex flex-col gap-2">
            <Label>Primary data type</Label>
            <div className="grid gap-3 sm:grid-cols-3">
              {DATA_TYPES.map((dt) => (
                <label
                  key={dt.value}
                  className={`flex flex-col gap-1 rounded-lg border p-3 cursor-pointer transition-colors ${
                    selectedDataType === dt.value
                      ? "border-primary bg-primary/5"
                      : "hover:border-muted-foreground"
                  }`}
                >
                  <input
                    type="radio"
                    value={dt.value}
                    className="sr-only"
                    {...register("dataType")}
                  />
                  <span className="font-medium text-sm">{dt.label}</span>
                  <span className="text-xs text-muted-foreground leading-snug">
                    {dt.description}
                  </span>
                </label>
              ))}
            </div>
            {errors.dataType && (
              <p className="text-sm text-destructive">{errors.dataType.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full mt-2">
            Continue
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
