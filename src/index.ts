import "dotenv/config";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { SolanaClient } from "./solana.js";

const SOLANA_RPC_URL =
  process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com";

const solana = new SolanaClient(SOLANA_RPC_URL);

const server = new Server(
  {
    name: "solana-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

const GetSolBalanceSchema = z.object({
  address: z.string().describe("Solana wallet address (base58)"),
});

const GetTokenAccountsSchema = z.object({
  address: z.string().describe("Solana wallet address (base58)"),
});

const GetRecentTransactionsSchema = z.object({
  address: z.string().describe("Solana wallet address (base58)"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(1000)
    .optional()
    .default(10)
    .describe("Number of recent transactions to return (1-1000, default 10)"),
});

const GetNftMetadataSchema = z.object({
  mint_address: z
    .string()
    .describe("The mint address of the NFT (base58 encoded)"),
});

const GetSlotSchema = z.object({});

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_sol_balance",
        description:
          "Get the SOL balance for a given Solana wallet address. Returns both lamports and SOL amounts.",
        inputSchema: {
          type: "object",
          properties: {
            address: {
              type: "string",
              description: "Solana wallet address (base58)",
            },
          },
          required: ["address"],
        },
      },
      {
        name: "get_token_accounts",
        description:
          "List all SPL token accounts owned by a Solana wallet. Returns token mint addresses, balances, and decimals.",
        inputSchema: {
          type: "object",
          properties: {
            address: {
              type: "string",
              description: "Solana wallet address (base58)",
            },
          },
          required: ["address"],
        },
      },
      {
        name: "get_recent_transactions",
        description:
          "Get recent transaction signatures for a Solana wallet address, with optional limit.",
        inputSchema: {
          type: "object",
          properties: {
            address: {
              type: "string",
              description: "Solana wallet address (base58)",
            },
            limit: {
              type: "number",
              description:
                "Number of recent transactions to return (1-1000, default 10)",
              minimum: 1,
              maximum: 1000,
              default: 10,
            },
          },
          required: ["address"],
        },
      },
      {
        name: "get_nft_metadata",
        description:
          "Fetch NFT metadata for a given mint address using the Metaplex metadata standard. Returns name, symbol, image, attributes, and off-chain JSON metadata.",
        inputSchema: {
          type: "object",
          properties: {
            mint_address: {
              type: "string",
              description: "The mint address of the NFT (base58 encoded)",
            },
          },
          required: ["mint_address"],
        },
      },
      {
        name: "get_slot",
        description:
          "Get the current Solana slot (block height equivalent). Useful for checking network liveness and block timing.",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "get_sol_balance": {
        const input = GetSolBalanceSchema.parse(args);
        const balance = await solana.getSolBalance(input.address);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(balance, null, 2),
            },
          ],
        };
      }

      case "get_token_accounts": {
        const input = GetTokenAccountsSchema.parse(args);
        const accounts = await solana.getTokenAccounts(input.address);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  address: input.address,
                  total_token_accounts: accounts.length,
                  tokens: accounts,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_recent_transactions": {
        const input = GetRecentTransactionsSchema.parse(args);
        const transactions = await solana.getRecentTransactions(
          input.address,
          input.limit
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  address: input.address,
                  count: transactions.length,
                  transactions,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      case "get_nft_metadata": {
        const input = GetNftMetadataSchema.parse(args);
        const metadata = await solana.getNftMetadata(input.mint_address);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(metadata, null, 2),
            },
          ],
        };
      }

      case "get_slot": {
        GetSlotSchema.parse(args);
        const slotInfo = await solana.getCurrentSlot();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                {
                  ...slotInfo,
                  rpc_url: SOLANA_RPC_URL,
                },
                null,
                2
              ),
            },
          ],
        };
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            },
          ],
          isError: true,
        };
    }
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "An unknown error occurred";
    return {
      content: [
        {
          type: "text",
          text: `Error: ${message}`,
        },
      ],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Solana MCP server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
