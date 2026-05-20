import { createConfig } from "ponder";

import { ModelRegistryAbi } from "./abis/ModelRegistry";
import { VerificationOracleAbi } from "./abis/VerificationOracle";
import { StakingPoolAbi } from "./abis/StakingPool";
import { RewardDistributorAbi } from "./abis/RewardDistributor";

const DATABASE_URL =
  process.env.PONDER_DATABASE_URL ||
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/ponder_dev";

const envValue = (...names: string[]) => {
  for (const name of names) {
    const value = process.env[name]?.trim();
    if (value) return value;
  }

  return undefined;
};

const envAddress = (
  fallback: `0x${string}`,
  ...names: string[]
) => (envValue(...names) ?? fallback) as `0x${string}`;

// Use local Anvil when PONDER_RPC_URL_31337 is set; otherwise Base Sepolia.
const isLocal = !!envValue("PONDER_RPC_URL_31337");
const activeChain = isLocal ? "anvil" : "baseSepolia";
const START_BLOCK = parseInt(envValue(isLocal ? "LOCAL_START_BLOCK" : "START_BLOCK") ?? "0");

const MODEL_REGISTRY_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000001",
  isLocal ? "LOCAL_MODEL_REGISTRY_ADDRESS" : "MODEL_REGISTRY_ADDRESS",
  "NEXT_PUBLIC_MODEL_REGISTRY_ADDRESS",
);
const VERIFICATION_ORACLE_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000002",
  isLocal ? "LOCAL_VERIFICATION_ORACLE_ADDRESS" : "VERIFICATION_ORACLE_ADDRESS",
  "NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS",
);
const STAKING_POOL_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000003",
  isLocal ? "LOCAL_STAKING_POOL_ADDRESS" : "STAKING_POOL_ADDRESS",
  "NEXT_PUBLIC_STAKING_POOL_ADDRESS",
);
const REWARD_DISTRIBUTOR_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000004",
  isLocal ? "LOCAL_REWARD_DISTRIBUTOR_ADDRESS" : "REWARD_DISTRIBUTOR_ADDRESS",
  "NEXT_PUBLIC_REWARD_DISTRIBUTOR_ADDRESS",
);

export default createConfig({
  database: {
    kind: "postgres",
    connectionString: DATABASE_URL,
  },
  chains: {
    baseSepolia: {
      id: 84532,
      rpc: envValue("PONDER_RPC_URL_84532") || "https://sepolia.base.org",
    },
    anvil: {
      id: 31337,
      rpc: envValue("PONDER_RPC_URL_31337") || "http://127.0.0.1:8545",
    },
  },
  contracts: {
    ModelRegistry: {
      chain: activeChain,
      abi: ModelRegistryAbi,
      address: MODEL_REGISTRY_ADDRESS,
      startBlock: START_BLOCK,
      includeTransactionReceipts: true,
    },
    VerificationOracle: {
      chain: activeChain,
      abi: VerificationOracleAbi,
      address: VERIFICATION_ORACLE_ADDRESS,
      startBlock: START_BLOCK,
    },
    StakingPool: {
      chain: activeChain,
      abi: StakingPoolAbi,
      address: STAKING_POOL_ADDRESS,
      startBlock: START_BLOCK,
    },
    RewardDistributor: {
      chain: activeChain,
      abi: RewardDistributorAbi,
      address: REWARD_DISTRIBUTOR_ADDRESS,
      startBlock: START_BLOCK,
      includeTransactionReceipts: true,
    },
  },
});
