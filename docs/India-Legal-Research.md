# TrustFundX — India Legal & Regulatory Considerations (Academic Research Only)

> **Important Disclaimer:** This document is strictly **academic informational research** prepared for a B.Tech CSE project report. It does **not** constitute legal, tax, or regulatory advice. **TrustFundX is NOT legally approved, licensed, or exempt from Indian financial or technology regulations**, and operates solely as an academic testnet demonstration with test tokens and no real funds.

---

## 1. Overview of Regulatory Landscape in India

Because TrustFundX models decentralized milestone-based crowdfunding on Ethereum, any real-world Indian deployment would intersect multiple regulatory domains covering securities law, payments, virtual digital assets (VDAs), anti-money laundering, taxation, consumer protection, and data privacy.

---

## 2. Category A — Rules That May Apply

### 2.1 Securities & Crowdfunding Framework (SEBI & Companies Act, 2013)
- **SEBI Consultation Paper on Crowdfunding in India (2014) & SEBI Act, 1992:** In India, unregulated equity or debt-like online crowdfunding platforms raising funds from retail investors are restricted. Public offers of securities must comply with the **Companies Act, 2013** and **SEBI** regulations (`https://www.sebi.gov.in`).
- **Implication:** Any crowdfunding mechanism promising financial returns, equity shares, or debt instruments cannot operate outside SEBI-approved frameworks.

### 2.2 Virtual Digital Asset (VDA) Taxation (Income Tax Act, 1961)
Introduced via the Finance Act, 2022:
- **Section 115BBH:** Imposes a flat **30% income tax** on gains from transferring Virtual Digital Assets (crypto tokens/coins), disallowing deductions (other than cost of acquisition) and prohibiting loss set-offs against other income.
- **Section 194S:** Requires **1% Tax Deducted at Source (TDS)** on consideration paid for VDA transfers above statutory thresholds.

### 2.3 Anti-Money Laundering (PMLA, 2002 & FIU-IND Compliance)
- **Ministry of Finance Notification S.O. 1072(E) dated March 7, 2023** (under Section 2(1)(sa)(vi) of the **Prevention of Money Laundering Act, 2002**) brought **Virtual Digital Asset Service Providers (VDA SPs)** into the AML/CFT regime under **FIU-IND** (`https://fiuindia.gov.in`).
- Covered entities facilitating VDA transfers, safekeeping, or administration are classified as Reporting Entities subject to KYC/CDD, record-keeping, and suspicious transaction reporting obligations.

### 2.4 Data Protection & Privacy (DPDP Act, 2023)
- The **Digital Personal Data Protection Act, 2023** (administered via **MeitY**, `https://www.meity.gov.in`) governs processing of digital personal data in India, emphasizing purpose limitation, consent, and data minimization.
- **Relevance to TrustFundX:** TrustFundX avoids collecting or storing names, Aadhaar/PAN IDs, emails, or off-chain personal profiles; public wallet addresses (`0x...`) remain pseudonymous, though combining wallet addresses with external metadata could trigger privacy considerations.

### 2.5 Consumer Protection
- Under the **Consumer Protection Act, 2019** (including E-Commerce Rules), platforms facilitating commercial offerings or pre-orders face disclosure, grievance redressal, and misrepresentation accountability requirements.

---

## 3. Category B — Rules Depending on Actual Business Model

| Crowdfunding Model | Likely Regulatory Impact in India |
| :--- | :--- |
| **Academic Testnet Demo (Current TrustFundX Mode)** | Uses zero-value test ETH only; no public fundraising, no fiat/real VDA value transfer. |
| **Donation / Grant Crowdfunding** | Subject to general contract, charity/FCRA (if foreign contributions), and VDA tax rules if real crypto is used. |
| **Reward / Pre-Order Crowdfunding** | Triggers **Consumer Protection Act, 2019** obligations, GST applicability, and delivery liability. |
| **Equity / Profit-Share Crowdfunding** | Heavily regulated under **SEBI** and **Companies Act, 2013** (public solicitation rules). |
| **Fiat Payment Integration / Custody** | Regulated by **RBI** under the **Payment and Settlement Systems Act, 2007** (`https://www.rbi.org.in`) Payment Aggregator guidelines; cross-border flows also implicate **FEMA, 1999**. |

---

## 4. Category C — Areas Requiring Professional Legal Review Before Any Real Deployment

1. **Non-Custodial Smart Contract Classification:** Whether deploying a self-executing smart contract escrow + static frontend triggers Reporting Entity / VDA SP registration obligations with **FIU-IND** under PMLA Notification S.O. 1072(E).
2. **KYC/AML Enforcement:** Designing compliant contributor/creator identity verification without compromising blockchain privacy or DPDP Act 2023 data-minimization duties.
3. **Tax Withholding Mechanics (Sec. 194S / GST):** Determining TDS and GST obligations on milestone releases or platform fees.
4. **Cross-Border Transfers (FEMA):** Evaluating permissible cross-border token contributions by Indian residents vs. non-residents.
5. **Dispute & Liability Jurisdiction:** Legal enforceability of smart contract milestone rejection outcomes when off-chain physical deliverables fail.
