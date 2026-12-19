import { useState } from 'react';
import { AlertCircle, CalendarDays, Clock3, Pencil, Trash2, UserRound, X } from 'lucide-react';
import { SeverityBadge, StatusBadge } from './StatusBadge.jsx';

function formatDate(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
}

export function IncidentDetail({ incident, onClose, onEdit, onStatusChange, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function changeStatus(event) {
    setBusy(true); setError('');
    try { await onStatusChange(incident._id, event.target.value); }
    catch (statusError) { setError(statusError.message); }
    finally { setBusy(false); }
  }

  async function remove() {
    if (!window.confirm('Permanently delete this incident?')) return;
    setBusy(true); setError('');
    try { await onDelete(incident._id); }
    catch (deleteError) { setError(deleteError.message); setBusy(false); }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="dialog detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <header className="dialog-header"><div><p className="eyebrow">INCIDENT DETAILS</p><span className="detail-id">INC-{incident._id.slice(-6).toUpperCase()}</span></div><button className="icon-button" aria-label="Close details" onClick={onClose}><X size={19} /></button></header>
      {error && <div className="form-error detail-error"><AlertCircle size={17} />{error}</div>}
      <div className="detail-title-row"><div><h2 id="detail-title">{incident.title}</h2><p>{incident.service} <span>·</span> {incident.environment}</p></div><button className="button-secondary edit-button" onClick={() => onEdit(incident)}><Pencil size={15} />Edit</button></div>
      <div className="detail-badges"><SeverityBadge severity={incident.severity} /><StatusBadge status={incident.status} /></div>
      <div className="detail-description"><h3>Description</h3><p>{incident.description}</p></div>
      <div className="detail-grid">
        <div className="detail-item"><span><UserRound size={15} /> Reporter</span><strong>{incident.reporter.name}</strong><small>{incident.reporter.email}</small></div>
        <div className="detail-item"><span><UserRound size={15} /> Assignee</span><strong>{incident.assignee?.name ?? 'Unassigned'}</strong><small>{incident.assignee?.email ?? 'No owner assigned'}</small></div>
        <div className="detail-item"><span><CalendarDays size={15} /> Reported</span><strong>{formatDate(incident.createdAt)}</strong></div>
        <div className="detail-item"><span><Clock3 size={15} /> Last updated</span><strong>{formatDate(incident.updatedAt)}</strong></div>
      </div>
      <footer className="detail-footer">
        <label className="field status-select"><span>Update status</span><select value={incident.status} disabled={busy} onChange={changeStatus}><option>Open</option><option>Investigating</option><option>Resolved</option></select></label>
        <button className="delete-button" disabled={busy} onClick={remove}><Trash2 size={15} />Delete</button>
      </footer>
    </section>
  </div>;
}
