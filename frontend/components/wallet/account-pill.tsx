"use client";

import { useCallback, useState } from "react";
import { useAccount, useDisconnect } from "wagmi";
import { Copy, Check, User, LogOut, ArrowLeftRight } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth";
import { useRouter } from "next/navigation";

interface AccountPillProps {
  displayName?: string;
  onSignOut?: () => void;
}

function truncateAddress(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function AccountPill({ displayName, onSignOut }: AccountPillProps) {
  const { address } = useAccount();
  const { disconnectAsync } = useDisconnect();
  const router = useRouter();
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    if (!address) return;
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [address]);

  const handleSignOut = useCallback(async () => {
    await signOut();
    await disconnectAsync();
    onSignOut?.();
    router.push("/");
  }, [disconnectAsync, onSignOut, router]);

  if (!address) return null;

  const name = displayName ?? "Hospital";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="h-9 gap-2 pl-2 pr-3">
          <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
            {name[0]?.toUpperCase()}
          </span>
          <span className="max-w-[120px] truncate text-sm">{name}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
          <span className="font-medium">{name}</span>
          <span className="flex items-center gap-1.5">
            <code className="font-mono text-xs text-muted-foreground">
              {truncateAddress(address)}
            </code>
            <button
              onClick={handleCopy}
              aria-label="Copy address"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {copied ? (
                <Check className="size-3" aria-hidden />
              ) : (
                <Copy className="size-3" aria-hidden />
              )}
            </button>
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={() => router.push("/dashboard/profile")}>
          <User aria-hidden />
          View profile
        </DropdownMenuItem>

        <DropdownMenuItem onClick={() => toast.info("Switch account feature coming soon")}>
          <ArrowLeftRight aria-hidden />
          Switch account
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
          <LogOut aria-hidden />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
