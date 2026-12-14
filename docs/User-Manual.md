# TrustFundX — User Manual

> **Safety Warning:** ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.  
> **CRITICAL SECURITY RULE:** **NEVER** share your MetaMask Secret Recovery Phrase (seed phrase) or real-wallet private keys with anyone or paste them into any website or GitHub repository.

---

## 1. Installing & Setting Up MetaMask

1. Install the official **MetaMask** browser extension from https://metamask.io/download/ in Chrome, Edge, Brave, or Firefox.
2. Create a **dedicated test wallet** (do NOT import wallets holding real cryptocurrency).
3. Securely back up your test recovery phrase locally — never share it.

---

## 2. Running TrustFundX Locally (Windows PowerShell)

1. **Terminal 1 (Project Root) — Start Local Blockchain:**
   ```powershell
   npx.cmd hardhat node
   ```
2. **Terminal 2 (Project Root) — Deploy `TrustFundX.sol`:**
   ```powershell
   npx.cmd hardhat run scripts/deploy.js --network localhost
   ```
   *(This saves the deployed contract address and ABI automatically into `frontend/src/config/contractArtifact.json`.)*
3. **Terminal 2 (`frontend/`) — Start Web App:**
   ```powershell
   Set-Location frontend
   npm.cmd run dev
   ```
4. Open the local Vite URL printed in the terminal (typically `http://localhost:5173`).

---

## 3. Connecting MetaMask to Hardhat Localhost (`31337`)

1. Click **Connect MetaMask** in the top navigation bar (or open the bottom-right **Controls** pill).
2. Click **Add / Switch Hardhat (31337) in MetaMask**, or add manually in MetaMask → *Settings → Networks → Add a network manually*:
   - **Network Name:** `Hardhat Localhost (31337)`
   - **New RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
3. For local academic testing, import 2–3 local disposable test accounts printed in your `npx.cmd hardhat node` terminal (one for Creator, two for Contributors). *(Use these local disposable accounts ONLY on `localhost:8545`.)*
4. **Demo Preview Option:** Without MetaMask, click **Demo Preview** inside the bottom-right **Demo Controls** pill to test simulated campaigns and roles offline.

---

## 4. Step-by-Step Platform Workflows

### A. Create a Campaign (Creator Account)
1. Switch MetaMask to your **Creator** account and open **Create Campaign**.
2. Fill in Title, Description, Category, Funding Goal (e.g., `2` ETH), Deadline (use `5 mins (Demo)` for live testing), and optional HTTPS/IPFS image URL.
3. Click **Create Campaign On-Chain** and confirm the MetaMask popup.

### B. Contribute Test Funds (Contributor Accounts)
1. Switch MetaMask to a **non-creator** account (Rule #3 blocks creators from funding their own campaigns).
2. Open the campaign via **Explore** → **View Details**.
3. Enter a test ETH amount (e.g., `1.2` ETH), click **Contribute Test ETH On-Chain**, and confirm in MetaMask.

### C. Submit a Milestone Request (Creator Account)
1. Wait until the campaign deadline passes and `amountCollected >= goal`.
2. Switch to the **Creator** account and open **Milestones**.
3. Select the funded campaign, enter Milestone Title, Justification, Requested Amount (`<= Available Balance`), and Voting Window (`Demo (5 mins)` or `3 Days`), then click **Submit Milestone Request On-Chain**.

### D. Vote & Finalize Milestone (Contributor Accounts)
1. Switch to a **Contributor** account and open **Campaign Details** or **Milestones**.
2. Click **Vote For (Yes)** or **Vote Against (No)** (weight equals contributed ETH; 1 vote per wallet per milestone).
3. Once strictly `> 50%` Yes (or `>= 50%` No, or voting deadline passes), any connected wallet can click **Finalize Result** to mark the milestone **Approved** or **Rejected**. *(Exact 50.00% approval fails after the voting deadline.)*

### E. Release Approved Funds (Creator Account)
1. After a milestone status becomes **Approved**, switch to the **Creator** account.
2. Click **Release X tETH** and confirm in MetaMask to transfer the approved funds from contract escrow to the creator wallet.

### F. Claim 100% Refund (Failed Campaign Only)
1. On a campaign whose deadline passed with `amountCollected < goal`, switch to a **Contributor** account.
2. Open **Campaign Details** and click **Claim X tETH Refund** in the red Refund panel to withdraw 100% of contributed test ETH.

### G. Customize Themes
1. Open **Themes** in the navbar.
2. Preview any of the 6 presets (**Dark Premium [Default]**, **Clean Light**, **Modern Blue**, **Royal Purple**, **Emerald**, **System Default**) or pick custom accent colors. Preferences save automatically in `localStorage`.
