export function validateCampaignForm(form) {
  const errors = {};
  const title = (form.title || '').trim();
  const description = (form.description || '').trim();
  const goal = Number(form.goal);
  const deadlineMinutes = Number(form.deadlineMinutes);
  const imageUrl = (form.imageUrl || '').trim();

  if (title.length < 5 || title.length > 100) {
    errors.title = 'Title must be between 5 and 100 characters.';
  }
  if (description.length < 20 || description.length > 1000) {
    errors.description = 'Description must be between 20 and 1000 characters.';
  }
  if (!form.category) {
    errors.category = 'Please choose a campaign category.';
  }
  if (!Number.isFinite(goal) || goal <= 0 || goal > 10000) {
    errors.goal = 'Funding goal must be greater than 0 and up to 10,000 tETH.';
  }
  if (!Number.isFinite(deadlineMinutes) || deadlineMinutes < 5) {
    errors.deadlineMinutes = 'Deadline must be at least 5 minutes in the future.';
  }
  if (imageUrl) {
    const validScheme = imageUrl.startsWith('https://') || imageUrl.startsWith('ipfs://');
    if (!validScheme) {
      errors.imageUrl = 'Image URL must start with https:// or ipfs:// (or leave empty).';
    }
  }

  return errors;
}

export function validateContributionAmount(rawAmount) {
  const val = Number(rawAmount);
  if (!Number.isFinite(val) || val <= 0) {
    return 'Enter a test contribution amount greater than 0 tETH.';
  }
  if (val > 1000) {
    return 'Single demo test contribution is capped at 1,000 tETH.';
  }
  return '';
}

export function validateMilestoneForm(form, availableBalance) {
  const errors = {};
  const title = (form.title || '').trim();
  const description = (form.description || '').trim();
  const amount = Number(form.requestedAmount);
  const durationSeconds = Number(form.votingDurationSeconds);

  if (title.length < 4 || title.length > 100) {
    errors.title = 'Milestone title must be 4 to 100 characters.';
  }
  if (description.length < 15 || description.length > 600) {
    errors.description = 'Milestone description must be 15 to 600 characters.';
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.requestedAmount = 'Requested amount must be greater than 0 tETH.';
  } else if (amount > availableBalance + 1e-12) {
    errors.requestedAmount = `Requested amount exceeds available campaign balance (${availableBalance.toFixed(4)} tETH).`;
  }
  if (!Number.isFinite(durationSeconds) || durationSeconds < 300 || durationSeconds > 30 * 86400) {
    errors.votingDurationSeconds = 'Voting duration must be between 5 minutes and 30 days.';
  }
  return errors;
}
