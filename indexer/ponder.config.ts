import { createConfig } from "ponder";

import { ModelRegistryAbi } from "./abis/ModelRegistry";
import { VerificationOracleAbi } from "./abis/VerificationOracle";
import { StakingPoolAbi } from "./abis/StakingPool";
import { RewardDistributorAbi } from "./abis/RewardDistributor";

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/ponder_dev";

const START_BLOCK = parseInt(process.env.START_BLOCK ?? "0");

// Deployed contract addresses — set these in .env.local after deploying to Base Sepolia.
const MODEL_REGISTRY_ADDRESS = (process.env.MODEL_REGISTRY_ADDRESS ??
  "0x0000000000000000000000000000000000000001") as `0x${string}`;
const VERIFICATION_ORACLE_ADDRESS = (process.env.VERIFICATION_ORACLE_ADDRESS ??
  "0x0000000000000000000000000000000000000002") as `0x${string}`;
const STAKING_POOL_ADDRESS = (process.env.STAKING_POOL_ADDRESS ??
  "0x0000000000000000000000000000000000000003") as `0x${string}`;
const REWARD_DISTRIBUTOR_ADDRESS = (process.env.REWARD_DISTRIBUTOR_ADDRESS ??
  "0x0000000000000000000000000000000000000004") as `0x${string}`;

export default createConfig({
  database: {
    kind: "postgres",
    connectionString: DATABASE_URL,
  },
  chains: {
    baseSepolia: {
      id: 84532,
      rpc: process.env.PONDER_RPC_URL_84532 || "https://sepolia.base.org",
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
