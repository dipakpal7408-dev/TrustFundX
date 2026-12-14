# TrustFundX — Software Requirements Specification (SRS)

> **Project:** TrustFundX — Decentralized Milestone-Based Crowdfunding Platform  
> **Type:** B.Tech CSE Academic Prototype (Testnet Only)  
> **Safety Notice:** ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional, non-functional, interface, and security requirements for **TrustFundX**, an Ethereum-based milestone-escrow crowdfunding dApp built with React, Vite, Solidity, Hardhat, and Ethers.js v6.

### 1.2 Scope
TrustFundX enables campaign creators to raise **test ETH** toward a goal and deadline, locks funds inside a smart contract escrow (`TrustFundX.sol`), enforces contribution-weighted (`1 wei = 1 vote`) contributor voting with a strict `> 50%` approval threshold before releasing funds, and provides 100% pull-based refunds when campaigns fail to meet their target.

### 1.3 User Roles (Actors)
- **Visitor / Guest:** Views home overview, explores campaigns, reads project documentation, customizes UI themes.
- **Campaign Creator:** Deploys campaigns (`createCampaign`), submits milestone spending requests (`requestMilestone`), and releases approved funds (`releaseFunds`). Barred from contributing to or voting on own campaigns.
- **Contributor (Voter):** Contributes test ETH (`contribute`), casts milestone votes (`voteOnMilestone`), and claims refunds (`claimRefund`) on failed campaigns.
- **Public Caller / Finalizer:** Any connected wallet able to trigger deterministic `finalizeMilestone()` transitions.

---

## 2. Functional Requirements

| ID | Requirement | Implementation Component |
| :--- | :--- | :--- |
| **FR-1** | **Wallet & Network Management:** Connect MetaMask via Ethers.js v6 `BrowserProvider`, detect account/chain switches, warn on disconnected/wrong network (`31337` / `11155111`), and preserve an isolated Phase 2 Demo Mode. | `WalletContext.jsx`, `Navbar.jsx`, `WalletBanner.jsx` |
| **FR-2** | **Campaign Creation:** Validate and submit title, description, category, optional image URL, funding goal, and future deadline. | `CreateCampaignPage.jsx`, `validators.js`, `TrustFundX.createCampaign()` |
| **FR-3** | **Campaign Discovery & Filtering:** Search by title/description/category/creator, filter by escrow status tabs and category, sort by newest/deadline/funded/goal, and show segmented milestone bars. | `HomePage.jsx`, `ExplorePage.jsx`, `CampaignFilterBar.jsx`, `CampaignCard.jsx` |
| **FR-4** | **Testnet Contributions:** Contribute test ETH using `ethers.parseEther()`, update collected totals and contributor voting shares, block creator self-funding and post-deadline deposits. | `CampaignDetailsPage.jsx`, `TrustFundX.contribute()` |
| **FR-5** | **Milestone Requests:** Allow creator to submit at most 1 active milestone request after fundraising deadline passes with goal reached, bounded by unreserved available balance and `5m–30d` voting window (`3d` default). | `MilestonesPage.jsx`, `TrustFundX.requestMilestone()` |
| **FR-6** | **Milestone Voting & Finalization:** Allow eligible contributors to vote once (`FOR` / `AGAINST`), enforce `yesVotes * 2 > eligibleVotingBase` (exact 50% fails), and allow deterministic finalization. | `CampaignDetailsPage.jsx`, `MilestonesPage.jsx`, `TrustFundX.voteOnMilestone()`, `finalizeMilestone()` |
| **FR-7** | **Fund Release:** Allow creator to withdraw exact approved milestone amount via `releaseFunds()`, updating `totalReleased` and `reservedAmount`. | `CampaignDetailsPage.jsx`, `MilestonesPage.jsx`, `TrustFundX.releaseFunds()` |
| **FR-8** | **Pull-Based Refunds:** Enable contributors on failed campaigns (`block.timestamp > deadline && amountCollected < goal`) to claim 100% refunds while blocking duplicates. | `CampaignDetailsPage.jsx`, `TrustFundX.claimRefund()` |
| **FR-9** | **Dashboard & User Profile:** Aggregate live contract metrics (or labeled demo stats in Demo Mode), created/supported campaigns, voting history, and event transaction logs. | `DashboardPage.jsx`, `ProfilePage.jsx` |
| **FR-10** | **Theme Customization:** Provide 6 presets (`Dark Premium` Black & Gold default, `Clean Light`, `Modern Blue`, `Royal Purple`, `Emerald`, `System Default`), live preview, custom primary/secondary pickers, reset, and `localStorage` persistence. | `ThemeContext.jsx`, `ThemeSettingsPage.jsx`, `themes.css` |
| **FR-11** | **Academic Disclaimers & Info:** Render the 28px academic testnet warning banner globally, inline warnings on contribution/footer sections, and document architecture, limitations, and India legal research on About page. | `WarningBanner.jsx`, `Footer.jsx`, `AboutPage.jsx` |

---

## 3. Non-Functional Requirements

- **NFR-1 — Security:** OpenZeppelin `ReentrancyGuard`, Checks-Effects-Interactions (CEI), pull-payment pattern, exact integer multiplication avoiding rounding exploits, strict input length checks, `receive()`/`fallback()` rejection, and zero secrets in frontend/repository.
- **NFR-2 — Data Honesty:** Web3 Mode reads directly from `TrustFundX.sol` and never silently falls back to simulated data on failure; transactions show pending state until receipt confirmation.
- **NFR-3 — Usability & Accessibility:** Responsive CSS grid across desktop, tablet, and mobile; accessible contrast across all 6 themes (dynamic button text contrast calculation); copy-to-clipboard feedback.
- **NFR-4 — Deployment Compatibility:** Static Vite build (`base: './'`) with `HashRouter` for zero-404 hosting on GitHub Pages without any backend server.
- **NFR-5 — Maintainability:** Modular separation across `contracts/`, `test/`, `scripts/`, `frontend/src/services/`, `context/`, `components/`, and `pages/`.

---

## 4. Software & Hardware Requirements

### Software Requirements
- **OS:** Windows 10/11, macOS, or Linux
- **Runtime:** Node.js (tested on `v26.15.0`) & npm (`11.21.3`)
- **Frontend Stack:** React `^19.3.1`, Vite `^8.4.3`, `react-router-dom`, `ethers` v6 (`^6.17.0`), `oxlint`
- **Blockchain Toolchain:** Hardhat `^2.22.19`, `@nomicfoundation/hardhat-toolbox` `^5.0.0`, Solidity `0.8.24`, `@openzeppelin/contracts` `^5.1.0`, `dotenv`
- **Browser & Wallet:** Chromium/Firefox browser with MetaMask extension
- **Version Control & Hosting:** Git (`2.53.0`) + GitHub Pages (GitHub Actions)

### Hardware Requirements (Minimum Academic Setup)
- **Processor:** Dual-core x64 CPU (Intel i3 / Ryzen 3 or higher)
- **RAM:** 4 GB minimum (8 GB recommended for running Vite + Hardhat node + browser)
- **Storage:** 1 GB free disk space (`node_modules`, compiler cache, build output)
- **Network:** Broadband internet for npm install, Sepolia RPC (when testing public testnet), and GitHub Pages deployment
