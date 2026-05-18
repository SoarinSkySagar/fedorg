"use client"

import { useQuery } from "@tanstack/react-query"
import { useAccount } from "wagmi"
import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { getActiveModels } from "@/lib/graphql"
import { PlusCircle } from "lucide-react"


export default function OwnerModelsPage() {
  const { address } = useAccount()

  const { data: models, isLoading } = useQuery({
    queryKey: ["owner-models", address],
    queryFn: () => getActiveModels(address!),
    enabled: !!address,
  })

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">My Models</h1>
          <p className="text-sm text-muted-foreground">
            Models you&apos;ve registered on the network.
          </p>
        </div>
        <Button asChild>
          <Link href="/dashboard/owner/models/new">
            <PlusCircle className="mr-2 size-4" />
            Register model
          </Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !models || models.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-muted-foreground">
            You haven&apos;t registered any models yet.
          </p>
          <Button asChild variant="outline">
            <Link href="/dashboard/owner/models/new">
              Register your first model →
            </Link>
          </Button>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Model</TableHead>
              <TableHead>Rounds</TableHead>
              <TableHead>Participants</TableHead>
              <TableHead>Last activity</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {models.map((model) => (
              <TableRow key={model.id}>
                <TableCell className="font-medium">{model.name}</TableCell>
                <TableCell>{model.roundsRemaining}</TableCell>
                <TableCell>
                  <Badge variant="secondary">—</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">—</TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" asChild>
                    <Link href={`/dashboard/owner/models/${model.id}`}>
                      Manage
                    </Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
