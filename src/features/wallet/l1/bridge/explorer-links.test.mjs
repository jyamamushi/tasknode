import assert from 'node:assert/strict';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

// Render the wallet components' actual links without a browser, RPC or wallet.
const server = await createServer({
  root: fileURLToPath(new URL('../../../../../', import.meta.url)),
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, ws: false },
  oxc: { jsx: { runtime: 'automatic' } },
});
after(() => server.close());
const { Track } = await server.ssrLoadModule('/src/features/wallet/l1/bridge/index.jsx');
const { WithdrawalTransactions } = await server.ssrLoadModule('/src/features/wallet/l1/bridge/Withdraw.jsx');

const sourceDeposit = `0x${'12'.repeat(32)}`;
const destinationReceipt = 'ab'.repeat(48);
const sourceBurn = '34'.repeat(48);
const destinationPayout = `0x${'cD'.repeat(32)}`;
const hrefs = (html) => Array.from(html.matchAll(/<a [^>]*href="([^"]+)"/g), (match) => match[1]);

function depositLinks({ chainId = 'postfiat-wan-devnet-2', receipt = destinationReceipt } = {}) {
  const view = {
    pending: { tx: sourceDeposit, route: { report: { chain_id: chainId } } },
    result: { receipt, balancePending: true },
  };
  return hrefs(renderToStaticMarkup(createElement(Track, { view, client: { address: 'synthetic-wallet' } })));
}

function withdrawalLinks(job) {
  return hrefs(renderToStaticMarkup(createElement(WithdrawalTransactions, { burn: sourceBurn, job })));
}

test('deposit credit links to the Post Fiat explorer with the full destination transaction ID', () => {
  assert.deepEqual(depositLinks(), [`https://postfiat.org/explorer/#/tx/${destinationReceipt}`]);
});

test('deposit credit does not link a source-chain hash or an unrecognized destination', () => {
  assert.deepEqual(depositLinks({ receipt: sourceDeposit }), []);
  assert.deepEqual(depositLinks({ chainId: 'unknown-chain' }), []);
});

test('withdrawal payout links to Ethereum with its exact ID, not the Post Fiat burn ID', () => {
  assert.deepEqual(withdrawalLinks({ ethereum_tx: destinationPayout }), [`https://etherscan.io/tx/${destinationPayout}`]);
});

test('withdrawal omits a link until a valid destination payout hash is available', () => {
  assert.deepEqual(withdrawalLinks(null), []);
  assert.deepEqual(withdrawalLinks({ ethereum_tx: sourceBurn }), []);
});
