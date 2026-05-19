"use client";

import { useCallback, useState } from "react";
import { useConnect, useAccount, useSignMessage } from "wagmi";
import { injected } from "wagmi/connectors";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { signIn } from "@/lib/auth";
import { wagmiConfig } from "@/lib/wagmi";

interface SignInButtonProps {
  onSuccess?: () => void;
  className?: string;
}

export function SignInButton({ onSuccess, className }: SignInButtonProps) {
  const { isConnected } = useAccount();
  const { connectAsync } = useConnect();
  const { signMessageAsync } = useSignMessage();
  const [pending, setPending] = useState(false);

  const handleSignIn = useCallback(async () => {
    setPending(true);
    try {
      // Step 1: connect via browser wallet (MetaMask, Rabby, etc.)
      let address: `0x${string}`;
      if (!isConnected) {
        const result = await connectAsync({
          connector: injected(),
          chainId: wagmiConfig.chains[0].id,
        });
        address = result.accounts[0];
      } else {
        // Already connected — pull address from wagmi store
        const accounts = wagmiConfig.state.connections.values().next().value?.accounts;
        address = accounts?.[0] as `0x${string}`;
        if (!address) throw new Error("No account found");
      }

      // Step 2: SIWE sign-in (requests nonce, signs, verifies, sets cookie)
      await signIn(address, signMessageAsync);

      toast.success("Signed in");
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong. Please try again.";
      // User cancellation is not an error worth toasting
      if (!message.toLowerCase().includes("user rejected")) {
        toast.error("Could not sign in", { description: message });
      }
    } finally {
      setPending(false);
    }
  }, [isConnected, connectAsync, signMessageAsync, onSuccess]);

  return (
    <Button
      onClick={handleSignIn}
      disabled={pending}
      className={className}
      size="lg"
    >
      {pending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}
