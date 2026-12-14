export function StatusBadge({ status }) {
  const key = (status || '').toLowerCase();
  let cls = 'badge badge-active';

  if (key.includes('completed') || key === 'approved' || key === 'released') {
    cls = 'badge badge-completed';
  } else if (key.includes('funded') || key.includes('goal met')) {
    cls = 'badge badge-funded';
  } else if (key.includes('failed') || key === 'rejected') {
    cls = 'badge badge-failed';
  } else if (key === 'pending') {
    cls = 'badge badge-pending';
  }

  return <span className={cls}>{status}</span>;
}
