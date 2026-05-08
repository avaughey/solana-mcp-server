# solana-mcp-server

An MCP (Model Context Protocol) server for the Solana blockchain. Query wallet balances, SPL token holdings, recent transactions, NFT metadata, and network status — all from any MCP-compatible AI client.

Works with **Claude Desktop**, **Cursor**, **Windsurf**, and any other MCP-compatible AI client. Read-only — no private keys required.

---

## Need a custom Solana tool, wallet tracker, or NFT data pipeline?

This is an open-source reference implementation. If you need a **production-grade** Solana wallet tracker, NFT analytics tool, floor-price alerter, or Claude-powered on-chain assistant — built for your specific use case and delivered in 3 days — I build them as a fixed-price productized service.

→ **[Hire me on Upwork — Solana Wallet Tracker / NFT Data Tool (from $250, 3-day delivery)](https://www.upwork.com/services/product/development-it-a-solana-wallet-tracker-or-nft-data-tool-with-ai-integration-2052508545917138519)**

I've operated a solo Ethereum validator and built production AI agents — that's a rare combination of on-chain depth and AI tooling experience.

→ **[Need a custom MCP server for any other API or data source?](https://www.upwork.com/services/product/development-it-a-custom-mcp-server-to-connect-your-ai-agent-to-any-api-or-data-source-2052501339860391668)**

---

## Features

- Get SOL balance for any wallet address
- List all SPL token accounts and balances for a wallet
- Fetch recent transaction signatures with status
- Retrieve on-chain NFT metadata (Metaplex standard) + off-chain JSON
- Query current slot and block height
- Configurable RPC endpoint (public or private)

---

## Prerequisites

- Node.js 18+
- A Solana RPC URL (defaults to `https://api.mainnet-beta.solana.com`)
- For production use or high volume, a private RPC from [Helius](https://helius.dev), [QuickNode](https://quicknode.com), or [Triton](https://triton.one) is recommended

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/avaughey/solana-mcp-server.git
cd solana-mcp-server
npm install
npm run build
```

### 2. Configure your RPC URL (optional)

```bash
cp .env.example .env
# Edit .env to set a custom SOLANA_RPC_URL (optional — defaults to public mainnet)
```

### 3. Configure your MCP client

#### Claude Desktop (`~/Library/Application Support/Claude/claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "solana": {
      "command": "node",
      "args": ["/absolute/path/to/solana-mcp-server/dist/index.js"],
      "env": {
        "SOLANA_RPC_URL": "https://api.mainnet-beta.solana.com"
      }
    }
  }
}
```

#### Cursor / Windsurf (`.cursor/mcp.json` or `.windsurf/mcp.json`)

```json
{
  "mcpServers": {
    "solana": {
      "command": "node",
      "args": ["/absolute/path/to/solana-mcp-server/dist/index.js"],
      "env": {
        "SOLANA_RPC_URL": "https://api.mainnet-beta.solana.com"
      }
    }
  }
}
```

---

## Available Tools

| Tool | Description | Required Inputs |
|------|-------------|-----------------|
| `get_sol_balance` | Get SOL balance for a wallet address | `address` |
| `get_token_accounts` | List all SPL token accounts for a wallet | `address` |
| `get_recent_transactions` | Get recent transaction signatures for a wallet | `address` |
| `get_nft_metadata` | Fetch Metaplex NFT metadata for a mint address | `mint_address` |
| `get_slot` | Get current slot and block height | — |

### Tool Details

#### `get_sol_balance`
```json
{
  "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```
Returns:
```json
{
  "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "lamports": 5000000000,
  "sol": 5.0
}
```

#### `get_token_accounts`
```json
{
  "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU"
}
```

#### `get_recent_transactions`
```json
{
  "address": "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  "limit": 20
}
```

#### `get_nft_metadata`
```json
{
  "mint_address": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
}
```
Returns on-chain Metaplex metadata plus fetched off-chain JSON (name, symbol, image, attributes, etc.).

#### `get_slot`
```json
{}
```
Returns:
```json
{
  "slot": 298765432,
  "blockHeight": 276543210,
  "rpc_url": "https://api.mainnet-beta.solana.com"
}
```

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SOLANA_RPC_URL` | No | `https://api.mainnet-beta.solana.com` | Solana RPC endpoint |

### Using a Private RPC

The public endpoint is rate-limited. For production use or heavy workloads, use a private RPC:

```bash
# Helius (recommended)
SOLANA_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_KEY

# QuickNode
SOLANA_RPC_URL=https://your-endpoint.quiknode.pro/YOUR_KEY/
```

---

## Development

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run
SOLANA_RPC_URL=https://api.mainnet-beta.solana.com npm start
```

---

## License

MIT
