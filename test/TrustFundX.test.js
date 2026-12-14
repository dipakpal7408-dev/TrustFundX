const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, loadFixture } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("TrustFundX Smart Contract — Comprehensive Phase 4 Suite", function () {
  const ONE_ETH = ethers.parseEther("1");
  const TWO_ETH = ethers.parseEther("2");
  const HALF_ETH = ethers.parseEther("0.5");
  const FIVE_MINS = 5 * 60;
  const THREE_DAYS = 3 * 24 * 60 * 60;
  const THIRTY_DAYS = 30 * 24 * 60 * 60;
  const SEVEN_DAYS = 7 * 24 * 60 * 60;

  async function deployTrustFundXFixture() {
    const [owner, creator, alice, bob, charlie, outsider] = await ethers.getSigners();
    const TrustFundX = await ethers.getContractFactory("TrustFundX");
    const trustFundX = await TrustFundX.deploy();
    await trustFundX.waitForDeployment();
    return { trustFundX, owner, creator, alice, bob, charlie, outsider };
  }

  async function createFundedCampaignFixture() {
    const base = await deployTrustFundXFixture();
    const { trustFundX, creator, alice, bob } = base;
    const now = await time.latest();
    const deadline = now + SEVEN_DAYS;

    await trustFundX
      .connect(creator)
      .createCampaign(
        "Solar Micro-Grid Kit",
        "Engineering lab bench for student renewable power testing.",
        "Clean Energy",
        "https://example.org/solar.png",
        TWO_ETH,
        deadline
      );

    await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });
    await trustFundX.connect(bob).contribute(1, { value: ONE_ETH });

    // Advance past fundraising deadline so weights freeze and milestones unlock
    await time.increaseTo(deadline + 1);

    return { ...base, campaignId: 1, deadline };
  }

  // =========================================================================
  // 1. Campaign Creation, Validation & No Cancellation (Rules 9 & 11)
  // =========================================================================
  describe("Campaign Creation, Validation & Immutability", function () {
    it("creates a campaign with valid inputs and emits CampaignCreated", async function () {
      const { trustFundX, creator } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;

      await expect(
        trustFundX
          .connect(creator)
          .createCampaign("Braille Reader", "Open hardware Braille reader.", "Open Source", "", TWO_ETH, deadline)
      )
        .to.emit(trustFundX, "CampaignCreated")
        .withArgs(1, creator.address, "Braille Reader", TWO_ETH, deadline);

      expect(await trustFundX.campaignCount()).to.equal(1);
      const c = await trustFundX.getCampaign(1);
      expect(c.creator).to.equal(creator.address);
      expect(c.goal).to.equal(TWO_ETH);
      expect(c.deadline).to.equal(deadline);
      expect(c.amountCollected).to.equal(0);
      expect(c.totalReleased).to.equal(0);
      expect(c.reservedAmount).to.equal(0);
      expect(c.hasPendingMilestone).to.equal(false);
    });

    it("rejects invalid title, description, category, and oversized imageUrl", async function () {
      const { trustFundX, creator } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;

      await expect(
        trustFundX.connect(creator).createCampaign("", "Valid desc", "Education", "", ONE_ETH, deadline)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidTitle");

      await expect(
        trustFundX.connect(creator).createCampaign("A".repeat(121), "Valid desc", "Education", "", ONE_ETH, deadline)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidTitle");

      await expect(
        trustFundX.connect(creator).createCampaign("Valid", "", "Education", "", ONE_ETH, deadline)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidDescription");

      await expect(
        trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "", "", ONE_ETH, deadline)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidCategory");

      await expect(
        trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "Education", "x".repeat(301), ONE_ETH, deadline)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidImageUrl");
    });

    it("rejects zero goal and past/present deadline", async function () {
      const { trustFundX, creator } = await loadFixture(deployTrustFundXFixture);
      const now = await time.latest();

      await expect(
        trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "Education", "", 0, now + SEVEN_DAYS)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidGoal");

      await expect(
        trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "Education", "", ONE_ETH, now)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidDeadline");
    });

    it("Rule #11: exposes no campaign cancellation function on contract ABI", async function () {
      const { trustFundX } = await loadFixture(deployTrustFundXFixture);
      expect(trustFundX.cancelCampaign).to.equal(undefined);
      const fnNames = trustFundX.interface.fragments
        .filter((f) => f.type === "function")
        .map((f) => f.name.toLowerCase());
      expect(fnNames.some((n) => n.includes("cancel"))).to.equal(false);
    });

    it("reverts CampaignDoesNotExist for invalid campaign IDs", async function () {
      const { trustFundX, alice } = await loadFixture(deployTrustFundXFixture);
      await expect(trustFundX.getCampaign(0)).to.be.revertedWithCustomError(trustFundX, "CampaignDoesNotExist");
      await expect(trustFundX.connect(alice).contribute(99, { value: ONE_ETH })).to.be.revertedWithCustomError(
        trustFundX,
        "CampaignDoesNotExist"
      );
    });
  });

  // =========================================================================
  // 2. Contributions, Accounting, Boundaries & Freezing (Rules 3, 7/12, 9)
  // =========================================================================
  describe("Contributions, Boundaries & Direct Transfer Rejection", function () {
    it("accepts single and multiple contributions, tracks contributors accurately, and emits events", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;
      await trustFundX.connect(creator).createCampaign("Water IoT", "Water quality buoys.", "Healthcare", "", TWO_ETH, deadline);

      await expect(trustFundX.connect(alice).contribute(1, { value: HALF_ETH }))
        .to.emit(trustFundX, "ContributionReceived")
        .withArgs(1, alice.address, HALF_ETH, HALF_ETH);

      // Repeat contribution from Alice should accumulate wei without duplicating contributorCount
      await trustFundX.connect(alice).contribute(1, { value: HALF_ETH });
      await trustFundX.connect(bob).contribute(1, { value: ethers.parseEther("1.5") });

      const c = await trustFundX.getCampaign(1);
      expect(c.amountCollected).to.equal(ethers.parseEther("2.5"));
      expect(c.contributorCount).to.equal(2);
      expect(await trustFundX.contributions(1, alice.address)).to.equal(ONE_ETH);
      expect(await trustFundX.getAvailableBalance(1)).to.equal(ethers.parseEther("2.5"));
      expect(await trustFundX.getCampaignContributors(1)).to.deep.equal([alice.address, bob.address]);
    });

    it("rejects zero-value contributions", async function () {
      const { trustFundX, creator, alice } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;
      await trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "Education", "", ONE_ETH, deadline);

      await expect(trustFundX.connect(alice).contribute(1, { value: 0 })).to.be.revertedWithCustomError(
        trustFundX,
        "ZeroContribution"
      );
    });

    it("Rule #3: blocks campaign creator from contributing to own campaign", async function () {
      const { trustFundX, creator } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;
      await trustFundX.connect(creator).createCampaign("Valid", "Valid desc", "Education", "", ONE_ETH, deadline);

      await expect(trustFundX.connect(creator).contribute(1, { value: ONE_ETH })).to.be.revertedWithCustomError(
        trustFundX,
        "CreatorCannotContribute"
      );
    });

    it("Rule #9 & Weight Freezing: accepts contribution exactly at deadline and rejects 1s after", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Exact Boundary", "Boundary test", "Research", "", ONE_ETH, deadline);

      await time.setNextBlockTimestamp(deadline);
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });

      const c = await trustFundX.getCampaign(1);
      expect(c.amountCollected).to.equal(ONE_ETH);
      expect(c.amountCollected >= c.goal).to.equal(true);

      await time.setNextBlockTimestamp(deadline + 1);
      await expect(trustFundX.connect(bob).contribute(1, { value: HALF_ETH })).to.be.revertedWithCustomError(
        trustFundX,
        "CampaignDeadlinePassed"
      );
    });

    it("rejects direct ETH transfers and invalid fallback calls with ETH", async function () {
      const { trustFundX, alice } = await loadFixture(deployTrustFundXFixture);
      const addr = await trustFundX.getAddress();

      await expect(alice.sendTransaction({ to: addr, value: HALF_ETH })).to.be.revertedWithCustomError(
        trustFundX,
        "DirectEthNotAllowed"
      );

      await expect(
        alice.sendTransaction({ to: addr, value: HALF_ETH, data: "0x12345678" })
      ).to.be.revertedWithCustomError(trustFundX, "DirectEthNotAllowed");
    });
  });

  // =========================================================================
  // 3. Milestone Requests & Boundaries (Rules 4, 6, 7 & Decision B1)
  // =========================================================================
  describe("Milestone Requests, Duration Bounds & Single-Pending Limit", function () {
    it("Decision B1: blocks milestone requests before campaign deadline even when goal is reached", async function () {
      const { trustFundX, creator, alice } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + SEVEN_DAYS;
      await trustFundX.connect(creator).createCampaign("Early Goal", "Goal met early", "Education", "", ONE_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Buy materials", HALF_ETH, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "CampaignStillInFundingPeriod");
    });

    it("blocks milestone request on failed campaign and blocks non-creator requests", async function () {
      const { trustFundX, creator, alice } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 500;
      await trustFundX.connect(creator).createCampaign("Failed Camp", "Will miss goal", "Education", "", TWO_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: HALF_ETH });
      await time.increaseTo(deadline + 1);

      await expect(
        trustFundX.connect(alice).requestMilestone(1, "M1", "Unauthorized", HALF_ETH, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "OnlyCampaignCreator");

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Goal not met", HALF_ETH, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "CampaignGoalNotReached");
    });

    it("Rule #4: enforces voting duration bounds (5m–30d) and applies 3-day default when 0 passed", async function () {
      const { trustFundX, creator } = await loadFixture(createFundedCampaignFixture);

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Too short", HALF_ETH, FIVE_MINS - 1)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidVotingDuration");

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Too long", HALF_ETH, THIRTY_DAYS + 1)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidVotingDuration");

      const tx = await trustFundX.connect(creator).requestMilestone(1, "M1", "Default 3 days", HALF_ETH, 0);
      const receipt = await tx.wait();
      const block = await ethers.provider.getBlock(receipt.blockNumber);
      const m = await trustFundX.getMilestone(1, 1);
      expect(m.votingDeadline).to.equal(BigInt(block.timestamp) + BigInt(THREE_DAYS));

      // Advance past M1 deadline, finalize as Rejected, then verify exact 5m and 30d bounds work
      await time.increaseTo(Number(m.votingDeadline) + 1);
      await trustFundX.finalizeMilestone(1, 1);

      const txMin = await trustFundX.connect(creator).requestMilestone(1, "M2", "Exact 5 mins", HALF_ETH, FIVE_MINS);
      const blockMin = await ethers.provider.getBlock((await txMin.wait()).blockNumber);
      const m2 = await trustFundX.getMilestone(1, 2);
      expect(m2.votingDeadline).to.equal(BigInt(blockMin.timestamp) + BigInt(FIVE_MINS));

      await time.increaseTo(Number(m2.votingDeadline) + 1);
      await trustFundX.finalizeMilestone(1, 2);

      const txMax = await trustFundX.connect(creator).requestMilestone(1, "M3", "Exact 30 days", HALF_ETH, THIRTY_DAYS);
      const blockMax = await ethers.provider.getBlock((await txMax.wait()).blockNumber);
      const m3 = await trustFundX.getMilestone(1, 3);
      expect(m3.votingDeadline).to.equal(BigInt(blockMax.timestamp) + BigInt(THIRTY_DAYS));
    });

    it("Rule #7 & Rule #6: validates requested amount and blocks >1 pending milestone", async function () {
      const { trustFundX, creator } = await loadFixture(createFundedCampaignFixture);

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Zero req", 0, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidRequestedAmount");

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Over balance", TWO_ETH + 1n, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidRequestedAmount");

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M1", "Valid request", ONE_ETH, FIVE_MINS)
      ).to.emit(trustFundX, "MilestoneRequested");

      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M2", "Second pending", HALF_ETH, FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "PendingMilestoneAlreadyExists");
    });
  });

  // =========================================================================
  // 4. Contribution-Weighted Voting & Strict >50% Rules (Rules 1,2,3,5,8,12)
  // =========================================================================
  describe("Voting, Strict >50% Math & Finalization", function () {
    it("Rules #2, #3, #12: allows post-deadline weighted voting and rejects creator/non-backer/duplicates", async function () {
      const { trustFundX, creator, alice, outsider } = await loadFixture(createFundedCampaignFixture);
      await trustFundX.connect(creator).requestMilestone(1, "M1", "Phase 1 hardware", ONE_ETH, FIVE_MINS);

      await expect(trustFundX.connect(creator).voteOnMilestone(1, 1, true)).to.be.revertedWithCustomError(
        trustFundX,
        "CreatorCannotVote"
      );

      await expect(trustFundX.connect(outsider).voteOnMilestone(1, 1, true)).to.be.revertedWithCustomError(
        trustFundX,
        "NotAContributor"
      );

      await expect(trustFundX.connect(alice).voteOnMilestone(1, 1, true))
        .to.emit(trustFundX, "VoteSubmitted")
        .withArgs(1, 1, alice.address, true, ONE_ETH);

      await expect(trustFundX.connect(alice).voteOnMilestone(1, 1, false)).to.be.revertedWithCustomError(
        trustFundX,
        "AlreadyVoted"
      );
    });

    it("rejects voting after voting deadline and rejects voting after finalization", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(createFundedCampaignFixture);
      await trustFundX.connect(creator).requestMilestone(1, "M1", "Phase 1 hardware", ONE_ETH, FIVE_MINS);
      const m = await trustFundX.getMilestone(1, 1);

      // Move 1 second past voting deadline
      await time.increaseTo(Number(m.votingDeadline) + 1);
      await expect(trustFundX.connect(alice).voteOnMilestone(1, 1, true)).to.be.revertedWithCustomError(
        trustFundX,
        "VotingDeadlinePassed"
      );

      // Finalize rejected milestone; check cannot vote afterward
      await trustFundX.finalizeMilestone(1, 1);
      await expect(trustFundX.connect(bob).voteOnMilestone(1, 1, true)).to.be.revertedWithCustomError(
        trustFundX,
        "MilestoneNotPending"
      );
    });

    it("CRITICAL RULE: exact 50% YES votes (yesVotes * 2 == eligibleBase) MUST FAIL", async function () {
      const { trustFundX, creator, alice } = await loadFixture(createFundedCampaignFixture);
      await trustFundX.connect(creator).requestMilestone(1, "M1", "Exact 50% tie test", ONE_ETH, FIVE_MINS);

      // Alice has 1 ETH out of 2 ETH total eligible base = exactly 50%
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);
      expect(await trustFundX.isMilestoneStrictlyApproved(1, 1)).to.equal(false);

      // Cannot finalize early while Bob (other 50%) might still vote YES
      await expect(trustFundX.finalizeMilestone(1, 1)).to.be.revertedWithCustomError(
        trustFundX,
        "VotingStillOpen"
      );

      // Once voting deadline expires at exact 50%, milestone MUST transition to Rejected
      const m = await trustFundX.getMilestone(1, 1);
      await time.increaseTo(Number(m.votingDeadline) + 1);

      await expect(trustFundX.finalizeMilestone(1, 1))
        .to.emit(trustFundX, "MilestoneRejected")
        .withArgs(1, 1, ONE_ETH, 0, TWO_ETH);

      const finalized = await trustFundX.getMilestone(1, 1);
      expect(finalized.status).to.equal(2); // MilestoneStatus.Rejected
    });

    it("Rule #1: all-eligible denominator rejects low-turnout <50% vote even if 100% of active voters vote YES", async function () {
      const { trustFundX, creator, alice, bob, charlie } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Quorum Test", "Denominator test", "Research", "", TWO_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: ethers.parseEther("0.4") });
      await trustFundX.connect(bob).contribute(1, { value: ethers.parseEther("0.8") });
      await trustFundX.connect(charlie).contribute(1, { value: ethers.parseEther("0.8") });
      await time.increaseTo(deadline + 1);

      await trustFundX.connect(creator).requestMilestone(1, "M1", "Test", HALF_ETH, FIVE_MINS);
      // Only Alice (0.4 ETH out of 2.0 ETH) votes YES -> 100% of cast votes, 20% of eligible base
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);

      const m = await trustFundX.getMilestone(1, 1);
      await time.increaseTo(Number(m.votingDeadline) + 1);

      await expect(trustFundX.finalizeMilestone(1, 1)).to.emit(trustFundX, "MilestoneRejected");
    });

    it("handles odd-wei rounding edge case strictly (50/101 wei fails, 51/101 wei passes) and early rejection", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Wei Precision", "Odd wei check", "Open Source", "", 101n, deadline);

      // Total eligible = 101 wei (Alice = 50 wei, Bob = 51 wei)
      await trustFundX.connect(alice).contribute(1, { value: 50n });
      await trustFundX.connect(bob).contribute(1, { value: 51n });
      await time.increaseTo(deadline + 1);

      // Milestone 1: Alice votes YES (50 wei), Bob votes NO (51 wei) -> early mathematical rejection!
      await trustFundX.connect(creator).requestMilestone(1, "M1", "50/101 test", 40n, FIVE_MINS);
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);
      expect(await trustFundX.isMilestoneStrictlyApproved(1, 1)).to.equal(false);

      await trustFundX.connect(bob).voteOnMilestone(1, 1, false);
      await expect(trustFundX.finalizeMilestone(1, 1))
        .to.emit(trustFundX, "MilestoneRejected")
        .withArgs(1, 1, 50n, 51n, 101n);

      // Rejected milestone clears hasPendingMilestone so creator can submit M2
      // Milestone 2: Bob votes YES (51 wei * 2 = 102 > 101) -> strictly >50% PASSES immediately!
      await trustFundX.connect(creator).requestMilestone(1, "M2", "51/101 test", 60n, FIVE_MINS);
      await trustFundX.connect(bob).voteOnMilestone(1, 2, true);
      expect(await trustFundX.isMilestoneStrictlyApproved(1, 2)).to.equal(true);

      await expect(trustFundX.finalizeMilestone(1, 2))
        .to.emit(trustFundX, "MilestoneApproved")
        .withArgs(1, 2, 51n, 0, 101n);
    });
  });

  // =========================================================================
  // 5. Fund Release, reservedAmount Over-Commitment & Multi-Milestone Accounting
  // =========================================================================
  describe("Fund Release & reservedAmount Accounting", function () {
    it("releases approved funds only to creator, blocks unauthorized/duplicate releases", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(createFundedCampaignFixture);
      await trustFundX.connect(creator).requestMilestone(1, "M1", "Hardware", ONE_ETH, FIVE_MINS);

      // Cannot release while Pending
      await expect(trustFundX.connect(creator).releaseFunds(1, 1)).to.be.revertedWithCustomError(
        trustFundX,
        "MilestoneNotApproved"
      );

      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);
      await trustFundX.connect(bob).voteOnMilestone(1, 1, true);
      await trustFundX.finalizeMilestone(1, 1);

      // Non-creator cannot release
      await expect(trustFundX.connect(alice).releaseFunds(1, 1)).to.be.revertedWithCustomError(
        trustFundX,
        "OnlyCampaignCreator"
      );

      // Creator releases 1 ETH
      const releaseTx = await trustFundX.connect(creator).releaseFunds(1, 1);
      await expect(releaseTx).to.changeEtherBalances([trustFundX, creator], [-ONE_ETH, ONE_ETH]);
      await expect(releaseTx)
        .to.emit(trustFundX, "FundsReleased")
        .withArgs(1, 1, creator.address, ONE_ETH);

      // Duplicate release blocked
      await expect(trustFundX.connect(creator).releaseFunds(1, 1)).to.be.revertedWithCustomError(
        trustFundX,
        "MilestoneNotApproved"
      );

      const c = await trustFundX.getCampaign(1);
      expect(c.totalReleased).to.equal(ONE_ETH);
      expect(c.reservedAmount).to.equal(0);
      expect(await trustFundX.getAvailableBalance(1)).to.equal(ONE_ETH);
    });

    it("prevents over-commitment via reservedAmount when Approved milestone is unreleased", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Reserve Guard", "Test reservedAmount", "Research", "", TWO_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: ethers.parseEther("1.2") });
      await trustFundX.connect(bob).contribute(1, { value: ethers.parseEther("0.8") });
      await time.increaseTo(deadline + 1);

      // M1 requests 1.2 ETH and is Approved (not yet released!) -> reservedAmount = 1.2 ETH, available = 0.8 ETH
      await trustFundX.connect(creator).requestMilestone(1, "M1", "Phase 1", ethers.parseEther("1.2"), FIVE_MINS);
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true); // 1.2 * 2 = 2.4 > 2.0
      await trustFundX.finalizeMilestone(1, 1);

      expect(await trustFundX.getAvailableBalance(1)).to.equal(ethers.parseEther("0.8"));

      // Attempting M2 for 0.9 ETH MUST revert because 1.2 ETH is already reserved!
      await expect(
        trustFundX.connect(creator).requestMilestone(1, "M2", "Over-commit", ethers.parseEther("0.9"), FIVE_MINS)
      ).to.be.revertedWithCustomError(trustFundX, "InvalidRequestedAmount");

      // M2 for exact remaining 0.8 ETH succeeds, approves, and both release cleanly
      await trustFundX.connect(creator).requestMilestone(1, "M2", "Exact remaining", ethers.parseEther("0.8"), FIVE_MINS);
      await trustFundX.connect(alice).voteOnMilestone(1, 2, true);
      await trustFundX.finalizeMilestone(1, 2);

      await expect(trustFundX.connect(creator).releaseFunds(1, 1)).to.changeEtherBalance(
        creator,
        ethers.parseEther("1.2")
      );
      await expect(trustFundX.connect(creator).releaseFunds(1, 2)).to.changeEtherBalance(
        creator,
        ethers.parseEther("0.8")
      );

      expect(await ethers.provider.getBalance(await trustFundX.getAddress())).to.equal(0);
      expect(await trustFundX.getAvailableBalance(1)).to.equal(0);
    });
  });

  // =========================================================================
  // 6. Failed Campaign 100% Pull-Based Refunds (Rule 10)
  // =========================================================================
  describe("Pull-Based Refunds on Failed Campaigns", function () {
    it("blocks refunds while active or when goal is reached", async function () {
      const { trustFundX, creator, alice } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Active/Success", "Refund checks", "Community", "", ONE_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });

      await expect(trustFundX.connect(alice).claimRefund(1)).to.be.revertedWithCustomError(
        trustFundX,
        "CampaignStillInFundingPeriod"
      );

      await time.increaseTo(deadline + 1);
      await expect(trustFundX.connect(alice).claimRefund(1)).to.be.revertedWithCustomError(
        trustFundX,
        "CampaignGoalWasReached"
      );
    });

    it("Rule #10: refunds 100% across repeat contributions and blocks duplicates/non-backers", async function () {
      const { trustFundX, creator, alice, bob, outsider } = await loadFixture(deployTrustFundXFixture);
      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Failed Goal", "Misses 3 ETH goal", "Community", "", ethers.parseEther("3"), deadline);

      await trustFundX.connect(alice).contribute(1, { value: HALF_ETH });
      await trustFundX.connect(alice).contribute(1, { value: HALF_ETH }); // Total 1.0 ETH
      await trustFundX.connect(bob).contribute(1, { value: HALF_ETH });   // Total 0.5 ETH
      await time.increaseTo(deadline + 1);

      await expect(trustFundX.connect(outsider).claimRefund(1)).to.be.revertedWithCustomError(
        trustFundX,
        "NoContributionToRefund"
      );

      const aliceRefundTx = await trustFundX.connect(alice).claimRefund(1);
      await expect(aliceRefundTx).to.changeEtherBalances([trustFundX, alice], [-ONE_ETH, ONE_ETH]);
      await expect(aliceRefundTx)
        .to.emit(trustFundX, "RefundClaimed")
        .withArgs(1, alice.address, ONE_ETH);

      await expect(trustFundX.connect(alice).claimRefund(1)).to.be.revertedWithCustomError(
        trustFundX,
        "RefundAlreadyClaimed"
      );

      await expect(trustFundX.connect(bob).claimRefund(1)).to.changeEtherBalances(
        [trustFundX, bob],
        [-HALF_ETH, HALF_ETH]
      );

      expect(await ethers.provider.getBalance(await trustFundX.getAddress())).to.equal(0);
    });
  });

  // =========================================================================
  // 7. Security: Reentrancy, Failed ETH Transfers & Multi-Campaign Isolation
  // =========================================================================
  describe("Security: ReentrancyGuard, Failed Transfers & Cross-Campaign Isolation", function () {
    it("blocks reentrancy attacks on releaseFunds (ReentrancyGuard + CEI)", async function () {
      const { trustFundX, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const Attacker = await ethers.getContractFactory("ReentrantAttacker");
      const attacker = await Attacker.deploy(await trustFundX.getAddress());
      const attackerAddr = await attacker.getAddress();

      const deadline = (await time.latest()) + 1000;
      await attacker.createCampaignAsContract("Attack Camp", "Reentrancy release test", "Research", ONE_ETH, deadline);
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });
      await trustFundX.connect(bob).contribute(1, { value: ONE_ETH });
      await time.increaseTo(deadline + 1);

      await attacker.requestMilestoneAsContract(1, "M1", "Withdraw 1 ETH", ONE_ETH, FIVE_MINS);
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);
      await trustFundX.connect(bob).voteOnMilestone(1, 1, true);
      await trustFundX.finalizeMilestone(1, 1);

      await attacker.triggerReleaseAttack(1, 1);

      expect(await attacker.reentryAttempted()).to.equal(true);
      expect(await attacker.reentryBlocked()).to.equal(true);
      // Only 1 ETH was paid to attacker, 1 ETH remains safely escrowed
      expect(await ethers.provider.getBalance(attackerAddr)).to.equal(ONE_ETH);
      expect(await ethers.provider.getBalance(await trustFundX.getAddress())).to.equal(ONE_ETH);
      expect((await trustFundX.getCampaign(1)).totalReleased).to.equal(ONE_ETH);
    });

    it("blocks reentrancy attacks on claimRefund (ReentrancyGuard + CEI)", async function () {
      const { trustFundX, creator, alice } = await loadFixture(deployTrustFundXFixture);
      const Attacker = await ethers.getContractFactory("ReentrantAttacker");
      const attacker = await Attacker.deploy(await trustFundX.getAddress());
      const attackerAddr = await attacker.getAddress();

      const deadline = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Failed Camp", "Reentrancy refund test", "Research", "", ethers.parseEther("5"), deadline);
      await attacker.contributeAsContract(1, { value: ONE_ETH });
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });
      await time.increaseTo(deadline + 1);

      await attacker.triggerRefundAttack(1);

      expect(await attacker.reentryAttempted()).to.equal(true);
      expect(await attacker.reentryBlocked()).to.equal(true);
      expect(await ethers.provider.getBalance(attackerAddr)).to.equal(ONE_ETH);
      expect(await ethers.provider.getBalance(await trustFundX.getAddress())).to.equal(ONE_ETH);
      expect(await trustFundX.refundClaimed(1, attackerAddr)).to.equal(true);

      // Honest contributor Alice still receives her full 1 ETH refund
      await expect(trustFundX.connect(alice).claimRefund(1)).to.changeEtherBalance(alice, ONE_ETH);
    });

    it("maintains consistent state when releaseFunds or claimRefund ETH transfer fails", async function () {
      const { trustFundX, creator, alice, bob } = await loadFixture(deployTrustFundXFixture);
      const Rejecter = await ethers.getContractFactory("RejectingEthReceiver");
      const rejecter = await Rejecter.deploy(await trustFundX.getAddress());
      const rejecterAddr = await rejecter.getAddress();

      // Campaign 1: creator contract rejects ETH on releaseFunds
      const deadline1 = (await time.latest()) + 1000;
      await rejecter.createCampaignAsContract("Reject Release", "Transfer fail test", "Education", ONE_ETH, deadline1);
      await trustFundX.connect(alice).contribute(1, { value: ONE_ETH });
      await time.increaseTo(deadline1 + 1);
      await rejecter.requestMilestoneAsContract(1, "M1", "Payout fails", ONE_ETH, FIVE_MINS);
      await trustFundX.connect(alice).voteOnMilestone(1, 1, true);
      await trustFundX.finalizeMilestone(1, 1);

      await expect(rejecter.callReleaseFunds(1, 1)).to.be.revertedWithCustomError(
        trustFundX,
        "EthTransferFailed"
      );

      const c1 = await trustFundX.getCampaign(1);
      const m1 = await trustFundX.getMilestone(1, 1);
      expect(m1.status).to.equal(1); // Still Approved
      expect(c1.totalReleased).to.equal(0);
      expect(c1.reservedAmount).to.equal(ONE_ETH);

      // Campaign 2: contributor contract rejects ETH on claimRefund (while Campaign 1 stays isolated)
      const deadline2 = (await time.latest()) + 1000;
      await trustFundX.connect(creator).createCampaign("Reject Refund", "Refund fail test", "Community", "", TWO_ETH, deadline2);
      await rejecter.contributeAsContract(2, { value: HALF_ETH });
      await trustFundX.connect(bob).contribute(2, { value: HALF_ETH });
      await time.increaseTo(deadline2 + 1);

      await expect(rejecter.callClaimRefund(2)).to.be.revertedWithCustomError(
        trustFundX,
        "EthTransferFailed"
      );
      expect(await trustFundX.refundClaimed(2, rejecterAddr)).to.equal(false);

      // Bob's refund still works and Campaign 1's 1 ETH remains untouched
      await expect(trustFundX.connect(bob).claimRefund(2)).to.changeEtherBalance(bob, HALF_ETH);
      expect(await ethers.provider.getBalance(await trustFundX.getAddress())).to.equal(
        ONE_ETH + HALF_ETH
      );
    });
  });
});
