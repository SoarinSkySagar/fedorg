"use client";

import { useAccount } from "wagmi";
import { useRouter, useSearchParams } from "next/navigation";
import { SignInButton } from "./sign-in-button";
import { AccountPill } from "./account-pill";

export function SignInGate() {
  const { isConnected } = useAccount();
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleSuccess() {
    const next = searchParams.get("next");
    router.push(next ?? "/dashboard");
  }

  if (isConnected) {
    return <AccountPill onSignOut={() => router.refresh()} />;
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <SignInButton onSuccess={handleSuccess} />
      <p className="text-xs text-muted-foreground">
        Sign in with your passkey — no password or seed phrase required
      </p>
    </div>
  );
}
