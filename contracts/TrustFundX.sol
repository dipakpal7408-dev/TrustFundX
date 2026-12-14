// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title TrustFundX
 * @notice Academic testnet-only milestone-based crowdfunding escrow contract.
 * @dev Implements Phase 1 approved business rules:
 *      - Contribution-weighted voting (1 wei = 1 vote) against total eligible campaign funds.
 *      - Strict > 50% approval condition: yesVotes * 2 > eligibleVotingBase (exact 50% fails).
 *      - Eligible voting weights freeze when the fundraising deadline passes.
 *      - Creators cannot contribute to or vote on their own campaigns.
 *      - Maximum one pending milestone at a time per campaign; no cancellation function.
 *      - Pull-based 100% refunds for failed campaigns; ReentrancyGuard + CEI on all ETH transfers.
 */
contract TrustFundX is ReentrancyGuard {
    // -------------------------------------------------------------------------
    // Constants
    // -------------------------------------------------------------------------

    uint256 public constant MIN_VOTING_DURATION = 5 minutes;
    uint256 public constant MAX_VOTING_DURATION = 30 days;
    uint256 public constant DEFAULT_VOTING_DURATION = 3 days;

    uint256 public constant MAX_TITLE_BYTES = 120;
    uint256 public constant MAX_DESCRIPTION_BYTES = 1200;
    uint256 public constant MAX_CATEGORY_BYTES = 40;
    uint256 public constant MAX_IMAGE_URL_BYTES = 300;
    uint256 public constant MAX_MILESTONE_DESC_BYTES = 800;

    // -------------------------------------------------------------------------
    // Types & State
    // -------------------------------------------------------------------------

    enum MilestoneStatus {
        Pending,
        Approved,
        Rejected,
        Released
    }

    struct Campaign {
        uint256 id;
        address creator;
        string title;
        string description;
        string category;
        string imageUrl;
        uint256 goal;
        uint256 deadline;
        uint256 amountCollected;
        uint256 totalReleased;
        uint256 reservedAmount;
        uint256 createdAt;
        uint256 contributorCount;
        uint256 milestoneCount;
        bool hasPendingMilestone;
    }

    struct Milestone {
        uint256 id;
        string title;
        string description;
        uint256 requestedAmount;
        uint256 votingDeadline;
        uint256 createdAt;
        uint256 yesVotes;
        uint256 noVotes;
        MilestoneStatus status;
    }

    uint256 public campaignCount;

    mapping(uint256 => Campaign) private campaigns;
    mapping(uint256 => address[]) private campaignContributors;
    mapping(uint256 => mapping(address => uint256)) public contributions;
    mapping(uint256 => mapping(address => bool)) public refundClaimed;

    mapping(uint256 => mapping(uint256 => Milestone)) private milestones;
    mapping(uint256 => mapping(uint256 => mapping(address => bool))) public hasVoted;
    mapping(uint256 => mapping(uint256 => mapping(address => bool))) public voteChoice;

    // -------------------------------------------------------------------------
    // Events
    // -------------------------------------------------------------------------

    event CampaignCreated(
        uint256 indexed campaignId,
        address indexed creator,
        string title,
        uint256 goal,
        uint256 deadline
    );

    event ContributionReceived(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount,
        uint256 totalCollected
    );

    event MilestoneRequested(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        string title,
        uint256 requestedAmount,
        uint256 votingDeadline
    );

    event VoteSubmitted(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        address indexed voter,
        bool support,
        uint256 weight
    );

    event MilestoneApproved(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        uint256 yesVotes,
        uint256 noVotes,
        uint256 eligibleVotingBase
    );

    event MilestoneRejected(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        uint256 yesVotes,
        uint256 noVotes,
        uint256 eligibleVotingBase
    );

    event FundsReleased(
        uint256 indexed campaignId,
        uint256 indexed milestoneId,
        address indexed creator,
        uint256 amount
    );

    event RefundClaimed(
        uint256 indexed campaignId,
        address indexed contributor,
        uint256 amount
    );

    // -------------------------------------------------------------------------
    // Custom Errors
    // -------------------------------------------------------------------------

    error CampaignDoesNotExist();
    error MilestoneDoesNotExist();
    error InvalidTitle();
    error InvalidDescription();
    error InvalidCategory();
    error InvalidImageUrl();
    error InvalidGoal();
    error InvalidDeadline();
    error InvalidVotingDuration();
    error InvalidRequestedAmount();
    error ZeroContribution();
    error CreatorCannotContribute();
    error CreatorCannotVote();
    error OnlyCampaignCreator();
    error CampaignDeadlinePassed();
    error CampaignStillInFundingPeriod();
    error CampaignGoalNotReached();
    error CampaignGoalWasReached();
    error PendingMilestoneAlreadyExists();
    error InsufficientCampaignBalance();
    error NotAContributor();
    error MilestoneNotPending();
    error MilestoneNotApproved();
    error VotingDeadlinePassed();
    error VotingStillOpen();
    error AlreadyVoted();
    error RefundAlreadyClaimed();
    error NoContributionToRefund();
    error EthTransferFailed();
    error DirectEthNotAllowed();

    // -------------------------------------------------------------------------
    // Modifiers / Internal Guards
    // -------------------------------------------------------------------------

    modifier campaignExists(uint256 _campaignId) {
        if (_campaignId == 0 || _campaignId > campaignCount) revert CampaignDoesNotExist();
        _;
    }

    // -------------------------------------------------------------------------
    // Fallback Protection
    // -------------------------------------------------------------------------

    receive() external payable {
        revert DirectEthNotAllowed();
    }

    fallback() external payable {
        revert DirectEthNotAllowed();
    }

    // -------------------------------------------------------------------------
    // Campaign Creation & Contributions
    // -------------------------------------------------------------------------

    /**
     * @notice Create a new milestone-escrow crowdfunding campaign.
     * @param _title Short campaign title (1 to 120 bytes).
     * @param _description Project overview and goals (1 to 1200 bytes).
     * @param _category Campaign category label (1 to 40 bytes).
     * @param _imageUrl Optional external HTTPS/IPFS URL (0 to 300 bytes).
     * @param _goal Funding target in wei (must be > 0).
     * @param _deadline Unix timestamp when fundraising closes (must be > block.timestamp).
     * @return campaignId Unique ID assigned to the created campaign.
     */
    function createCampaign(
        string calldata _title,
        string calldata _description,
        string calldata _category,
        string calldata _imageUrl,
        uint256 _goal,
        uint256 _deadline
    ) external returns (uint256 campaignId) {
        if (bytes(_title).length == 0 || bytes(_title).length > MAX_TITLE_BYTES) revert InvalidTitle();
        if (bytes(_description).length == 0 || bytes(_description).length > MAX_DESCRIPTION_BYTES) {
            revert InvalidDescription();
        }
        if (bytes(_category).length == 0 || bytes(_category).length > MAX_CATEGORY_BYTES) revert InvalidCategory();
        if (bytes(_imageUrl).length > MAX_IMAGE_URL_BYTES) revert InvalidImageUrl();
        if (_goal == 0) revert InvalidGoal();
        if (_deadline <= block.timestamp) revert InvalidDeadline();

        campaignCount += 1;
        campaignId = campaignCount;

        Campaign storage c = campaigns[campaignId];
        c.id = campaignId;
        c.creator = msg.sender;
        c.title = _title;
        c.description = _description;
        c.category = _category;
        c.imageUrl = _imageUrl;
        c.goal = _goal;
        c.deadline = _deadline;
        c.createdAt = block.timestamp;

        emit CampaignCreated(campaignId, msg.sender, _title, _goal, _deadline);
    }

    /**
     * @notice Contribute test ETH to an active campaign before its deadline.
     * @param _campaignId Target campaign ID.
     */
    function contribute(uint256 _campaignId) external payable campaignExists(_campaignId) {
        Campaign storage c = campaigns[_campaignId];

        if (msg.sender == c.creator) revert CreatorCannotContribute();
        if (block.timestamp > c.deadline) revert CampaignDeadlinePassed();
        if (msg.value == 0) revert ZeroContribution();

        if (contributions[_campaignId][msg.sender] == 0) {
            c.contributorCount += 1;
            campaignContributors[_campaignId].push(msg.sender);
        }

        contributions[_campaignId][msg.sender] += msg.value;
        c.amountCollected += msg.value;

        emit ContributionReceived(_campaignId, msg.sender, msg.value, c.amountCollected);
    }

    // -------------------------------------------------------------------------
    // Milestone Submission, Voting & Fund Release
    // -------------------------------------------------------------------------

    /**
     * @notice Submit a milestone spending request after fundraising succeeds and closes.
     * @param _campaignId Target campaign ID.
     * @param _title Short milestone title (1 to 120 bytes).
     * @param _description Justification / deliverable summary (1 to 800 bytes).
     * @param _requestedAmount Amount in wei requested from available unreserved escrow balance.
     * @param _votingDuration Voting window in seconds (0 uses 3-day default; else 5 mins to 30 days).
     * @return milestoneId Unique milestone ID within the campaign.
     */
    function requestMilestone(
        uint256 _campaignId,
        string calldata _title,
        string calldata _description,
        uint256 _requestedAmount,
        uint256 _votingDuration
    ) external campaignExists(_campaignId) returns (uint256 milestoneId) {
        Campaign storage c = campaigns[_campaignId];

        if (msg.sender != c.creator) revert OnlyCampaignCreator();
        if (block.timestamp <= c.deadline) revert CampaignStillInFundingPeriod();
        if (c.amountCollected < c.goal) revert CampaignGoalNotReached();
        if (c.hasPendingMilestone) revert PendingMilestoneAlreadyExists();

        if (bytes(_title).length == 0 || bytes(_title).length > MAX_TITLE_BYTES) revert InvalidTitle();
        if (bytes(_description).length == 0 || bytes(_description).length > MAX_MILESTONE_DESC_BYTES) {
            revert InvalidDescription();
        }
        if (_requestedAmount == 0 || _requestedAmount > (c.amountCollected - c.totalReleased - c.reservedAmount)) {
            revert InvalidRequestedAmount();
        }

        uint256 votingDeadline = block.timestamp +
            (_votingDuration == 0 ? DEFAULT_VOTING_DURATION : _votingDuration);
        if (
            _votingDuration != 0 &&
            (_votingDuration < MIN_VOTING_DURATION || _votingDuration > MAX_VOTING_DURATION)
        ) {
            revert InvalidVotingDuration();
        }

        c.milestoneCount += 1;
        milestoneId = c.milestoneCount;
        c.hasPendingMilestone = true;

        Milestone storage m = milestones[_campaignId][milestoneId];
        m.id = milestoneId;
        m.title = _title;
        m.description = _description;
        m.requestedAmount = _requestedAmount;
        m.votingDeadline = votingDeadline;
        m.createdAt = block.timestamp;
        m.status = MilestoneStatus.Pending;

        emit MilestoneRequested(_campaignId, milestoneId, _title, _requestedAmount, votingDeadline);
    }

    /**
     * @notice Cast a contribution-weighted vote on a pending milestone (1 wei = 1 vote).
     * @param _campaignId Target campaign ID.
     * @param _milestoneId Target milestone ID.
     * @param _support True to approve release, false to reject.
     */
    function voteOnMilestone(
        uint256 _campaignId,
        uint256 _milestoneId,
        bool _support
    ) external campaignExists(_campaignId) {
        Campaign storage c = campaigns[_campaignId];
        if (_milestoneId == 0 || _milestoneId > c.milestoneCount) revert MilestoneDoesNotExist();
        if (msg.sender == c.creator) revert CreatorCannotVote();

        uint256 weight = contributions[_campaignId][msg.sender];
        if (weight == 0) revert NotAContributor();

        Milestone storage m = milestones[_campaignId][_milestoneId];
        if (m.status != MilestoneStatus.Pending) revert MilestoneNotPending();
        if (block.timestamp > m.votingDeadline) revert VotingDeadlinePassed();
        if (hasVoted[_campaignId][_milestoneId][msg.sender]) revert AlreadyVoted();

        hasVoted[_campaignId][_milestoneId][msg.sender] = true;
        voteChoice[_campaignId][_milestoneId][msg.sender] = _support;

        if (_support) {
            m.yesVotes += weight;
        } else {
            m.noVotes += weight;
        }

        emit VoteSubmitted(_campaignId, _milestoneId, msg.sender, _support, weight);
    }

    /**
     * @notice Finalize a pending milestone after deadline expiry or once mathematically decided.
     * @dev Enforces strict > 50% approval: yesVotes * 2 > eligibleVotingBase.
     *      Exact 50% (yesVotes * 2 == eligibleVotingBase) fails and transitions to Rejected after deadline.
     * @param _campaignId Target campaign ID.
     * @param _milestoneId Target milestone ID.
     */
    function finalizeMilestone(uint256 _campaignId, uint256 _milestoneId)
        external
        campaignExists(_campaignId)
    {
        Campaign storage c = campaigns[_campaignId];
        if (_milestoneId == 0 || _milestoneId > c.milestoneCount) revert MilestoneDoesNotExist();

        Milestone storage m = milestones[_campaignId][_milestoneId];
        if (m.status != MilestoneStatus.Pending) revert MilestoneNotPending();

        uint256 eligibleBase = c.amountCollected;
        bool approved = m.yesVotes * 2 > eligibleBase;
        bool mathematicallyRejected = (eligibleBase - m.noVotes) * 2 <= eligibleBase;
        bool deadlineExpired = block.timestamp > m.votingDeadline;

        if (!deadlineExpired && !approved && !mathematicallyRejected) {
            revert VotingStillOpen();
        }

        c.hasPendingMilestone = false;

        if (approved) {
            m.status = MilestoneStatus.Approved;
            c.reservedAmount += m.requestedAmount;
            emit MilestoneApproved(_campaignId, _milestoneId, m.yesVotes, m.noVotes, eligibleBase);
        } else {
            m.status = MilestoneStatus.Rejected;
            emit MilestoneRejected(_campaignId, _milestoneId, m.yesVotes, m.noVotes, eligibleBase);
        }
    }

    /**
     * @notice Release approved milestone funds to the campaign creator.
     * @dev Protected by ReentrancyGuard and Checks-Effects-Interactions pattern.
     * @param _campaignId Target campaign ID.
     * @param _milestoneId Target milestone ID.
     */
    function releaseFunds(uint256 _campaignId, uint256 _milestoneId)
        external
        nonReentrant
        campaignExists(_campaignId)
    {
        Campaign storage c = campaigns[_campaignId];
        if (_milestoneId == 0 || _milestoneId > c.milestoneCount) revert MilestoneDoesNotExist();
        if (msg.sender != c.creator) revert OnlyCampaignCreator();

        Milestone storage m = milestones[_campaignId][_milestoneId];
        if (m.status != MilestoneStatus.Approved) revert MilestoneNotApproved();

        uint256 amount = m.requestedAmount;
        if (c.totalReleased + amount > c.amountCollected) revert InsufficientCampaignBalance();

        // Effects before interaction
        m.status = MilestoneStatus.Released;
        c.reservedAmount -= amount;
        c.totalReleased += amount;

        // Interaction
        (bool sent, ) = payable(c.creator).call{value: amount}("");
        if (!sent) revert EthTransferFailed();

        emit FundsReleased(_campaignId, _milestoneId, c.creator, amount);
    }

    // -------------------------------------------------------------------------
    // Pull-Based 100% Refund Mechanism
    // -------------------------------------------------------------------------

    /**
     * @notice Claim a 100% refund of contributed test ETH when a campaign misses its goal after deadline.
     * @dev Uses pull-payment pattern with ReentrancyGuard and Checks-Effects-Interactions.
     * @param _campaignId Failed campaign ID.
     */
    function claimRefund(uint256 _campaignId) external nonReentrant campaignExists(_campaignId) {
        Campaign storage c = campaigns[_campaignId];

        if (block.timestamp <= c.deadline) revert CampaignStillInFundingPeriod();
        if (c.amountCollected >= c.goal) revert CampaignGoalWasReached();
        if (refundClaimed[_campaignId][msg.sender]) revert RefundAlreadyClaimed();

        uint256 refundAmount = contributions[_campaignId][msg.sender];
        if (refundAmount == 0) revert NoContributionToRefund();

        // Effects before interaction
        refundClaimed[_campaignId][msg.sender] = true;

        // Interaction
        (bool sent, ) = payable(msg.sender).call{value: refundAmount}("");
        if (!sent) revert EthTransferFailed();

        emit RefundClaimed(_campaignId, msg.sender, refundAmount);
    }

    // -------------------------------------------------------------------------
    // View Helpers
    // -------------------------------------------------------------------------

    function getCampaign(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (Campaign memory)
    {
        return campaigns[_campaignId];
    }

    function getMilestone(uint256 _campaignId, uint256 _milestoneId)
        external
        view
        campaignExists(_campaignId)
        returns (Milestone memory)
    {
        if (_milestoneId == 0 || _milestoneId > campaigns[_campaignId].milestoneCount) {
            revert MilestoneDoesNotExist();
        }
        return milestones[_campaignId][_milestoneId];
    }

    function getAvailableBalance(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (uint256)
    {
        Campaign storage c = campaigns[_campaignId];
        return c.amountCollected - c.totalReleased - c.reservedAmount;
    }

    function getCampaignContributors(uint256 _campaignId)
        external
        view
        campaignExists(_campaignId)
        returns (address[] memory)
    {
        return campaignContributors[_campaignId];
    }

    function isMilestoneStrictlyApproved(uint256 _campaignId, uint256 _milestoneId)
        external
        view
        campaignExists(_campaignId)
        returns (bool)
    {
        Campaign storage c = campaigns[_campaignId];
        if (_milestoneId == 0 || _milestoneId > c.milestoneCount) revert MilestoneDoesNotExist();
        Milestone storage m = milestones[_campaignId][_milestoneId];
        return c.amountCollected > 0 && m.yesVotes * 2 > c.amountCollected;
    }
}
