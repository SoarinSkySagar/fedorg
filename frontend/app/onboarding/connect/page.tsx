"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAccount, useConnect, useSignMessage, useDisconnect } from "wagmi";
import { injected } from "wagmi/connectors";
import { Loader2, CheckCircle2, AlertCircle, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { signIn } from "@/lib/auth";
import { wagmiConfig } from "@/lib/wagmi";

type Step = "idle" | "connecting" | "signing" | "verifying" | "done" | "error";

function truncate(addr: string) {
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

function ConnectInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? "/dashboard";

  const { address, isConnected } = useAccount();
  const { connectAsync } = useConnect();
  const { signMessageAsync } = useSignMessage();
  const { disconnectAsync } = useDisconnect();

  const [step, setStep] = useState<Step>("idle");
  const [error, setError] = useState<string | null>(null);

  // If already fully signed in (has session cookie), skip straight to next
  useEffect(() => {
    fetch("/api/auth/nonce")
      .then((r) => r.ok)
      .catch(() => false);
  }, []);

  const handleConnect = useCallback(async () => {
    setError(null);
    setStep("connecting");

    try {
      // Step 1: connect MetaMask (or any injected wallet)
      let addr: `0x${string}`;
      if (!isConnected) {
        const result = await connectAsync({
          connector: injected(),
          chainId: wagmiConfig.chains[0].id,
        });
        addr = result.accounts[0];
      } else {
        const accounts = wagmiConfig.state.connections.values().next().value?.accounts;
        addr = accounts?.[0] as `0x${string}`;
        if (!addr) throw new Error("No account found in wallet.");
      }

      // Step 2: sign SIWE message
      setStep("signing");
      setStep("verifying");
      await signIn(addr, signMessageAsync);

      setStep("done");
      setTimeout(() => router.push(nextPath), 900);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Something went wrong.";
      if (msg.toLowerCase().includes("user rejected") || msg.toLowerCase().includes("denied")) {
        setStep("idle");
      } else {
        setError(msg);
        setStep("error");
      }
    }
  }, [isConnected, connectAsync, signMessageAsync, router, nextPath]);

  const handleDisconnect = useCallback(async () => {
    await disconnectAsync();
    setStep("idle");
    setError(null);
  }, [disconnectAsync]);

  const stepLabel: Record<Step, string> = {
    idle: "Connect wallet",
    connecting: "Opening wallet…",
    signing: "Sign the message in your wallet…",
    verifying: "Verifying…",
    done: "Signed in!",
    error: "Try again",
  };

  const pending = step === "connecting" || step === "signing" || step === "verifying";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connect your wallet</CardTitle>
        <CardDescription>
          Sign in with MetaMask or any EVM browser wallet. We use a one-time signature — no gas, no transaction.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {/* Connected account preview */}
        {isConnected && address && step !== "done" && (
          <div className="flex items-center justify-between rounded-lg border px-4 py-3 text-sm">
            <div className="flex items-center gap-2">
              <Wallet className="size-4 text-muted-foreground" />
              <span className="font-mono text-muted-foreground">{truncate(address)}</span>
              <span className="text-xs text-green-500 font-medium">connected</span>
            </div>
            <button
              onClick={handleDisconnect}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Disconnect
            </button>
          </div>
        )}

        {/* Steps */}
        <ol className="flex flex-col gap-3">
          {[
            { id: "connecting", label: "Connect wallet" },
            { id: "signing",    label: "Sign message" },
            { id: "verifying",  label: "Verify on server" },
          ].map(({ id, label }) => {
            const stepOrder = ["connecting", "signing", "verifying", "done"];
            const currentIdx = stepOrder.indexOf(step);
            const thisIdx = stepOrder.indexOf(id);
            const isDone = currentIdx > thisIdx || step === "done";
            const isActive = step === id || (step === "verifying" && id === "signing");

            return (
              <li key={id} className="flex items-center gap-3 text-sm">
                {isDone ? (
                  <CheckCircle2 className="size-5 text-green-500 shrink-0" />
                ) : isActive ? (
                  <Loader2 className="size-5 animate-spin text-primary shrink-0" />
                ) : (
                  <span className="size-5 rounded-full border-2 border-muted-foreground/30 shrink-0" />
                )}
                <span className={isDone ? "text-muted-foreground line-through" : isActive ? "font-medium" : "text-muted-foreground"}>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>

        {/* Success */}
        {step === "done" && (
          <div className="flex items-center gap-2 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 p-4 text-sm text-green-800 dark:text-green-200">
            <CheckCircle2 className="size-5 shrink-0" />
            <span>Signed in! Redirecting…</span>
          </div>
        )}

        {/* Error */}
        {step === "error" && error && (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            <AlertCircle className="size-5 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* CTA */}
        {step !== "done" && (
          <Button
            onClick={handleConnect}
            disabled={pending}
            size="lg"
            className="w-full"
          >
            {pending && <Loader2 className="mr-2 size-4 animate-spin" aria-hidden />}
            {stepLabel[step]}
          </Button>
        )}

        <p className="text-center text-xs text-muted-foreground">
          Need MetaMask?{" "}
          <a
            href="https://metamask.io/download"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            Install it here
          </a>
        </p>
      </CardContent>
    </Card>
  );
}

export default function ConnectPage() {
  return (
    <Suspense fallback={null}>
      <ConnectInner />
    </Suspense>
  );
}
