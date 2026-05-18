// Minimal ABIs — only functions needed by the UI

const FltAbi = [
  {
    name: "mint",
    type: "function",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "approve",
    type: "function",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
  },
  {
    name: "balanceOf",
    type: "function",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
] as const

const StakingPoolAbi = [
  {
    name: "stake",
    type: "function",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "withdraw",
    type: "function",
    inputs: [{ name: "amount", type: "uint256" }],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "stakes",
    type: "function",
    inputs: [{ name: "client", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    name: "minStake",
    type: "function",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
] as const

const ModelRegistryAbi = [
  {
    name: "registerModel",
    type: "function",
    inputs: [
      { name: "architectureDescription", type: "string" },
      { name: "metricKind", type: "string" },
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "nonpayable",
  },
  {
    name: "commitRound",
    type: "function",
    inputs: [
      { name: "modelId", type: "uint256" },
      { name: "targetAccuracy", type: "uint256" },
      { name: "numParticipants", type: "uint256" },
      { name: "localEpochs", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    name: "NewModelRegistered",
    type: "event",
    inputs: [
      { name: "modelId", type: "uint256", indexed: true },
      { name: "owner", type: "address", indexed: true },
    ],
  },
  {
    name: "RoundCommitted",
    type: "event",
    inputs: [
      { name: "modelId", type: "uint256", indexed: true },
      { name: "roundId", type: "uint256", indexed: true },
    ],
  },
] as const

const RewardDistributorAbi = [
  {
    name: "RewardDistributed",
    type: "event",
    inputs: [
      { name: "client", type: "address", indexed: true },
      { name: "amount", type: "uint256", indexed: false },
      { name: "roundId", type: "uint256", indexed: true },
    ],
  },
] as const

const VerificationOracleAbi = [
  {
    name: "verify",
    type: "function",
    inputs: [
      { name: "roundId", type: "uint256" },
      { name: "client", type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
  },
] as const

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const

export const CONTRACTS = {
  modelRegistry: {
    address: (process.env.NEXT_PUBLIC_MODEL_REGISTRY_ADDRESS ??
      ZERO_ADDRESS) as `0x${string}`,
    abi: ModelRegistryAbi,
  },
  stakingPool: {
    address: (process.env.NEXT_PUBLIC_STAKING_POOL_ADDRESS ??
      ZERO_ADDRESS) as `0x${string}`,
    abi: StakingPoolAbi,
  },
  verificationOracle: {
    address: (process.env.NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS ??
      ZERO_ADDRESS) as `0x${string}`,
    abi: VerificationOracleAbi,
  },
  rewardDistributor: {
    address: (process.env.NEXT_PUBLIC_REWARD_DISTRIBUTOR_ADDRESS ??
      ZERO_ADDRESS) as `0x${string}`,
    abi: RewardDistributorAbi,
  },
  flt: {
    address: (process.env.NEXT_PUBLIC_FLT_ADDRESS ??
      ZERO_ADDRESS) as `0x${string}`,
    abi: FltAbi,
  },
} as const
