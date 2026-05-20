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

const START_BLOCK = parseInt(envValue("START_BLOCK") ?? "0");

// Deployed contract addresses — set these in .env.local after deploying to Base Sepolia.
const MODEL_REGISTRY_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000001",
  "MODEL_REGISTRY_ADDRESS",
  "NEXT_PUBLIC_MODEL_REGISTRY_ADDRESS",
);
const VERIFICATION_ORACLE_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000002",
  "VERIFICATION_ORACLE_ADDRESS",
  "NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS",
);
const STAKING_POOL_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000003",
  "STAKING_POOL_ADDRESS",
  "NEXT_PUBLIC_STAKING_POOL_ADDRESS",
);
const REWARD_DISTRIBUTOR_ADDRESS = envAddress(
  "0x0000000000000000000000000000000000000004",
  "REWARD_DISTRIBUTOR_ADDRESS",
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
  },
  contracts: {
    ModelRegistry: {
      chain: "baseSepolia",
      abi: ModelRegistryAbi,
      address: MODEL_REGISTRY_ADDRESS,
      startBlock: START_BLOCK,
      includeTransactionReceipts: true,
    },
    VerificationOracle: {
      chain: "baseSepolia",
      abi: VerificationOracleAbi,
      address: VERIFICATION_ORACLE_ADDRESS,
      startBlock: START_BLOCK,
    },
    StakingPool: {
      chain: "baseSepolia",
      abi: StakingPoolAbi,
      address: STAKING_POOL_ADDRESS,
      startBlock: START_BLOCK,
    },
    RewardDistributor: {
      chain: "baseSepolia",
      abi: RewardDistributorAbi,
      address: REWARD_DISTRIBUTOR_ADDRESS,
      startBlock: START_BLOCK,
      includeTransactionReceipts: true,
    },
  },
});
