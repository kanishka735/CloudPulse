import { ArrowUpRight, CircleUserRound } from 'lucide-react';
import { SeverityBadge, StatusBadge } from './StatusBadge.jsx';

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

export function IncidentTable({ incidents, onOpen, loading, error, onRetry }) {
  if (loading) {
    return <div className="table-loading" role="status" aria-label="Loading incidents">
      {[0, 1, 2, 3].map((row) => <div className="skeleton-row" key={row}><i /><i /><i /><i /></div>)}
    </div>;
  }

  if (error) {
    return <div className="empty-state error-state">
      <div className="empty-icon error-icon"><CircleUserRound size={22} /></div>
      <h3>Incident data is unavailable</h3>
      <p>{error}</p>
      <button className="button-secondary" onClick={onRetry}>Retry connection</button>
    </div>;
  }

  if (!incidents.length) {
    return <div className="empty-state">
      <div className="empty-icon"><CircleUserRound size={22} /></div>
      <h3>No incidents found</h3>
      <p>Try changing your search or filters, or report a new incident.</p>
    </div>;
  }

  return <div className="table-scroll">
    <table className="incident-table">
      <thead><tr><th>Incident</th><th>Severity</th><th>Assignee</th><th>Status</th><th>Reported</th><th aria-label="Open incident" /></tr></thead>
      <tbody>
        {incidents.map((incident) => <tr key={incident._id} onClick={() => onOpen(incident._id)}>
          <td><div className="incident-title">{incident.title}</div><div className="incident-service">{incident.service}</div></td>
          <td><SeverityBadge severity={incident.severity} /></td>
          <td>{incident.assignee?.name
            ? <div className="assignee-cell"><span className="assignee-avatar">{incident.assignee.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span>{incident.assignee.name}</span></div>
            : <span className="unassigned">Unassigned</span>}</td>
          <td><StatusBadge status={incident.status} /></td>
          <td className="date-cell">{formatDate(incident.createdAt)}</td>
          <td><button className="row-open" aria-label={`Open ${incident.title}`} onClick={(event) => { event.stopPropagation(); onOpen(incident._id); }}><ArrowUpRight size={15} /></button></td>
        </tr>)}
      </tbody>
    </table>
  </div>;
}
