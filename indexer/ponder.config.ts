import { createConfig } from "ponder";

const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:postgres@localhost:5432/ponder_dev";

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
  contracts: {},
  blocks: {
    heartbeat: {
      chain: "baseSepolia",
      startBlock: "latest",
      interval: 1_000_000,
    },
  },
});
