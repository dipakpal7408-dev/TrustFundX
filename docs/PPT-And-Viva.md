# TrustFundX — Presentation Deck Outline, Live Demo Script & Viva Q&A

> **Safety Warning:** ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.

---

## Part 1: 15-Slide Presentation (PPT) Outline

| Slide | Title | Key Points to Present |
| :--- | :--- | :--- |
| **1** | **Title Slide** | *TrustFundX — Decentralized Milestone-Based Crowdfunding Platform*; B.Tech CSE Mini Project; Academic Testnet Prototype (No Real Money) |
| **2** | **Team Introduction** | Five B.Tech CSE Roles (Smart Contract Dev, Frontend/UI Dev, Web3 Specialist, Documentation/Architecture Lead, Testing/Presentation Lead) |
| **3** | **Problem Statement** | Lack of spending accountability after traditional crowdfunding goals are met; opaque fee/refund handling |
| **4** | **Existing System & Limitations** | Centralized platforms (Kickstarter/GoFundMe style) release lump-sum funds with limited contributor control |
| **5** | **Proposed System (TrustFundX)** | Ethereum escrow smart contract + milestone-by-milestone voting (`yesVotes * 2 > eligibleVotingBase`) + 100% failed-goal pull refunds |
| **6** | **Project Objectives** | Transparent on-chain accounting, Sybil-resistant weighted voting, zero backend dependency, customizable UI themes |
| **7** | **System Architecture** | React + Vite (GitHub Pages) → Ethers.js v6 → MetaMask → Ethereum EVM (`TrustFundX.sol` + `ReentrancyGuard`) |
| **8** | **Technology Stack** | React 19, Vite, HashRouter, CSS Variables (6 Themes), Solidity `0.8.24`, Hardhat, OpenZeppelin `5.1.0`, Chai |
| **9** | **Working Process & Business Rules** | 12 Approved Rules (1 wei = 1 vote, creator barred, 1 pending milestone, frozen weights post-deadline, exact 50% fails) |
| **10** | **Smart Contract Design** | `createCampaign`, `contribute`, `requestMilestone`, `voteOnMilestone`, `finalizeMilestone`, `releaseFunds`, `claimRefund`, `reservedAmount` guard |
| **11** | **Blockchain Data Model** | Mappings & Structs (`Campaign`, `Milestone`, `contributions`, `hasVoted`, `refundClaimed`) vs. relational ER tables |
| **12** | **Frontend UI & Theme System** | 9 pages, segmented milestone progress bar (green/amber/gray), Dark Premium Black+Gold default + 6 themes |
| **13** | **Testing & Verification Results** | **26/26 Hardhat tests passing**, live RPC E2E check (`0x5FbDB...aa3`), `oxlint` 0 errors, `vite build` success |
| **14** | **Limitations & Future Scope** | Testnet-only, not third-party audited, single-whale >50% trade-off; Future: quadratic voting, IPFS proof receipts, inactivity refunds |
| **15** | **Conclusion & Q&A** | TrustFundX demonstrates verifiable programmable trust in decentralized crowdfunding; thank you & live demo transition |

---

## Part 2: Step-by-Step Live Demo Script (Local Hardhat / Testnet)

*(Use disposable local/testnet accounts only; never use real ETH.)*

1. **Open Application:** Launch frontend (`npm.cmd run dev` in `frontend/`) and verify the 28px academic testnet warning banner.
2. **Connect MetaMask:** Click **Connect MetaMask**, add/switch to **Hardhat Localhost (31337)** (`http://127.0.0.1:8545`), and confirm live contract read access (`campaignCount`).
3. **Create Campaign (Account #0 — Creator):** Go to **Create Campaign**, set Goal = `2` ETH, Deadline = `5 mins (Demo)`, submit and confirm MetaMask tx.
4. **Contribute Test Funds (Accounts #1 & #2):** Switch MetaMask to Account #1 (`1.0 ETH`) and Account #2 (`1.0 ETH`); contribute to Campaign #1. (Also optionally show Creator Account #0 trying to contribute → blocked by Rule #3!)
5. **Wait / Advance Past Deadline & Submit Milestone Request (Account #0):** Once deadline passes (`amountCollected >= goal`), submit Milestone #1 for `1.2 ETH` (`5 mins` window).
6. **Vote on Request (Account #1):** Switch to Account #1 (`1.0 ETH` = `50%`), vote **For (Yes)**.
7. **Demonstrate Strict >50% Approval Rule:**
   - Show that at `1.0 / 2.0 ETH` (`50.0%`), `finalizeMilestone` cannot approve early (`VotingStillOpen`) and fails at expiry (`yesVotes * 2 > eligibleBase` is false).
   - Switch to Account #2 (`1.0 ETH`) and vote **For (Yes)** (`2.0 / 2.0 ETH = 100% > 50%`) → click **Finalize Result** → **Approved**.
8. **Release Approved Funds (Account #0):** Switch back to Creator Account #0, click **Release 1.2 ETH**, confirm MetaMask tx, and verify creator balance increases & `reservedAmount` drops to `0`.
9. **Demonstrate Refund Workflow (Separate Failed Campaign):** Create Campaign #2 with Goal = `5` ETH, contribute `0.5` ETH from Account #1, wait past deadline (`0.5 < 5`), then click **Claim 0.5 tETH Refund** on Account #1 and verify 100% refund payout!

---

## Part 3: 55 Viva Questions & Answers

### Blockchain & Ethereum (Q1–Q10)
1. **What is a blockchain?** A distributed, append-only ledger of cryptographically linked blocks validated across nodes without a central authority.
2. **Why use Ethereum for TrustFundX?** Ethereum provides programmable EVM smart contracts, deterministic state transitions, public verifiability, and native ETH escrow.
3. **What is gas in Ethereum?** A unit measuring computational effort required to execute EVM opcodes; users pay `gasUsed * gasPrice` to prevent spam and compensate validators.
4. **What is the difference between Mainnet and Testnet (Sepolia / Hardhat)?** Mainnet uses real cryptocurrency with financial value; testnets and local Hardhat chains use valueless test ETH for development and academic testing.
5. **What is Chain ID 31337 vs. 11155111?** `31337` is Hardhat's local development blockchain ID; `11155111` is Ethereum's public Sepolia testnet ID.
6. **What is an EOA vs. a Contract Account?** Externally Owned Accounts (EOAs) are controlled by private keys (e.g., MetaMask users); Contract Accounts hold EVM bytecode and execute only when triggered by a transaction or call.
7. **What is `wei`?** The smallest indivisible unit of Ether: $1\text{ ETH} = 10^{18}\text{ wei}$. Using `wei` prevents floating-point rounding errors.
8. **What is a transaction receipt?** Proof returned after a transaction is mined into a block, containing status (`1` success / `0` revert), gas used, block number, and emitted event logs.
9. **Why does TrustFundX use `block.timestamp`?** Smart contracts must rely on deterministic EVM block timestamps rather than client browser clocks when enforcing fundraising and voting deadlines.
10. **Can blockchain data be deleted?** No; contract storage mutations write new states per block while past transactions and emitted events remain permanently traceable on-chain.

### Solidity & Smart Contracts (Q11–Q22)
11. **What is Solidity?** A statically typed, contract-oriented programming language compiled to EVM bytecode.
12. **Why `pragma solidity ^0.8.24`?** Solidity 0.8+ includes built-in checked integer arithmetic (automatic overflow/underflow revert) and supports modern custom errors.
13. **What are Custom Errors vs. `require` strings?** Custom errors (`error InvalidGoal();`) encode only a 4-byte selector instead of string text, significantly saving deployment and revert gas.
14. **Why does `TrustFundX.sol` emit 8 events?** Events (`CampaignCreated`, `ContributionReceived`, etc.) allow the frontend to index historical contributions, votes, releases, and refunds cleanly without storing massive dynamic arrays on-chain.
15. **What is `mapping` in Solidity?** A hash-table storage structure (`keccak256(key, slot)`) with $O(1)$ lookup, though keys cannot be iterated without tracking an explicit array.
16. **Why do `receive()` and `fallback()` revert with `DirectEthNotAllowed()`?** To prevent users from accidentally sending plain ETH directly to the contract address without linking it to a specific campaign ID.
17. **What is `reservedAmount` in `TrustFundX.sol` and why is it critical?** It tracks funds locked by `Approved` but not-yet-released milestones so a creator cannot request a second milestone using funds already promised to an unreleased approved milestone.
18. **Why is there no `cancelCampaign` function?** Per Business Rule #11, removing cancellation shrinks the attack surface and guarantees contributors deterministic deadline-based outcomes.
19. **How does `view` differ from state-changing functions?** `view` functions (`getCampaign`, `getAvailableBalance`) read state off-chain via `eth_call` at zero gas cost, whereas state-changing calls require signed transactions and gas.
20. **What is an ABI?** Application Binary Interface — the JSON schema describing a contract's functions, parameter types, errors, and events so Ethers.js can encode/decode calls.
21. **Why did we avoid `viaIR` by assigning struct fields directly in storage?** Direct storage assignment reduces live stack variables in `createCampaign` and `requestMilestone`, preventing `Stack too deep` errors while keeping compilation fast.
22. **What are `memory` vs. `calldata` vs. `storage`?** `storage` persists on-chain; `memory` is temporary mutable RAM during a call; `calldata` is cheap, read-only input space for external function parameters.

### Crowdfunding, Voting & Math (Q23–Q31)
23. **How does TrustFundX solve centralized crowdfunding trust issues?** Collected ETH stays locked in contract escrow and unlocks incrementally only after contributor governance approval.
24. **What is contribution-weighted voting (`1 wei = 1 vote`)?** Each contributor's voting power equals their total contributed wei, preventing Sybil attackers from gaining extra votes by splitting funds across many wallets.
25. **Why is the denominator all eligible funds rather than active voters only?** Using all eligible funds (`amountCollected`) prevents a tiny minority from passing payouts when most contributors are inactive.
26. **How is the strict >50% rule coded without rounding bugs?** `m.yesVotes * 2 > c.amountCollected`. Multiplying by 2 avoids Solidity integer division truncation (`/`).
27. **What happens if YES votes equal exactly 50.00%?** `50% * 2 == 100%`, which is NOT strictly `>`, so exact 50% cannot approve early and transitions to `Rejected` after the voting deadline.
28. **Why are eligible weights frozen after the campaign deadline?** Because milestones unlock only after `block.timestamp > campaign.deadline` (Decision B1), preventing last-second deposits from skewing an active vote's denominator.
29. **Why allow only 1 pending milestone at a time?** It keeps accounting clean, prevents overlapping requests from over-allocating escrow, and simplifies contributor review.
30. **What happens if a milestone is rejected?** `hasPendingMilestone` resets to `false`, the funds remain safely locked, and the creator can submit a revised milestone request.
31. **How are refunds triggered and calculated?** If `block.timestamp > deadline && amountCollected < goal`, each contributor calls `claimRefund()` to pull 100% of their `contributions[id][msg.sender]`.

### Security (Q32–Q40)
32. **What is a Reentrancy attack?** When an external ETH call invokes a malicious contract's `receive()`/`fallback()`, which re-calls the withdrawing function before state balances update.
33. **How does TrustFundX prevent reentrancy?** Double defense: OpenZeppelin's `ReentrancyGuard` (`nonReentrant` mutex) **and** Checks-Effects-Interactions (updating `status = Released` or `refundClaimed = true` before `.call{value: ...}("")`).
34. **Why use `.call{value: amount}("")` instead of `.transfer()`?** `.transfer()` forwards a hardcoded 2300 gas stipend that can break valid smart-contract wallets after EVM gas-cost changes; `.call` with `nonReentrant` + CEI is the modern recommended pattern.
35. **Why use pull-payments for refunds instead of looping over all contributors (push)?** Looping over an unbounded contributor array risks hitting the block gas limit (DoS) or failing the entire refund batch if one recipient reverts.
36. **Why block creators from contributing/voting in their own campaigns?** Prevents conflict of interest (self-approving fund releases or inflating collected totals to bypass refund conditions).
37. **Why are private keys never stored in `.env` committed to Git or inside `frontend/`?** Anything bundled in frontend JavaScript or pushed to GitHub is publicly readable, compromising wallet security.
38. **What is a Sybil attack, and how does TrustFundX mitigate it?** Creating multiple fake wallets to multiply votes; mitigated by weighting votes by contributed wei (`1 wei = 1 vote`).
39. **Are 26 passing Hardhat tests equal to a security audit?** No; automated tests validate expected behaviors and known edge cases but do not replace a professional third-party audit.
40. **What happens if a recipient contract rejects ETH during `releaseFunds` or `claimRefund`?** `.call` returns `false`, triggering `EthTransferFailed()` and atomically reverting all state changes (`status`, `reservedAmount`, `refundClaimed`).

### React, Ethers.js & MetaMask (Q41–Q47)
41. **How does React communicate with Ethereum?** Via `ethers` v6 (`BrowserProvider(window.ethereum)` for MetaMask signing/reads, `Contract`, `parseEther`, `formatEther`).
42. **How does TrustFundX handle MetaMask account or network switches?** `WalletContext` attaches `accountsChanged` and `chainChanged` listeners to `window.ethereum`, re-syncing address, balance, wrong-network alerts, and contract reads cleanly.
43. **How does the app avoid showing fake data if the contract is unavailable?** In Web3 Mode, `CampaignContext` throws and renders an explicit error banner without falling back to Demo Mode data.
44. **How do the 6 themes work without breaking Web3 state?** `ThemeContext` updates CSS custom properties (`--bg-primary`, `--accent-primary`, etc.) on `document.documentElement` and persists settings in `localStorage`, completely isolated from `WalletContext` and `CampaignContext`.
45. **How does the UI handle contrast when users pick custom primary accent colors?** `getContrastTextColor(hex)` computes relative luminance and flips `--btn-primary-text` between dark charcoal and white automatically.
46. **Why store `contractArtifact.json` during deployment?** `scripts/deploy.js` writes the compiled ABI and `addressesByChain` directly into `frontend/src/config/contractArtifact.json`, preventing ABI drift between Solidity and React.
47. **How is the transaction lifecycle surfaced to users?** `CampaignContext` tracks `txStatus` stages (`wallet` → `submitted` → `confirmed` / `failed`) and surfaces copyable transaction hashes in `ToastContainer`.

### Diagrams, Testing & GitHub Pages (Q48–Q55)
48. **What is the difference between DFD Level 0 and DFD Level 1?** DFD Level 0 shows the system as a single black-box process interacting with external entities; DFD Level 1 decomposes it into major sub-processes and data stores.
49. **Why is a traditional SQL ER diagram inaccurate for Solidity?** Solidity uses EVM storage mappings and events rather than normalized relational tables, primary/foreign key constraints, or SQL joins.
50. **What is the difference between a Sequence Diagram and an Activity Diagram?** Sequence diagrams emphasize chronological message passing between objects/actors; Activity diagrams emphasize control flow, branches, and decision gates.
51. **What does `loadFixture` in Hardhat tests do?** It deploys contracts once, snapshots EVM state, and resets instantly between tests for isolation and speed.
52. **How did `TrustFundX.test.js` test time-dependent deadlines?** Using `@nomicfoundation/hardhat-toolbox/network-helpers` (`time.setNextBlockTimestamp`, `time.increaseTo`) to deterministically test `deadline`, `deadline + 1`, and `votingDeadline`.
53. **Why does TrustFundX use `HashRouter` and `base: './'` in Vite?** GitHub Pages serves static files under `/TrustFundX/` without server-side URL rewriting; `HashRouter` (`#/explore`) prevents 404 errors on page refresh, and relative asset paths ensure bundles load cleanly.
54. **Can GitHub Pages host Hardhat or a Node.js backend?** No; GitHub Pages hosts static HTML/CSS/JS files only. Smart contracts must run on a separate blockchain network (Hardhat local node or Sepolia testnet).
55. **What Indian legal frameworks would matter if a platform like TrustFundX ever launched publicly?** SEBI crowdfunding restrictions, Income Tax Act Sec. 115BBH/194S (VDA tax/TDS), PMLA Notification S.O. 1072(E) (FIU-IND AML/KYC), DPDP Act 2023, Consumer Protection Act 2019, and RBI payment guidelines.
