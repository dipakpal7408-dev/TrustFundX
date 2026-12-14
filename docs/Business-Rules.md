# TrustFundX — Approved Business Rules & Mathematical Proof

> **Status:** Approved (Phase 1) & Implemented in `contracts/TrustFundX.sol` (Verified in Phase 4)  
> **Notice:** ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.

---

## 1. Core Approval Condition (Non-Negotiable Rule)

A milestone spending request transitions to **Approved** **if and only if** approval is **strictly greater than 50%** of the total eligible voting base:

$$\text{yesVotes} \times 2 > \text{eligibleVotingBase}$$

### Why Multiplication Replaces Division in Solidity
In Solidity integer arithmetic, `eligibleVotingBase / 2` truncates odd remainders toward zero (e.g., `101 / 2 == 50`). Comparing `yesVotes > eligibleVotingBase / 2` would accept `51` (correct) in some cases, while `>=` or rounded percentages risk misclassifying an exact 50% tie or odd-wei split.  
Using `m.yesVotes * 2 > c.amountCollected` guarantees exact precision across all even and odd wei values:
- **Even total (`2 ETH`):** `yes = 1 ETH` → `1 ETH * 2 = 2 ETH` is **not** `> 2 ETH` → **50.00% FAILS**.
- **Odd total (`101 wei`):** `yes = 50 wei` → `100 > 101` is `false` (**FAILS**); `yes = 51 wei` → `102 > 101` is `true` (**PASSES**).

---

## 2. Finalized Decisions for All 12 Business Rules

| # | Business Rule Question | Approved Decision | Trade-offs & Implementation Mapping |
| :--- | :--- | :--- | :--- |
| **1** | Voting base: all eligible contributors vs. active voters only? | **All eligible contributors** (`c.amountCollected`) form the voting denominator. | Prevents low-turnout minority capture; non-voters effectively count against milestone approval. Enforced in `finalizeMilestone()`. |
| **2** | One-wallet-one-vote vs. contribution-weighted? | **Contribution-Weighted (`1 wei = 1 vote`)** (Decision A1). | Sybil-resistant against splitting funds across multiple wallets; single large backers (>50%) hold decisive weight. Enforced via `contributions[campaignId][msg.sender]`. |
| **3** | Is the campaign creator allowed to vote? | **No.** Creator is barred from both **voting** and **contributing** to their own campaign. | Eliminates conflict of interest and artificial denominator padding (`CreatorCannotContribute`, `CreatorCannotVote`). |
| **4** | What is the voting duration? | **Configurable per milestone:** `5 minutes` (`MIN_VOTING_DURATION`) to `30 days` (`MAX_VOTING_DURATION`), defaulting to `3 days` (`DEFAULT_VOTING_DURATION`) when `0` is passed (Decision D1). | Supports both realistic 3–7 day campaigns and fast 5-minute academic testnet viva demos. |
| **5** | Is a minimum quorum required? | **No separate lower quorum required** — strictly `> 50%` of the *entire* eligible pool is already mandatory. | Eliminates conflicting quorum vs. majority rules. |
| **6** | Can multiple milestone requests remain pending simultaneously? | **No.** Maximum **1 pending milestone** per campaign at a time. | Prevents over-committing available funds across parallel requests (`hasPendingMilestone` flag + `PendingMilestoneAlreadyExists`). |
| **7** | Can a milestone request exceed available balance? | **No.** `_requestedAmount` must satisfy `0 < _requestedAmount <= amountCollected - totalReleased - reservedAmount`. | Guarantees solvency and prevents over-commitment across `Approved` unreleased milestones (`InvalidRequestedAmount`). |
| **8** | What happens when a voting deadline expires (or finalization runs)? | Anyone can call `finalizeMilestone()`: if `yesVotes * 2 > eligibleBase`, status becomes `Approved` and `reservedAmount` increases; if not, status becomes `Rejected` and funds remain locked. Early finalization is permitted **only** when mathematically irreversible (`approved` or `(eligibleBase - noVotes) * 2 <= eligibleBase`) (Decision C1). | Deterministic transition; rejected milestones clear `hasPendingMilestone` so the creator can submit a revised request. |
| **9** | What happens if the campaign reaches its goal exactly at the deadline? | **Campaign Succeeds (`amountCollected >= goal`).** Contributions at `block.timestamp <= deadline` are valid; refunds unlock only if `block.timestamp > deadline && amountCollected < goal`. | Fair inclusive boundary semantics (`CampaignDeadlinePassed` triggers strictly at `> deadline`). |
| **10** | How is the refund amount calculated? | **100% Full Refund** of `contributions[campaignId][msg.sender]`, zero platform fee, via pull-based `claimRefund()`. | Exact accounting, immune to push-loop DoS (`nonReentrant` + Checks-Effects-Interactions). |
| **11** | Can the campaign creator cancel a campaign? | **No** (Decision E1). Zero cancellation function exists in `TrustFundX.sol`. | Minimizes attack surface and ensures backers face deterministic deadline outcomes. |
| **12** | Can contributors vote after a campaign deadline? | **Yes.** The campaign `deadline` governs fundraising only. Eligible weights freeze permanently when `deadline` passes, and milestone requests/voting occur post-deadline (Decision B1). | Prevents mid-vote denominator manipulation (`CampaignStillInFundingPeriod`). |
