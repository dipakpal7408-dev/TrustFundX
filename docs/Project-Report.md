# TrustFundX — B.Tech CSE Mini-Project Report

---

## 1. Cover Page (Template)

**TITLE:** TrustFundX — Decentralized Milestone-Based Crowdfunding Platform  
**DEGREE:** Bachelor of Technology (B.Tech) in Computer Science & Engineering  
**PROJECT TYPE:** Academic Blockchain Mini-Project (Testnet Prototype Only)  
**SUBMITTED BY:**  
- `[Member 1 Name]` (`[Roll Number]`) — Blockchain & Smart Contract Developer  
- `[Member 2 Name]` (`[Roll Number]`) — Frontend / UI Developer  
- `[Member 3 Name]` (`[Roll Number]`) — Web3 Integration Specialist  
- `[Member 4 Name]` (`[Roll Number]`) — Documentation & Architecture Lead  
- `[Member 5 Name]` (`[Roll Number]`) — Testing & Presentation Lead  

**GUIDED BY:** `[Faculty Guide Name, Designation, Department of CSE]`  
**INSTITUTION:** `[College / University Name]`  
**ACADEMIC YEAR:** `[2026–2027]`

---

## 2. Certificate (Template)

> This is to certify that the mini-project report entitled **"TrustFundX — Decentralized Milestone-Based Crowdfunding Platform"** submitted by `[Member 1–5 Names / Roll Numbers]` in partial fulfillment of the requirements for the award of the degree of **Bachelor of Technology in Computer Science & Engineering** is a record of bona fide academic work carried out under our supervision during `[Academic Year]`.
>
> **Project Guide:** `_____________________` &nbsp;&nbsp;&nbsp; **Head of Department (CSE):** `_____________________`

---

## 3. Declaration

We hereby declare that the project work entitled **"TrustFundX — Decentralized Milestone-Based Crowdfunding Platform"** is our original academic prototype developed for educational demonstration using local/testnet Ethereum tooling only, with no real-money transactions or commercial deployment. All references and open-source libraries used are duly acknowledged.

---

## 4. Acknowledgement

We express our sincere gratitude to `[Faculty Guide Name]`, `[HoD Name]`, and the Department of Computer Science & Engineering for their continuous guidance, and to the open-source communities maintaining React, Vite, Hardhat, OpenZeppelin, and Ethers.js.

---

## 5. Abstract

Traditional crowdfunding systems lack verifiable post-funding accountability: once a target is reached, funds are typically disbursed without enforceable contributor approval over how money is spent. **TrustFundX** addresses this trust gap using an Ethereum smart contract (`TrustFundX.sol`) acting as a transparent milestone escrow. Contributors pledge test ETH before a campaign deadline; if the goal is missed, backers independently claim 100% pull-based refunds. If the goal is met by the deadline, eligible contribution weights freeze (`1 wei = 1 vote`), and the creator may submit only one milestone spending request at a time within the unreserved available balance. Funds unlock solely when approval is **strictly greater than 50%** of all eligible campaign funds (`yesVotes * 2 > eligibleVotingBase`), ensuring exact 50% ties fail. A responsive React 19 + Vite frontend with 6 customizable themes integrates with MetaMask via Ethers.js v6 and builds statically for GitHub Pages.

---

## 6. Table of Contents

1. Cover Page · 2. Certificate · 3. Declaration · 4. Acknowledgement · 5. Abstract · 6. Table of Contents · 7. Introduction · 8. Problem Statement · 9. Objectives · 10. Existing System · 11. Proposed System · 12. Feasibility Study · 13. Requirement Analysis · 14. Software & Hardware Requirements · 15. Technology Stack · 16. System Architecture · 17. UML Diagrams · 18. ER / Data Model · 19. Smart Contract Design · 20. Frontend Design · 21. Implementation · 22. Testing · 23. Results & Screenshots · 24. Limitations · 25. Future Scope · 26. Conclusion · 27. References

---

## 7. Introduction

Crowdfunding enables innovators, students, and community builders to pool capital from distributed backers. However, centralized intermediaries control custody, dispute handling, and fund payouts off-chain. Blockchain smart contracts provide deterministic, publicly auditable rules that automatically lock funds, enforce contributor governance votes, and execute refunds without manual platform intervention.

---

## 8. Problem Statement

Conventional crowdfunding systems present three core limitations:
1. **Post-Funding Opaqueness:** Backers lack enforceable control over how raised capital is disbursed after a campaign meets its target.
2. **Centralized Custody & Fees:** Intermediaries hold custody, enforce opaque dispute policies, and may charge platform fees.
3. **Weak Governance & Accountability:** Even where updates are posted, contributors cannot cryptographically block subsequent fund tranches when milestones stall.

---

## 9. Objectives

- Lock collected test ETH inside an auditable Solidity smart contract escrow (`TrustFundX.sol`).
- Enforce **strict `> 50%`** contribution-weighted milestone approval against the *entire* frozen eligible pool (`yesVotes * 2 > eligibleVotingBase`).
- Guarantee 100% pull-based refunds for failed campaigns (`block.timestamp > deadline && amountCollected < goal`).
- Prevent creator self-funding, creator voting, duplicate voting, multi-milestone over-commitment, and reentrancy attacks.
- Deliver a responsive, theme-customizable React + Vite dApp compatible with static GitHub Pages hosting.

---

## 10. Existing System

Centralized platforms (such as traditional Web2 crowdfunding sites) store campaign records in private databases and rely on payment processors. Once a campaign succeeds, the full sum is typically transferred to the creator's bank account. Contributors cannot vote to halt intermediate disbursements, and failed-project accountability relies on manual reporting or off-chain legal action.

---

## 11. Proposed System

TrustFundX replaces centralized custody with programmable Ethereum escrow:
- **Fundraising Phase:** Backers contribute test ETH until `campaign.deadline` (goal reached exactly at `deadline` succeeds).
- **Failed Outcome:** If `amountCollected < goal` after `deadline`, backers invoke `claimRefund()` for a 100% refund.
- **Milestone Execution Phase:** After `deadline` passes with `amountCollected >= goal`, weights freeze. The creator requests 1 milestone at a time (`5m–30d` window, `3d` default). Contributors vote (`1 wei = 1 vote`), and `finalizeMilestone()` enforces `yesVotes * 2 > amountCollected`. Approved milestones reserve funds (`reservedAmount`) for creator withdrawal via `releaseFunds()`.

---

## 12. Feasibility Study

- **Technical Feasibility:** Verified using Node.js (`v26.15.0`), React 19, Vite 8, Hardhat (`2.22.19`), Solidity (`0.8.24`), OpenZeppelin (`5.1.0`), and Ethers.js (`6.17.0`).
- **Economic Feasibility:** Open-source toolchain with zero licensing cost; local Hardhat (`31337`), Sepolia testnet, and GitHub Pages require zero paid infrastructure.
- **Operational Feasibility:** Dual-mode UI supports both live MetaMask Web3 execution and an isolated Phase 2 Demo Preview for classroom walkthroughs without external dependencies.

---

## 13. Requirement Analysis

Full functional (`FR-1` to `FR-11`) and non-functional (`NFR-1` to `NFR-5`) requirements are detailed in [SRS.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/SRS.md), and all 12 approved governance rules are specified in [Business-Rules.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Business-Rules.md).

---

## 14. Software and Hardware Requirements

- **Software:** Windows 10/11 (or Linux/macOS), Node.js `v26.15.0`, npm `11.21.3`, Git `2.53.0`, Hardhat `^2.22.19`, `@openzeppelin/contracts` `^5.1.0`, React `^19.3.1`, Vite `^8.4.3`, `ethers` v6, MetaMask browser extension, VS Code.
- **Hardware:** Dual-core CPU, 4 GB+ RAM (8 GB recommended), 1 GB disk space, internet connectivity.

---

## 15. Technology Stack

- **Frontend:** React 19, Vite, `react-router-dom` (`HashRouter`), HTML5, CSS3 custom variables (6 themes), `oxlint`.
- **Smart Contract:** Solidity `0.8.24`, OpenZeppelin `ReentrancyGuard`, Hardhat Toolbox (Ethers, Chai, Network Helpers).
- **Web3 Connectivity:** Ethers.js v6 (`BrowserProvider`, `JsonRpcProvider`, `Contract`, `Interface`, `parseEther`, `formatEther`) + MetaMask (`window.ethereum`).
- **Hosting Model:** GitHub Pages (static frontend via GitHub Actions); separate local Hardhat / Sepolia blockchain node.

---

## 16. System Architecture

TrustFundX uses a serverless Web3 architecture: **User → React + Vite (GitHub Pages) → `WalletContext` / `CampaignContext` → Ethers.js v6 (`web3ContractService`) → MetaMask → Ethereum EVM (`TrustFundX.sol`)**. No backend API or SQL database exists. Full architecture details are in [Architecture.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Architecture.md).

---

## 17. UML Diagrams

All 10 diagrams—System Architecture, Use Case, Blockchain Data Model, DFD Level 0, DFD Level 1, Activity, Sequence, Smart Contract Interaction, Campaign Lifecycle, and Milestone Voting Flowchart—are documented in Mermaid format in [Architecture.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Architecture.md).

---

## 18. ER / Data Model

Instead of normalized SQL tables with foreign-key joins, `TrustFundX.sol` stores `Campaign` and `Milestone` structs inside indexed `mapping` slots (`contributions`, `refundClaimed`, `hasVoted`, `voteChoice`) paired with 8 emitted event logs. See Diagram 3 in [Architecture.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Architecture.md) for the exact entity model and contrast analysis.

---

## 19. Smart Contract Design

Implemented in [contracts/TrustFundX.sol](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/contracts/TrustFundX.sol) (`524` lines):
- Inherits OpenZeppelin `ReentrancyGuard`.
- Implements Checks-Effects-Interactions (`releaseFunds` and `claimRefund`), `reservedAmount` over-commitment prevention, strict integer threshold `yesVotes * 2 > eligibleBase`, `receive()`/`fallback()` rejection, and zero cancellation functions.

---

## 20. Frontend Design

Implemented in `frontend/src/` across 9 pages (`Home`, `Dashboard`, `Explore`, `Create Campaign`, `Campaign Details`, `Milestones`, `Profile`, `Theme Settings`, `About`):
- Default **Dark Premium (Black & Gold)** theme plus 5 additional customizable presets (`Clean Light`, `Modern Blue`, `Royal Purple`, `Emerald`, `System Default`) persisted via `localStorage`.
- Segmented milestone progress indicators (green = released, amber = voting open, gray = locked), accurate overfunding percentages (`Goal Exceeded` badge), live countdowns (`Deadline Passed — Refundable`), copy-address feedback, and dual-mode Web3/Demo controls.

---

## 21. Implementation

- **Smart Contract & Scripts:** `contracts/TrustFundX.sol`, `contracts/mocks/TestReceivers.sol`, `scripts/deploy.js`, `hardhat.config.js`.
- **Automated Tests:** `test/TrustFundX.test.js` (26 unit & security edge-case tests).
- **Frontend Services:** `web3ContractService.js` (event indexing, custom error decoding, 7 live write workflows), `web3ReadService.js`, `contractService.js` (isolated Demo Mode simulator).

---

## 22. Testing

- **Smart Contract Suite (`npx.cmd hardhat test`):** **26 passing, 0 failing** (tested creation, validation, boundaries, `50%` failure, `50/101` vs `51/101` wei rounding, `reservedAmount` guard, reentrancy, failed ETH transfers, and 100% refunds).
- **Live RPC Integration Probe (`0x5FbDB2315678afecb367f032d93F642f64180aa3`):** Verified all 7 contract write operations + reads + events end-to-end on local Hardhat (`127.0.0.1:8545`).
- **Frontend Verification:** `npm.cmd run lint` (**0 errors**, 33 files) and `npm.cmd run build` (**202 modules built cleanly**).
- Full matrix documented in [Testing.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/Testing.md).

---

## 23. Results and Screenshots

*(Capture real screenshots after running locally or deploying in Phase 8 — do not fabricate placeholder images.)*
- `[Screenshot Placeholder 1: Home Page — Dark Premium Black & Gold Theme & 4-Step Escrow Workflow]`
- `[Screenshot Placeholder 2: Explore Campaigns — Status Tabs, Segmented Milestone Bars & Goal Exceeded Badge]`
- `[Screenshot Placeholder 3: Campaign Details — MetaMask Contribution & Strict >50% Milestone Voting]`
- `[Screenshot Placeholder 4: Failed Campaign — 100% Pull-Based Refund Claim]`
- `[Screenshot Placeholder 5: Theme Settings — 6 Presets & Live Contrast Preview]`
- `[Screenshot Placeholder 6: Hardhat Terminal Output — 26/26 Passing Tests & Contract Deployment]`

---

## 24. Limitations

1. **Academic Testnet Only:** Not audited by a third-party security firm and not approved for real-money fundraising.
2. **Whale Concentration:** Under `1 wei = 1 vote`, a single contributor supplying `> 50%` of funds can approve or block milestones.
3. **Post-Goal Stalling:** Refunds trigger when fundraising fails by deadline; recovery of unreleased funds if a funded creator abandons the project indefinitely is out of scope for v1.
4. **India Legal & Regulatory Constraints:** Public real-money deployment would require legal review under SEBI, Income Tax Act (VDA), PMLA/FIU-IND, RBI, and DPDP Act 2023 (see [India-Legal-Research.md](file:///c:/Users/ASUS/OneDrive/Desktop/TrustFundX/TrustFundX/docs/India-Legal-Research.md)).

---

## 25. Future Scope

- Optional inactivity timeout allowing proportional refunds if a creator submits zero milestones for an extended period.
- IPFS/Filecoin integration for immutable milestone expense invoices and proof-of-work attachments.
- Quadratic voting or identity-verified one-person-one-vote options to balance whale dominance.
- Subgraph/indexed backend caching for large-scale historical queries beyond small testnet event ranges.

---

## 26. Conclusion

**TrustFundX** successfully demonstrates how Ethereum smart contracts enforce programmable financial accountability in crowdfunding. Through strict `> 50%` contribution-weighted governance, frozen post-deadline voting weights, `reservedAmount` over-commitment protection, `ReentrancyGuard`-secured payouts and 100% pull-based refunds, and a theme-customizable React + Ethers.js v6 interface, the prototype fulfills all functional, security, and academic requirements on a testnet-only footprint.

---

## 27. References

1. Ethereum Foundation — Solidity Documentation (`https://docs.soliditylang.org/`)
2. OpenZeppelin Contracts v5 Security Documentation (`https://docs.openzeppelin.com/contracts/5.x/`)
3. Hardhat Ethereum Development Environment (`https://hardhat.org/docs`)
4. Ethers.js v6 Documentation (`https://docs.ethers.org/v6/`)
5. React & Vite Official Documentation (`https://react.dev/`, `https://vite.dev/`)
6. SEBI Consultation Paper on Crowdfunding in India (`https://www.sebi.gov.in/`)
7. Ministry of Finance / FIU-IND Notification S.O. 1072(E) under PMLA, 2002 (`https://fiuindia.gov.in/`)
8. MeitY — Digital Personal Data Protection Act, 2023 (`https://www.meity.gov.in/`)
9. Reserve Bank of India — Payment & Settlement Systems (`https://www.rbi.org.in/`)
