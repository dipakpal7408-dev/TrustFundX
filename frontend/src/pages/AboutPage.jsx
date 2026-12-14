export function AboutPage() {
  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">About TrustFundX</h1>
          <p className="page-subtitle">
            Academic B.Tech CSE project overview, blockchain architecture, limitations, and India regulatory context.
          </p>
        </div>
      </div>

      <section className="grid grid-2" style={{ marginBottom: '1.5rem' }}>
        <div className="card">
          <h2 className="section-title">Project Objective &amp; Problem Statement</h2>
          <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            Traditional crowdfunding platforms rely on centralized intermediaries and release collected funds without
            verifiable contributor governance over post-funding expenditures.
          </p>
          <p className="text-secondary" style={{ fontSize: '0.9rem', margin: 0 }}>
            <strong>Proposed Solution:</strong> TrustFundX locks testnet funds in an Ethereum smart contract escrow.
            Creators withdraw funds incrementally via milestone requests approved strictly by{' '}
            <span className="mono">&gt; 50%</span> of all eligible contribution-weighted votes. Failed campaigns allow
            contributors to claim 100% refunds directly from the contract.
          </p>
        </div>

        <div className="card">
          <h2 className="section-title">Technology Stack &amp; Architecture</h2>
          <ul className="text-secondary" style={{ paddingLeft: '1.15rem', margin: 0, display: 'grid', gap: '0.45rem', fontSize: '0.9rem' }}>
            <li><strong>Frontend:</strong> React 19, Vite, HashRouter, responsive CSS with 6 customizable themes.</li>
            <li><strong>Blockchain Layer:</strong> Solidity ^0.8.x, Hardhat, OpenZeppelin security patterns, Ethers.js &amp; MetaMask.</li>
            <li><strong>Hosting Model:</strong> GitHub Pages static frontend via GitHub Actions (no backend/DB server).</li>
            <li><strong>Data Model:</strong> Essential campaign, contribution, milestone, and voting records stored on-chain; optional external HTTPS/IPFS image URLs only.</li>
          </ul>
        </div>
      </section>

      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h2 className="section-title">Known Limitations &amp; Security Disclaimer</h2>
        <ul className="text-secondary" style={{ paddingLeft: '1.15rem', margin: 0, display: 'grid', gap: '0.45rem', fontSize: '0.9rem' }}>
          <li><strong>Not Production Audited:</strong> Automated tests verify expected smart contract logic, which is NOT equivalent to an independent professional smart contract security audit.</li>
          <li><strong>Testnet Demonstration Only:</strong> Designed solely for local Hardhat networks and Ethereum testnets (e.g., Sepolia). Real-money fundraising and fiat payment gateways are strictly excluded.</li>
          <li><strong>Whale Concentration Trade-off:</strong> Contribution-weighted voting resists Sybil wallet splitting, though a single contributor providing &gt;50% of funds holds decisive voting power.</li>
          <li><strong>Post-Goal Inactivity:</strong> Refunds trigger when a campaign misses its target before its deadline; handling stalled post-funding campaigns is documented as future scope.</li>
        </ul>
      </section>

      <section className="card">
        <h2 className="section-title">India Legal &amp; Regulatory Considerations (Academic Research Only)</h2>
        <p className="text-muted" style={{ fontSize: '0.84rem', marginBottom: '0.85rem' }}>
          Informational B.Tech academic research summary — not legal advice. TrustFundX is NOT legally approved,
          licensed, or exempt from regulation.
        </p>

        <div className="grid grid-3">
          <div className="card-elevated">
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.98rem' }}>Rules That May Apply</h3>
            <ul className="text-secondary" style={{ paddingLeft: '1rem', margin: 0, fontSize: '0.84rem', display: 'grid', gap: '0.35rem' }}>
              <li><strong>SEBI Crowdfunding Guidance:</strong> Equity/debt-style public fundraising is tightly regulated in India.</li>
              <li><strong>VDA Tax &amp; AML Rules:</strong> Virtual Digital Asset taxation (Income Tax Act Sec. 115BBH / 194S) and PMLA reporting obligations for VDA service providers.</li>
              <li><strong>DPDP Act, 2023 &amp; Consumer Protection:</strong> Personal data minimization and transparent disclosures.</li>
            </ul>
          </div>

          <div className="card-elevated">
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.98rem' }}>Model-Dependent Rules</h3>
            <ul className="text-secondary" style={{ paddingLeft: '1rem', margin: 0, fontSize: '0.84rem', display: 'grid', gap: '0.35rem' }}>
              <li><strong>Donation vs. Reward vs. Equity:</strong> Regulatory treatment changes significantly depending on whether backers donate, pre-order, or expect returns.</li>
              <li><strong>Custody &amp; Payment Flows:</strong> RBI payment aggregator/intermediary norms apply if handling INR or custodial fiat ramps.</li>
              <li><strong>Cross-Border Crypto Transfers:</strong> FEMA rules may apply to cross-border value transfers.</li>
            </ul>
          </div>

          <div className="card-elevated">
            <h3 style={{ margin: '0 0 0.45rem', fontSize: '0.98rem' }}>Requires Legal Review</h3>
            <ul className="text-secondary" style={{ paddingLeft: '1rem', margin: 0, fontSize: '0.84rem', display: 'grid', gap: '0.35rem' }}>
              <li>Whether smart-contract non-custodial escrow triggers FIU-IND VDA intermediary registration.</li>
              <li>KYC/AML onboarding obligations before any real-world public deployment.</li>
              <li>Platform liability, dispute resolution, and GST applicability on fees.</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
