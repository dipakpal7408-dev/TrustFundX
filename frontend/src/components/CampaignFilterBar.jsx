const STATUS_TABS = ['All', 'Active', 'Goal Met (Funding Open)', 'Funded', 'Completed', 'Failed'];

export function CampaignFilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  countsByStatus = {},
}) {
  return (
    <div className="filter-bar-wrap">
      <div className="filter-tabs" role="tablist" aria-label="Filter campaigns by status">
        {STATUS_TABS.map((tab) => {
          const isActive = statusFilter === tab;
          const count = countsByStatus[tab];
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`filter-tab ${isActive ? 'active' : ''}`}
              onClick={() => onStatusChange(tab)}
            >
              <span>{tab === 'Goal Met (Funding Open)' ? 'Goal Met' : tab}</span>
              {typeof count === 'number' && <span className="filter-tab-count">{count}</span>}
            </button>
          );
        })}
      </div>

      <div className="filter-search-box">
        <input
          type="search"
          aria-label="Search campaigns"
          className="form-input"
          placeholder="Search title, category, or 0x address..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>
    </div>
  );
}
