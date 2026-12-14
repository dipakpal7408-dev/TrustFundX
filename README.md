# TrustFundX — Decentralized Milestone-Based Crowdfunding Platform

> **ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.**

TrustFundX is a B.Tech CSE blockchain mini-project implementing transparent milestone-based crowdfunding on Ethereum. Contributed test ETH is held in a Solidity smart contract escrow (`TrustFundX.sol`) and unlocked only when contributors approve milestone spending requests by **strictly greater than 50%** (`yesVotes * 2 > eligibleVotingBase`) of all eligible funds. Campaigns missing their funding goal by the deadline unlock 100% pull-based refunds.

---

## Key Features

- **Smart Contract Escrow (`TrustFundX.sol`):** Holds funds on-chain using OpenZeppelin `ReentrancyGuard`, Checks-Effects-Interactions, and `reservedAmount` over-commitment protection.
- **Strict >50% Contribution-Weighted Governance (`1 wei = 1 vote`):** Exact integer math (`yesVotes * 2 > eligibleVotingBase`) guarantees exact 50.00% splits fail; weights freeze permanently once the fundraising deadline passes.
- **Conflict-of-Interest & Spam Controls:** Creators cannot contribute to or vote on their own campaigns, max 1 pending milestone per campaign, and no campaign cancellation function.
- **100% Pull-Based Refunds:** Failed campaigns enable independent per-wallet refund claims with zero platform fees.
- **Dual-Mode React + Vite Frontend:** Live MetaMask + Ethers.js v6 integration (`Hardhat Local 31337` / `Sepolia 11155111`) alongside an isolated **Demo Preview Mode**.
- **6 Customizable UI Themes:** Dark Premium (Black & Gold default), Clean Light, Modern Blue, Royal Purple, Emerald, and System Default with live preview, custom accent pickers, and `localStorage` persistence.

---

## Technology Stack

- **Frontend:** React 19, Vite 8, `react-router-dom` (`HashRouter`), HTML5, CSS3 variables, `oxlint`
- **Web3:** Ethers.js v6 (`BrowserProvider`, `JsonRpcProvider`, `Contract`), MetaMask (`window.ethereum`)
- **Smart Contract:** Solidity `0.8.24`, Hardhat `2.22.19`, `@nomicfoundation/hardhat-toolbox`, `@openzeppelin/contracts` `5.1.0`, `dotenv`
- **Static Hosting:** GitHub Pages (with GitHub Actions)

---

## Folder Structure

```text
TrustFundX/
├── contracts/
│   ├── TrustFundX.sol                 # Core milestone escrow smart contract
│   └── mocks/TestReceivers.sol        # Test-only reentrancy/revert helpers
├── scripts/
│   └── deploy.js                      # Deploys TrustFundX & writes ABI/address to frontend
├── test/
│   └── TrustFundX.test.js             # 26 automated Hardhat/Chai contract tests
├── frontend/
│   ├── src/
│   │   ├── components/                # Reusable UI, navigation, safety banners, cards
│   │   ├── config/                    # contractArtifact.json, networks.js, themes.js
│   │   ├── context/                   # ThemeContext, WalletContext, CampaignContext
│   │   ├── data/                      # Phase 2 isolated demo seed dataset
│   │   ├── pages/                     # Home, Dashboard, Explore, Create, Details, Milestones, Profile, Themes, About
│   │   ├── services/                  # web3ContractService.js, web3ReadService.js, contractService.js
│   │   ├── styles/                    # themes.css, global.css
│   │   └── utils/                     # formatters.js, validators.js
│   ├── package.json
│   └── vite.config.js                 # Relative base ('./') for GitHub Pages
├── docs/                              # SRS, Architecture + 10 Diagrams, Business Rules, Testing, User Manual, Report, Viva
├── hardhat.config.js
├── package.json
├── .env.example
├── .gitignore
├── LICENSE
└── README.md
```

---

## Prerequisites

- **Node.js** (tested on `v26.15.0`) & **npm** (`11.21.3`)
- **Git** (`2.53.0`)
- **MetaMask** browser extension (for Web3 Mode)

*(Note for Windows PowerShell users with `Restricted` execution policy: use `npm.cmd` and `npx.cmd` instead of `npm` / `npx`.)*

---

## Installation & Local Development

### 1. Install Dependencies
```powershell
# Root Hardhat dependencies
npm.cmd install

# Frontend dependencies
Set-Location frontend
npm.cmd install
Set-Location ..
```

### 2. Compile & Test Smart Contract
```powershell
npx.cmd hardhat compile
npx.cmd hardhat test
```
Verified output: **26 passing, 0 failing**.

### 3. Run Local Blockchain & Deploy Contract
```powershell
# Terminal 1 (Root): Start local Hardhat node (Chain ID 31337, RPC http://127.0.0.1:8545)
npx.cmd hardhat node

# Terminal 2 (Root): Deploy TrustFundX.sol and export ABI + address to frontend/src/config/contractArtifact.json
npx.cmd hardhat run scripts/deploy.js --network localhost
```

### 4. Start Frontend & Connect MetaMask
```powershell
Set-Location frontend
npm.cmd run dev
```
1. Open the local Vite URL in your browser.
2. Click **Connect MetaMask** (or use **Demo Preview** inside the bottom-right pill without MetaMask).
3. In MetaMask, use **Add / Switch Hardhat (31337)** (`http://127.0.0.1:8545`, Chain ID `31337`, Currency `ETH`).
4. For local test accounts only, import disposable local accounts printed in the `hardhat node` terminal. **Never share or commit private keys.**

---

## Frontend Lint & Production Build

```powershell
Set-Location frontend
npm.cmd run lint
npm.cmd run build
```

---

## GitHub Pages Deployment (Frontend Only)

GitHub Pages hosts **only the static React/Vite frontend** (`frontend/dist`); it does not run a blockchain node, backend server, or database.
- `vite.config.js` sets `base: './'` and `App.jsx` uses `HashRouter` so routes and page refreshes load without 404 errors on `/TrustFundX/`.
- Smart contracts must be deployed separately (e.g., to Sepolia using environment secrets in `.env` from `.env.example`, never committed to Git).
- Automated GitHub Actions deployment workflow (`.github/workflows/deploy-pages.yml`) is scheduled for **Phase 8**.

---

## Five-Member B.Tech CSE Team Responsibility Matrix

| Role | Ownership | Deliverables |
| :--- | :--- | :--- |
| **1. Blockchain & Smart Contract Developer** | Solidity contract, security patterns, Hardhat tests | `TrustFundX.sol`, `deploy.js`, `TrustFundX.test.js` |
| **2. Frontend / UI Developer** | Responsive React pages, reusable components, 6 themes | All 9 pages, `themes.css`, `global.css`, `ThemeContext` |
| **3. Web3 Integration Specialist** | MetaMask, Ethers.js v6, tx lifecycle, GitHub Pages CI/CD | `WalletContext`, `web3ContractService.js`, `deploy-pages.yml` |
| **4. Documentation & Architecture Lead** | SRS, UML/DFD/ER diagrams, India legal research, report | `SRS.md`, `Architecture.md`, `India-Legal-Research.md`, `Project-Report.md` |
| **5. Testing & Presentation Lead** | Test plan, edge-case validation, manual, PPT & viva | `Testing.md`, `User-Manual.md`, `PPT-And-Viva.md` |

---

## Documentation Index

- [Software Requirements Specification (SRS)](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/SRS.md)
- [System Architecture & 10 Diagrams](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Architecture.md)
- [Approved Business Rules](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Business-Rules.md)
- [Testing & Verification Report](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Testing.md)
- [User Manual](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/User-Manual.md)
- [India Legal & Regulatory Research](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/India-Legal-Research.md)
- [B.Tech CSE Project Report (27 Sections)](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Project-Report.md)
- [PPT Outline, Live Demo Script & 55 Viva Q&As](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/PPT-And-Viva.md)

---

## Limitations & Disclaimer

- Automated tests verify contract behavior on local EVM and are **not** equivalent to a professional third-party security audit.
- Testnet-only academic project (`ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE`).
- Not legally approved, licensed, or production-ready for real-world public fundraising.
