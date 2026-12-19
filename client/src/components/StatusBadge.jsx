export function StatusBadge({ status }) {
  const className = {
    Open: 'status-open',
    Investigating: 'status-investigating',
    Resolved: 'status-resolved',
  }[status] ?? 'status-open';

  return <span className={`status-badge ${className}`}><span className="status-dot" />{status}</span>;
}

export function SeverityBadge({ severity }) {
  const className = {
    Low: 'severity-low',
    Medium: 'severity-medium',
    High: 'severity-high',
    Critical: 'severity-critical',
  }[severity] ?? 'severity-low';

  return <span className={`severity-badge ${className}`}><span className="severity-mark" />{severity}</span>;
}
