# Coinbase Commerce
## 6. Supported Assets & Networks

A key reason customers love crypto checkout is choice: they can pay with the asset and network they already hold, while you receive a single, stable settlement currency. This chapter explains **what customers can pay with**, **what you receive**, and how the **Onchain Payment Protocol** broadened that range.

### Settlement vs payment

There are two distinct currency concepts:

- **Payment asset/network** — what the *customer* sends (BTC, ETH, USDC on Base, etc.).
- **Settlement currency** — what *you* receive, typically **USDC**.

Coinbase Commerce converts the payment asset into your settlement currency, so you are insulated from volatility and from the operational burden of holding many tokens.

### Supported payment assets

Under the **legacy multi-asset** model, Commerce supported a curated set of around 13 assets. Common ones include:

| Asset | Symbol | Notes |
|-------|--------|-------|
| Bitcoin | BTC | Native Bitcoin network |
| Ethereum | ETH | Native ETH |
| USD Coin | USDC | Dollar-pegged stablecoin |
| DAI | DAI | Decentralized stablecoin |
| Litecoin | LTC | Fast, low-fee chain |
| Bitcoin Cash | BCH | |
| Dogecoin | DOGE | |
| Shiba Inu | SHIB | ERC-20 |

Under the modern **Onchain Payment Protocol**, the supported range expanded dramatically — from roughly 13 assets to **hundreds of input currencies** across multiple EVM networks, all converted to **USDC** at settlement.

### Supported networks

The onchain model operates across several EVM-compatible networks. The flagship is **Base**, Coinbase's Ethereum Layer 2:

| Network | Role | Characteristics |
|---------|------|-----------------|
| **Base** | Primary L2 | Sub-second to ~2s settlement, fees often under $0.01 |
| **Ethereum** | L1 | Highest security; higher gas fees |
| **Polygon** | Sidechain/L2 | Low fees, fast |
| **Solana** | High-throughput L1 | Fast, low fees (for supported assets) |

USDC itself is native on roughly ten blockchains (Base, Ethereum, Solana, Avalanche, Polygon, Arbitrum, and others), which is why USDC payments are so flexible.

### Why USDC settlement matters

Settling in **USDC** gives merchants:

- **Zero volatility** — USDC is redeemable 1:1 for USD.
- **Fast finality** — on Base, funds arrive in roughly two seconds.
- **Low cost** — a flat 1% Commerce fee plus tiny onchain network fees.
- **Clean accounting** — one currency on your books regardless of what customers paid with.

Example economics: a customer pays $100 in ETH; with USDC settlement you receive ~99 USDC after the 1% fee, with no exposure to ETH price movement.

### How asset selection appears to the customer

On the **hosted checkout**:

1. The customer connects a wallet (Coinbase Wallet, MetaMask, WalletConnect, or a Coinbase account).
2. The available assets/networks they can pay with are shown.
3. They confirm the onchain transaction.
4. Coinbase detects the payment and converts it to your settlement currency.

You do not configure per-charge asset lists in normal usage — the protocol and the customer's wallet drive the available options. You configure your **settlement currency** once, at the account level.

### Reading what was actually paid

After payment, the charge's `payments` array records the onchain details:

```json
"payments": [
  {
    "network": "base",
    "transaction_id": "0xabc123...",
    "status": "CONFIRMED",
    "value": {
      "local": { "amount": "100.00", "currency": "USD" },
      "crypto": { "amount": "0.031245", "currency": "ETH" }
    },
    "block": { "height": 18234567, "confirmations_accumulated": 12, "confirmations_required": 6 }
  }
],
"pricing": {
  "local": { "amount": "100.00", "currency": "USD" },
  "settlement": { "amount": "100.00", "currency": "USDC" }
}
```

Use `payments[].network` and `payments[].transaction_id` for an audit trail, but reconcile financially against **`pricing.settlement`**.

### Stablecoins vs volatile assets

| Aspect | Stablecoins (USDC, DAI) | Volatile assets (BTC, ETH) |
|--------|--------------------------|-----------------------------|
| Settlement amount | Essentially 1:1 to USD | Converted at time of payment |
| Confirmation speed | Near-instant on Base | Depends on native chain |
| Network fee | Often under $0.01 (Base) | Varies; can be higher on L1 |
| Volatility risk | None | Borne until conversion |

Encouraging customers toward **USDC on Base** generally yields the fastest, cheapest, most predictable experience for both sides.

### Practical guidance

- Set **settlement currency to USDC** unless you have a specific reason to hold another asset.
- Surface "Pay with USDC on Base" prominently if you want to optimize confirmation speed and fees.
- Store `network` and `transaction_id` from `payments[]` for support and accounting.
- Do not hard-code an assumption that the customer pays in a specific asset — they choose at checkout.

### Key Takeaways

- Customers can pay in many assets/networks; you receive a single **settlement currency**, typically **USDC**.
- The **legacy** model supported ~13 assets; the **Onchain Payment Protocol** expanded this to **hundreds** across EVM networks, all settling in USDC.
- **Base** is the flagship network — roughly two-second settlement and sub-cent fees.
- **USDC settlement** gives zero volatility, fast finality, low cost, and clean single-currency accounting.
- Reconcile money against **`pricing.settlement`**; use `payments[].network` and `transaction_id` for the audit trail.
