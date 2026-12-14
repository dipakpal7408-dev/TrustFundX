// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ITrustFundXTestTarget {
    function createCampaign(
        string calldata _title,
        string calldata _description,
        string calldata _category,
        string calldata _imageUrl,
        uint256 _goal,
        uint256 _deadline
    ) external returns (uint256);

    function contribute(uint256 _campaignId) external payable;

    function requestMilestone(
        uint256 _campaignId,
        string calldata _title,
        string calldata _description,
        uint256 _requestedAmount,
        uint256 _votingDuration
    ) external returns (uint256);

    function releaseFunds(uint256 _campaignId, uint256 _milestoneId) external;

    function claimRefund(uint256 _campaignId) external;
}

/**
 * @dev Test-only helper that attempts reentrancy when receiving ETH from TrustFundX.
 */
contract ReentrantAttacker {
    ITrustFundXTestTarget public immutable target;
    uint256 public attackCampaignId;
    uint256 public attackMilestoneId;
    bool public attackRefundMode;
    bool public reentryAttempted;
    bool public reentryBlocked;

    constructor(address _target) {
        target = ITrustFundXTestTarget(_target);
    }

    function createCampaignAsContract(
        string calldata _title,
        string calldata _description,
        string calldata _category,
        uint256 _goal,
        uint256 _deadline
    ) external returns (uint256) {
        return target.createCampaign(_title, _description, _category, "", _goal, _deadline);
    }

    function requestMilestoneAsContract(
        uint256 _campaignId,
        string calldata _title,
        string calldata _description,
        uint256 _requestedAmount,
        uint256 _votingDuration
    ) external returns (uint256) {
        return
            target.requestMilestone(
                _campaignId,
                _title,
                _description,
                _requestedAmount,
                _votingDuration
            );
    }

    function contributeAsContract(uint256 _campaignId) external payable {
        target.contribute{value: msg.value}(_campaignId);
    }

    function triggerReleaseAttack(uint256 _campaignId, uint256 _milestoneId) external {
        attackCampaignId = _campaignId;
        attackMilestoneId = _milestoneId;
        attackRefundMode = false;
        reentryAttempted = false;
        reentryBlocked = false;
        target.releaseFunds(_campaignId, _milestoneId);
    }

    function triggerRefundAttack(uint256 _campaignId) external {
        attackCampaignId = _campaignId;
        attackRefundMode = true;
        reentryAttempted = false;
        reentryBlocked = false;
        target.claimRefund(_campaignId);
    }

    receive() external payable {
        if (!reentryAttempted) {
            reentryAttempted = true;
            if (attackRefundMode) {
                try target.claimRefund(attackCampaignId) {} catch {
                    reentryBlocked = true;
                }
            } else {
                try target.releaseFunds(attackCampaignId, attackMilestoneId) {} catch {
                    reentryBlocked = true;
                }
            }
        }
    }
}

/**
 * @dev Test-only helper that always rejects incoming ETH transfers.
 */
contract RejectingEthReceiver {
    ITrustFundXTestTarget public immutable target;

    constructor(address _target) {
        target = ITrustFundXTestTarget(_target);
    }

    function createCampaignAsContract(
        string calldata _title,
        string calldata _description,
        string calldata _category,
        uint256 _goal,
        uint256 _deadline
    ) external returns (uint256) {
        return target.createCampaign(_title, _description, _category, "", _goal, _deadline);
    }

    function requestMilestoneAsContract(
        uint256 _campaignId,
        string calldata _title,
        string calldata _description,
        uint256 _requestedAmount,
        uint256 _votingDuration
    ) external returns (uint256) {
        return
            target.requestMilestone(
                _campaignId,
                _title,
                _description,
                _requestedAmount,
                _votingDuration
            );
    }

    function contributeAsContract(uint256 _campaignId) external payable {
        target.contribute{value: msg.value}(_campaignId);
    }

    function callReleaseFunds(uint256 _campaignId, uint256 _milestoneId) external {
        target.releaseFunds(_campaignId, _milestoneId);
    }

    function callClaimRefund(uint256 _campaignId) external {
        target.claimRefund(_campaignId);
    }

    receive() external payable {
        revert("Receiver rejects ETH");
    }
}
