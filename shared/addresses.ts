import deployment31337 from "../contracts/deployments/31337.json" assert { type: "json" };
import deployment84532 from "../contracts/deployments/84532.json" assert { type: "json" };

export type ContractName =
  | "FLT"
  | "GVT"
  | "ModelRegistry"
  | "StakingPool"
  | "VerificationOracle"
  | "RewardDistributor";

export type Deployment = {
  chainId: number;
  network: string;
  deploymentBlock?: number;
  deployer?: string;
  aggregator?: string;
  bootstrapAmount?: string | number;
} & Record<ContractName, string>;
};

export const deployments: Record<number, Deployment> = {
  31337: deployment31337 as Deployment,
  84532: deployment84532 as Deployment,
};

export function getAddress(
  chainId: number,
  contractName: ContractName
): `0x${string}` {
  const d = deployments[chainId];
  if (!d) throw new Error(`No deployment for chainId ${chainId}`);
  const addr = d[contractName];
  if (!addr) throw new Error(`${contractName} not deployed on chainId ${chainId}`);
  return addr as `0x${string}`;
}
