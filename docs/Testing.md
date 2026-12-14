# TrustFundX — Testing & Verification Report

> **Important Disclaimer:** Automated Hardhat unit tests and local RPC integration checks verify functional logic and targeted attack cases on a local EVM. They are **not** equivalent to a professional third-party security audit.

---

## 1. Automated Smart Contract Tests (`test/TrustFundX.test.js`)

### Test Commands
```powershell
npx.cmd hardhat compile
npx.cmd hardhat test
```

*(On Windows PowerShell where execution policy blocks `.ps1` wrappers, invoke `npx.cmd` / `npm.cmd`.)*

### Test Coverage Matrix & Actual Executed Results

Executed on Hardhat local EVM (`Chain ID 31337`): **26 passing, 0 failing** (`1s`–`2s`).

| Suite / Category | Test Cases Executed | Expected & Observed Result |
| :--- | :--- | :--- |
| **Campaign Creation & Validation** | Valid creation (`CampaignCreated`), empty/oversized title/desc/category/URL, zero goal, past/current deadline, absence of `cancelCampaign` on ABI, invalid ID `CampaignDoesNotExist` | **5/5 Passed** |
| **Contributions & Boundaries** | Single & multi-deposit aggregation without duplicate `contributorCount`, zero-ETH rejection, creator self-contribution rejection (`CreatorCannotContribute`), exact `deadline` success vs `deadline + 1` rejection (`CampaignDeadlinePassed`), `receive`/`fallback` direct ETH rejection (`DirectEthNotAllowed`) | **5/5 Passed** |
| **Milestones & Bounds** | Pre-deadline milestone block (`CampaignStillInFundingPeriod`), failed campaign & non-creator blocks, voting duration `<5m` / `>30d` rejections + `0 => 3 days` default + exact `5m`/`30d` acceptance, zero/over-balance rejection & 1 pending milestone cap (`PendingMilestoneAlreadyExists`) | **4/4 Passed** |
| **Voting & Strict >50% Math** | Post-deadline weighted voting (`1 wei = 1 vote`), creator/non-backer/duplicate rejections, post-voting-deadline & post-finalization rejections, **exact 50% YES (`1/2 ETH`) rejected**, low-turnout 20% YES (100% of cast votes) rejected against all-eligible base, **odd-wei precision (`50/101` fails, `51/101` passes)** + early mathematical rejection | **5/5 Passed** |
| **Fund Release & `reservedAmount`** | Non-creator & unapproved rejections, exact creator ETH payout (`FundsReleased`), duplicate release block, `reservedAmount` prevents over-committing Milestone #2 while Milestone #1 is `Approved` but unreleased | **2/2 Passed** |
| **Pull-Based 100% Refunds** | Active & funded campaign refund blocks, 100% multi-deposit refunds (`RefundClaimed`), duplicate refund & non-backer blocks | **2/2 Passed** |
| **Security & Isolation** | `ReentrantAttacker` blocked on `releaseFunds` & `claimRefund` (`ReentrancyGuard` + CEI), `RejectingEthReceiver` reverts `EthTransferFailed` without corrupting `reservedAmount` / `refundClaimed` / other campaigns' balances | **3/3 Passed** |

---

## 2. Live Local Hardhat RPC Integration Verification (Phase 6)

Against the locally deployed contract on `http://127.0.0.1:8545` (`0x5FbDB2315678afecb367f032d93F642f64180aa3`, wrapped in `evm_snapshot` / `evm_revert`):

1. Verified `createCampaign()` → `contribute()` (`1.2 ETH` + `0.8 ETH`) → deadline advance → `requestMilestone(1.2 ETH)` → `voteOnMilestone(true)` → `finalizeMilestone()` → checked `reservedAmount == 1.2` and `getAvailableBalance == 0.8`.
2. Verified `releaseFunds()` → checked `totalReleased == 1.2`, `reservedAmount == 0.0`, `MilestoneStatus == 3 (Released)`, and `FundsReleased` event count `1`.
3. Verified failed Campaign #2 → `claimRefund()` → checked `refundClaimed == true`.

---

## 3. Frontend Lint & Production Build Verification

Commands run in `frontend/`:
```powershell
npm.cmd run lint
npm.cmd run build
```

- **`oxlint` (`npm.cmd run lint`):** **0 errors** across 33 files (3 benign Fast Refresh warnings in `ThemeContext.jsx`, `WalletContext.jsx`, `CampaignContext.jsx` for exporting `use*` hooks alongside providers).
- **`vite build` (`npm.cmd run build`):** **Succeeded** (`202 modules transformed`, `dist/index.html` `0.51 kB`, `dist/assets/index-C24t_mw9.css` `17.38 kB`, `dist/assets/index-DLYJNsKP.js` `667.85 kB` in `1.71s`).

---

## 4. Live GitHub Pages Deployment Verification (Phase 8)

- **Deployed URL:** https://dipakpal7408-dev.github.io/TrustFundX/
- **Workflow Run:** `Deploy TrustFundX Frontend to GitHub Pages` (`completed / success` on `main`)
- **Verified Browser Checks:**
  - Home (`#/`), `#/dashboard`, `#/explore`, `#/create`, `#/campaign/1`, `#/milestones`, `#/profile`, `#/themes`, and `#/about` all rendered cleanly (`HTTP 200`, 0 console errors, 0 failed JS/CSS/favicon asset requests).
  - Full page reload on `#/campaign/1` returned `200 OK` without 404 errors.
  - Confirmed Dark Premium Black & Gold default theme (`data-theme="dark-premium"`), all 6 theme presets, Demo Controls panel, and clear `Wallet Notice` when MetaMask is absent.

---

## 5. Remaining Manual / Optional Tests

- Interactive browser testing of MetaMask transaction popups against a local Hardhat node (`http://127.0.0.1:8545`, Chain ID `31337`) or Sepolia testnet must be run in a browser with MetaMask installed.
- Optional public Sepolia contract deployment (`npx.cmd hardhat run scripts/deploy.js --network sepolia`) can be performed anytime by configuring a burner `.env` locally and setting GitHub repo variable `VITE_CONTRACT_ADDRESS`.
