# TrustFundX — System Architecture, Data Model & 10 UML/DFD Diagrams

> **Safety Notice:** ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.  
> **Hosting Notice:** GitHub Pages hosts only the static React/Vite frontend. It does **not** host a blockchain node, backend API server, or traditional database.

---

## 1. Database & Storage Architecture Decision

### Is a Traditional Database Necessary?
For this academic prototype, **no centralized SQL/NoSQL backend database is required**. Storing essential crowdfunding records inside `TrustFundX.sol` guarantees that:
1. Balances, campaign goals, deadlines, contributor voting weights, and milestone states cannot be tampered with by an admin or server operator.
2. Any browser opening the static GitHub Pages frontend queries the exact same blockchain state directly via RPC (`Ethers.js v6`), without needing a backend server.

### On-Chain vs. Off-Chain Boundary
- **Stored On-Chain (`TrustFundX.sol`):** Campaign core metadata (`id`, `creator`, `title`, `description`, `category`, `imageUrl` string, `goal`, `deadline`, `amountCollected`, `totalReleased`, `reservedAmount`), individual `contributions[campaignId][addr]`, `refundClaimed`, `milestones`, `hasVoted`, `voteChoice`, and full audit events.
- **Off-Chain Visual Assets Only:** Large image binaries are never stored on-chain; only an optional external HTTPS or IPFS `imageUrl` reference string is stored.
- **Browser Local Storage (`localStorage`):** Used strictly for UI theme customization (`trustfundx_theme_config_v1`) — never for sensitive keys, personal data, or authoritative financial state.
- **Centralization Limitations:** External `imageUrl` assets rely on third-party web/IPFS availability (if an external image link breaks, the UI degrades gracefully without affecting contract funds).

---

## 2. Complete Project Folder Structure

```text
TrustFundX/
├── contracts/
│   ├── TrustFundX.sol                 # Core milestone escrow & strict >50% governance contract
│   └── mocks/TestReceivers.sol        # Test-only reentrancy & revert helpers (Phase 4)
├── scripts/
│   └── deploy.js                      # Hardhat deploy script exporting ABI + addresses
├── test/
│   └── TrustFundX.test.js             # 26 automated Hardhat/Ethers/Chai tests
├── frontend/                          # React 19 + Vite static Web3 app
│   ├── public/                        # Static favicon and SVG icons
│   ├── src/
│   │   ├── components/                # Navbar, Footer, WarningBanner, CampaignCard, WalletBanner, CopyAddress, etc.
│   │   ├── config/                    # contractArtifact.json, networks.js, themes.js
│   │   ├── context/                   # ThemeContext, WalletContext, CampaignContext
│   │   ├── data/                      # Phase 2 isolated demo seed dataset
│   │   ├── pages/                     # All 9 application pages
│   │   ├── services/                  # contractService.js (demo) & web3ContractService.js (Ethers.js v6)
│   │   ├── styles/                    # Centralized CSS variables (themes.css) & responsive global.css
│   │   ├── utils/                     # formatters.js & validators.js
│   │   ├── App.jsx                    # HashRouter & global providers
│   │   └── main.jsx                   # Entry point
│   ├── package.json
│   └── vite.config.js                 # Relative base ('./') for GitHub Pages compatibility
├── docs/                              # SRS, Architecture, Business Rules, Testing, Manual, Report, Viva
├── hardhat.config.js                  # Hardhat local (31337) & Sepolia (11155111) config
├── package.json                       # Root Hardhat scripts & OpenZeppelin dependency
├── .env.example                       # Deployment env template (never real secrets)
├── .gitignore                         # Excludes node_modules, .env, cache, artifacts, dist
├── LICENSE
└── README.md
```

---

## 3. Required System & UML Diagrams (1–10)

### Diagram 1: System Architecture Diagram

```mermaid
flowchart TB
    U["User (Creator / Contributor / Visitor)"] -->|"Browser UI Actions"| FE["React + Vite Frontend (GitHub Pages Static Host)"]
    FE -->|"State & Rules Dispatch"| CTX["WalletContext & CampaignContext"]
    CTX -->|"Read/Write Calls"| ETH["Ethers.js v6 Services (web3ContractService & web3ReadService)"]
    ETH -->|"JSON-RPC Reads & Logs"| NET["Ethereum Network (Hardhat Local 31337 / Sepolia 11155111)"]
    ETH -->|"Sign Tx Requests"| MM["MetaMask Browser Wallet"]
    MM -->|"Signed Transactions"| NET
    NET -->|"Executes Logic & Emits Events"| SC["TrustFundX.sol (inherits ReentrancyGuard)"]

    subgraph SC_STORAGE ["Smart Contract Storage & Escrow"]
        CAMP["Campaigns Mapping (id, creator, goal, deadline, collected, released, reserved)"]
        CONT["Contributions & Refunds (campaignId -> address -> wei / claimed)"]
        MILE["Milestones & Votes (yesVotes, noVotes, votingDeadline, status)"]
        VAULT["Locked Test ETH Escrow Balance"]
    end

    SC --- SC_STORAGE
    FE -.->|"Optional Cover Image Preview Only"| EXT["External HTTPS / IPFS Image Host"]
    FE -.->|"UI Theme Preferences Only"| LS["Browser localStorage"]
```

---

### Diagram 2: Use Case Diagram

```mermaid
flowchart LR
    V["Visitor"]
    C["Campaign Creator"]
    B["Contributor (Backer)"]
    P["Any Connected Wallet"]

    subgraph SYS ["TrustFundX Platform"]
        UC1["Browse & Search Campaigns"]
        UC2["Customize UI Theme (6 Presets)"]
        UC3["Connect MetaMask Wallet"]
        UC4["Create Campaign"]
        UC5["Contribute Test ETH"]
        UC6["Submit Milestone Request (Max 1 Pending)"]
        UC7["Vote on Milestone (1 wei = 1 vote)"]
        UC8["Finalize Milestone (>50% Check)"]
        UC9["Release Approved Milestone Funds"]
        UC10["Claim 100% Failed-Goal Refund"]
    end

    V --> UC1
    V --> UC2
    V --> UC3
    C --> UC3
    C --> UC4
    C --> UC6
    C --> UC9
    B --> UC3
    B --> UC5
    B --> UC7
    B --> UC10
    P --> UC8
```

---

### Diagram 3: Blockchain Data Model vs. Traditional ER Model

> **Architectural Note on Relational ER vs. EVM Storage:** Traditional relational databases store normalized rows across tables linked by foreign keys with mutable `JOIN`s and cascade rules. In Solidity on the EVM, data is stored in deterministic key-value `mapping` slots (`keccak256` storage slots) and struct arrays inside contract storage, with no SQL joins, no cascade deletes, and immutable event logs for historical auditability. The diagram below models the **on-chain storage entity relationships** accurately rather than inventing a fake SQL database.

```mermaid
erDiagram
    CAMPAIGN {
        uint256 id PK
        address creator
        string title
        string description
        string category
        string imageUrl
        uint256 goal
        uint256 deadline
        uint256 amountCollected
        uint256 totalReleased
        uint256 reservedAmount
        uint256 contributorCount
        uint256 milestoneCount
        bool hasPendingMilestone
    }

    CONTRIBUTION_LEDGER {
        uint256 campaignId FK
        address contributor
        uint256 weiContributed
        bool refundClaimed
    }

    MILESTONE {
        uint256 campaignId FK
        uint256 milestoneId PK
        string title
        string description
        uint256 requestedAmount
        uint256 votingDeadline
        uint256 yesVotes
        uint256 noVotes
        uint8 status
    }

    VOTE_LEDGER {
        uint256 campaignId FK
        uint256 milestoneId FK
        address voter
        bool hasVoted
        bool voteChoice
    }

    CAMPAIGN ||--o{ CONTRIBUTION_LEDGER : "tracks per-wallet wei"
    CAMPAIGN ||--o{ MILESTONE : "owns sequential milestones"
    MILESTONE ||--o{ VOTE_LEDGER : "records single vote per wallet"
```

---

### Diagram 4: Data Flow Diagram — DFD Level 0 (Context Diagram)

```mermaid
flowchart LR
    CREATOR["Campaign Creator"] -->|"Campaign Params, Milestone Request, Release Tx"| DFD["0.0 TrustFundX Decentralized Crowdfunding System"]
    DFD -->|"Campaign Status, Approved Test ETH Payout"| CREATOR

    BACKER["Contributor / Voter"] -->|"Test ETH Contribution, Milestone Vote, Refund Claim"| DFD
    DFD -->|"Escrow Metrics, Voting State, 100% Refund"| BACKER

    EVM["Ethereum Testnet / Hardhat EVM"] <-->|"Signed Txs, Contract State Reads, Event Logs"| DFD
```

---

### Diagram 5: Data Flow Diagram — DFD Level 1

```mermaid
flowchart TB
    USER["Connected Wallet (MetaMask)"] -->|"1. Create Params"| P1["1.0 Campaign Manager"]
    P1 -->|"Store Campaign Struct"| S1["D1: Campaigns Storage"]

    USER -->|"2. Payable ETH"| P2["2.0 Contribution & Escrow Handler"]
    S1 -->|"Check Deadline & Non-Creator"| P2
    P2 -->|"Update Collected & Wei Weight"| S2["D2: Contributions Mapping"]
    P2 -->|"Lock ETH in Contract"| S1

    USER -->|"3. Milestone Request"| P3["3.0 Milestone & Voting Engine"]
    S1 -->|"Check Funded, Post-Deadline & Balance"| P3
    USER -->|"4. Vote (Yes/No)"| P3
    S2 -->|"Fetch Frozen Wei Weight"| P3
    P3 -->|"Save Votes & Status"| S3["D3: Milestones & Votes Mapping"]

    USER -->|"5. Release / Refund Call"| P4["4.0 Payout & Refund Disburser"]
    S3 -->|"Verify Approved Status"| P4
    S1 -->|"Verify Failed Goal or Balance"| P4
    P4 -->|"Transfer ETH (CEI + ReentrancyGuard)"| USER
```

---

### Diagram 6: Activity Diagram (End-to-End Platform Flow)

```mermaid
flowchart TD
    START(["Start"]) --> CONNECT["Connect MetaMask (Hardhat 31337 / Sepolia)"]
    CONNECT --> CREATE["Creator Launches Campaign (Goal + Deadline)"]
    CREATE --> CONTRIB["Contributors Send Test ETH Before Deadline"]
    CONTRIB --> CHECK_DL{"Deadline Passed?"}
    CHECK_DL -->|"No"| CONTRIB
    CHECK_DL -->|"Yes"| CHECK_GOAL{"Collected >= Goal?"}
    CHECK_GOAL -->|"No (Campaign Failed)"| REFUND["Contributors Call claimRefund() for 100% Refund"]
    REFUND --> END_NODE(["End"])
    CHECK_GOAL -->|"Yes (Weights Frozen)"| REQ["Creator Submits 1 Milestone (<= Available Unreserved Balance)"]
    REQ --> VOTE["Contributors Vote FOR / AGAINST Within Voting Window"]
    VOTE --> FINAL{"Finalize: yesVotes * 2 > totalEligible?"}
    FINAL -->|"No (Rejected)"| MORE1{"More Funds Available?"}
    FINAL -->|"Yes (Approved)"| RELEASE["Creator Calls releaseFunds() to Withdraw Requested ETH"]
    RELEASE --> MORE1
    MORE1 -->|"Yes"| REQ
    MORE1 -->|"No (All Released)"| END_NODE
```

---

### Diagram 7: Sequence Diagram

```mermaid
sequenceDiagram
    actor Creator
    actor Backer
    participant UI as React Frontend + Ethers.js
    participant MM as MetaMask Wallet
    participant SC as TrustFundX.sol

    Creator->>UI: Fill Create Campaign Form
    UI->>MM: Request Signature (createCampaign)
    MM->>SC: Submit createCampaign()
    SC-->>UI: Emit CampaignCreated(id=1)

    Backer->>UI: Enter Test ETH Contribution
    UI->>MM: Request Signature (contribute + value)
    MM->>SC: Submit contribute(1)
    SC-->>UI: Emit ContributionReceived(1, Backer, wei)

    Note over SC: Fundraising deadline passes with goal reached (weights frozen)

    Creator->>UI: Submit Milestone #1 Request
    UI->>MM: Sign requestMilestone()
    MM->>SC: Execute requestMilestone(1, ...)
    SC-->>UI: Emit MilestoneRequested(1, 1, amount)

    Backer->>UI: Vote FOR Milestone #1
    UI->>MM: Sign voteOnMilestone()
    MM->>SC: Execute voteOnMilestone(1, 1, true)
    SC-->>UI: Emit VoteSubmitted(1, 1, Backer, true, weight)

    Creator->>UI: Trigger Finalize & Release
    UI->>MM: Sign finalizeMilestone() & releaseFunds()
    MM->>SC: Execute finalizeMilestone(1, 1) -> Approved
    MM->>SC: Execute releaseFunds(1, 1) -> Transfer ETH
    SC-->>Creator: Transfer Approved ETH (CEI + nonReentrant)
```

---

### Diagram 8: Smart Contract Interaction Diagram

```mermaid
classDiagram
    class TrustFundX {
        +uint256 campaignCount
        +mapping contributions
        +mapping refundClaimed
        +mapping hasVoted
        +createCampaign(...) uint256
        +contribute(uint256 id) payable
        +requestMilestone(...) uint256
        +voteOnMilestone(uint256 id, uint256 mId, bool support)
        +finalizeMilestone(uint256 id, uint256 mId)
        +releaseFunds(uint256 id, uint256 mId)
        +claimRefund(uint256 id)
        +getCampaign(uint256 id) Campaign
        +getMilestone(uint256 id, uint256 mId) Milestone
        +getAvailableBalance(uint256 id) uint256
    }

    class ReentrancyGuard {
        <<OpenZeppelin>>
        #nonReentrant()
    }

    class Web3ContractService {
        +fetchAllOnChainState(provider, chainId)
        +parseWeb3Error(err)
        +createCampaign(signer, ...)
        +contribute(signer, ...)
        +requestMilestone(signer, ...)
        +voteOnMilestone(signer, ...)
        +finalizeMilestone(signer, ...)
        +releaseFunds(signer, ...)
        +claimRefund(signer, ...)
    }

    class CampaignContext {
        +campaigns
        +transactions
        +txBusy
        +txStatus
        +refreshWeb3Data()
    }

    ReentrancyGuard <|-- TrustFundX : inherits
    Web3ContractService --> TrustFundX : Ethers.js v6 ABI calls
    CampaignContext --> Web3ContractService : dispatches actions & reads
```

---

### Diagram 9: Campaign Lifecycle Diagram

```mermaid
stateDiagram-v2
    [*] --> Active : createCampaign()
    Active --> GoalMet : contribute() pushes collected >= goal (before deadline)
    Active --> Failed : block.timestamp > deadline & collected < goal
    GoalMet --> Funded : block.timestamp > deadline & collected >= goal
    Funded --> MilestoneVoting : requestMilestone() (max 1 pending)
    MilestoneVoting --> Funded : finalizeMilestone() -> Rejected (<= 50% Yes)
    MilestoneVoting --> ApprovedPayout : finalizeMilestone() -> Approved (> 50% Yes)
    ApprovedPayout --> Funded : releaseFunds() (partial balance remains)
    ApprovedPayout --> Completed : releaseFunds() (totalReleased == amountCollected)
    Failed --> Refunded : claimRefund() (100% pull refund per contributor)
```

---

### Diagram 10: Milestone Voting Flowchart

```mermaid
flowchart TD
    A(["Start: finalizeMilestone(campaignId, milestoneId)"]) --> B["Read yesVotes, noVotes, eligibleBase = amountCollected"]
    B --> C{"Is yesVotes * 2 > eligibleBase?"}
    C -->|"Yes (Strictly > 50%)"| D["Set hasPendingMilestone = false"]
    D --> E["Status = Approved; reservedAmount += requestedAmount"]
    E --> F["Emit MilestoneApproved"] --> Z(["End"])

    C -->|"No (<= 50%)"| G{"Is (eligibleBase - noVotes) * 2 <= eligibleBase?"}
    G -->|"Yes (Mathematically Impossible to Pass)"| H["Set hasPendingMilestone = false"]
    H --> I["Status = Rejected"]
    I --> J["Emit MilestoneRejected"] --> Z

    G -->|"No (Still Undecided)"| K{"Is block.timestamp > votingDeadline?"}
    K -->|"No"| L["Revert VotingStillOpen()"] --> Z
    K -->|"Yes (e.g. Exact 50% Tie at Expiry)"| H
```
