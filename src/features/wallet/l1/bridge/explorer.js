import { ETH_MAINNET_CHAIN_ID } from "./evm.js";

const explorers = new Map([
  ["postfiat-wan-devnet-2", { base: "https://postfiat.org/explorer/#/tx/", id: /^[0-9a-f]{96}$/ }],
  [ETH_MAINNET_CHAIN_ID, { base: "https://etherscan.io/tx/", id: /^0x[0-9a-fA-F]{64}$/ }],
]);

export function bridgeExplorerUrl(chainId, txId) {
  const explorer = explorers.get(chainId);
  return typeof txId === "string" && explorer?.id.test(txId) ? `${explorer.base}${txId}` : null;
}
