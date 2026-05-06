import {
  Connection,
  PublicKey,
  LAMPORTS_PER_SOL,
  ParsedAccountData,
  ConfirmedSignatureInfo,
} from "@solana/web3.js";
import axios from "axios";

export interface SolBalance {
  address: string;
  lamports: number;
  sol: number;
}

export interface TokenAccount {
  mint: string;
  address: string;
  amount: string;
  decimals: number;
  uiAmount: number | null;
}

export interface TransactionSignature {
  signature: string;
  slot: number;
  blockTime: number | null | undefined;
  confirmationStatus: string | null | undefined;
  err: unknown;
  memo: string | null | undefined;
}

export interface NftMetadata {
  mint?: string;
  name: string;
  symbol: string;
  description: string;
  image: string;
  animation_url?: string;
  external_url?: string;
  attributes?: Array<{ trait_type: string; value: string | number }>;
  properties?: Record<string, unknown>;
  uri?: string;
  raw?: Record<string, unknown>;
}

export class SolanaClient {
  private connection: Connection;

  constructor(rpcUrl: string) {
    this.connection = new Connection(rpcUrl, "confirmed");
  }

  async getSolBalance(address: string): Promise<SolBalance> {
    const pubkey = new PublicKey(address);
    const lamports = await this.connection.getBalance(pubkey);
    return {
      address,
      lamports,
      sol: lamports / LAMPORTS_PER_SOL,
    };
  }

  async getTokenAccounts(address: string): Promise<TokenAccount[]> {
    const pubkey = new PublicKey(address);
    const response = await this.connection.getParsedTokenAccountsByOwner(
      pubkey,
      {
        programId: new PublicKey(
          "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        ),
      }
    );

    return response.value.map((item) => {
      const parsed = item.account.data as ParsedAccountData;
      const info = parsed.parsed.info as {
        mint: string;
        tokenAmount: {
          amount: string;
          decimals: number;
          uiAmount: number | null;
        };
      };
      return {
        mint: info.mint,
        address: item.pubkey.toBase58(),
        amount: info.tokenAmount.amount,
        decimals: info.tokenAmount.decimals,
        uiAmount: info.tokenAmount.uiAmount,
      };
    });
  }

  async getRecentTransactions(
    address: string,
    limit = 10
  ): Promise<TransactionSignature[]> {
    const pubkey = new PublicKey(address);
    const signatures: ConfirmedSignatureInfo[] =
      await this.connection.getSignaturesForAddress(pubkey, { limit });

    return signatures.map((sig) => ({
      signature: sig.signature,
      slot: sig.slot,
      blockTime: sig.blockTime,
      confirmationStatus: sig.confirmationStatus,
      err: sig.err,
      memo: sig.memo,
    }));
  }

  async getNftMetadata(mintAddress: string): Promise<NftMetadata> {
    const pubkey = new PublicKey(mintAddress);
    const accountInfo = await this.connection.getParsedAccountInfo(pubkey);

    if (!accountInfo.value) {
      throw new Error(`No account found for mint: ${mintAddress}`);
    }

    const parsed = accountInfo.value.data as ParsedAccountData;

    if (parsed.program !== "spl-token" && parsed.program !== "spl-token-2022") {
      throw new Error(`Account ${mintAddress} is not an SPL token mint`);
    }

    const mintInfo = parsed.parsed?.info as Record<string, unknown> | undefined;
    if (!mintInfo) {
      throw new Error(`Could not parse mint info for ${mintAddress}`);
    }

    const metadataProgramId = new PublicKey(
      "metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s"
    );

    const [metadataPda] = PublicKey.findProgramAddressSync(
      [
        Buffer.from("metadata"),
        metadataProgramId.toBuffer(),
        pubkey.toBuffer(),
      ],
      metadataProgramId
    );

    const metadataAccount =
      await this.connection.getAccountInfo(metadataPda);

    if (!metadataAccount) {
      throw new Error(
        `No Metaplex metadata found for mint: ${mintAddress}. This may not be an NFT.`
      );
    }

    const data = metadataAccount.data;
    let offset = 1 + 32 + 32;

    const nameLen = data.readUInt32LE(offset);
    offset += 4;
    const name = data
      .slice(offset, offset + nameLen)
      .toString("utf8")
      .replace(/\0/g, "")
      .trim();
    offset += nameLen;

    const symbolLen = data.readUInt32LE(offset);
    offset += 4;
    const symbol = data
      .slice(offset, offset + symbolLen)
      .toString("utf8")
      .replace(/\0/g, "")
      .trim();
    offset += symbolLen;

    const uriLen = data.readUInt32LE(offset);
    offset += 4;
    const uri = data
      .slice(offset, offset + uriLen)
      .toString("utf8")
      .replace(/\0/g, "")
      .trim();

    let offChain: Record<string, unknown> = {};
    if (uri) {
      try {
        const response = await axios.get<Record<string, unknown>>(uri, {
          timeout: 10000,
        });
        offChain = response.data;
      } catch {
        // URI fetch failed — return on-chain data only
      }
    }

    return {
      mint: mintAddress,
      name: (offChain.name as string) ?? name,
      symbol: (offChain.symbol as string) ?? symbol,
      description: (offChain.description as string) ?? "",
      image: (offChain.image as string) ?? "",
      animation_url: offChain.animation_url as string | undefined,
      external_url: offChain.external_url as string | undefined,
      attributes: offChain.attributes as
        | Array<{ trait_type: string; value: string | number }>
        | undefined,
      properties: offChain.properties as Record<string, unknown> | undefined,
      uri,
      raw: offChain,
    };
  }

  async getCurrentSlot(): Promise<{ slot: number; blockHeight: number }> {
    const [slot, blockHeight] = await Promise.all([
      this.connection.getSlot(),
      this.connection.getBlockHeight(),
    ]);
    return { slot, blockHeight };
  }
}
