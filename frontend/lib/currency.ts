import { formatEther } from "viem"

// TODO: Replace this fallback with a real ETH/USD feed after the demo migration.
export const ETH_USD_FALLBACK = 35

export function formatEth(rawWei: bigint | string | number | null | undefined, digits = 2) {
  if (rawWei === null || rawWei === undefined) return null
  const eth =
    typeof rawWei === "bigint"
      ? Number(formatEther(rawWei))
      : typeof rawWei === "string"
      ? Number(rawWei)
      : rawWei
  return eth.toFixed(digits)
}

export function formatUsdFromEth(eth: string | number | null | undefined) {
  if (eth === null || eth === undefined) return null
  return `$${(Number(eth) * ETH_USD_FALLBACK).toFixed(2)}`
}
