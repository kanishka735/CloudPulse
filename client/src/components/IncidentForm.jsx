import { useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

const blankIncident = {
  title: '', description: '', service: '', environment: 'Production', severity: 'Medium',
  reporter: { name: '', email: '' }, assignee: null,
};

export function IncidentForm({ incident, onClose, onSave }) {
  const [form, setForm] = useState(() => incident ? {
    title: incident.title,
    description: incident.description,
    service: incident.service,
    environment: incident.environment,
    severity: incident.severity,
    reporter: { ...incident.reporter },
    assignee: incident.assignee ? { ...incident.assignee } : null,
  } : blankIncident);
  const [hasAssignee, setHasAssignee] = useState(Boolean(incident?.assignee));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }
  function updateContact(field, key, value) {
    setForm((current) => ({ ...current, [field]: { ...(current[field] ?? { name: '', email: '' }), [key]: value } }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    const payload = { ...form, assignee: hasAssignee ? form.assignee : null };
    try {
      await onSave(payload);
    } catch (saveError) {
      const detailText = saveError.details?.map((detail) => detail.message).join(' ');
      setError(detailText || saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="dialog form-dialog" role="dialog" aria-modal="true" aria-labelledby="form-title">
      <header className="dialog-header"><div><p className="eyebrow">INCIDENT MANAGEMENT</p><h2 id="form-title">{incident ? 'Edit incident' : 'Report an incident'}</h2></div><button className="icon-button" aria-label="Close form" onClick={onClose}><X size={19} /></button></header>
      <form onSubmit={handleSubmit} className="incident-form">
        {error && <div className="form-error"><AlertCircle size={17} />{error}</div>}
        <label className="field field-full"><span>Incident title</span><input required minLength="5" maxLength="120" value={form.title} onChange={(event) => update('title', event.target.value)} placeholder="e.g. API response times have increased" /></label>
        <label className="field field-full"><span>Description</span><textarea required minLength="10" maxLength="5000" rows="4" value={form.description} onChange={(event) => update('description', event.target.value)} placeholder="Describe the impact, symptoms and any recent changes." /></label>
        <div className="form-grid">
          <label className="field"><span>Affected service</span><input required minLength="2" maxLength="100" value={form.service} onChange={(event) => update('service', event.target.value)} placeholder="Payments API" /></label>
          <label className="field"><span>Environment</span><select value={form.environment} onChange={(event) => update('environment', event.target.value)}><option>Production</option><option>Staging</option><option>Development</option></select></label>
          <label className="field"><span>Severity</span><select value={form.severity} onChange={(event) => update('severity', event.target.value)}><option>Low</option><option>Medium</option><option>High</option><option>Critical</option></select></label>
        </div>
        <div className="form-section-title">Reporter contact</div>
        <div className="form-grid">
          <label className="field"><span>Name</span><input required minLength="2" maxLength="80" value={form.reporter.name} onChange={(event) => updateContact('reporter', 'name', event.target.value)} placeholder="Your name" /></label>
          <label className="field"><span>Email</span><input required type="email" maxLength="254" value={form.reporter.email} onChange={(event) => updateContact('reporter', 'email', event.target.value)} placeholder="you@company.com" /></label>
        </div>
        <label className="assignee-toggle"><input type="checkbox" checked={hasAssignee} onChange={(event) => { setHasAssignee(event.target.checked); if (event.target.checked && !form.assignee) update('assignee', { name: '', email: '' }); }} /><span>Assign this incident now</span></label>
        {hasAssignee && <div className="form-grid">
          <label className="field"><span>Assignee name</span><input required minLength="2" maxLength="80" value={form.assignee?.name ?? ''} onChange={(event) => updateContact('assignee', 'name', event.target.value)} placeholder="Team member" /></label>
          <label className="field"><span>Assignee email</span><input required type="email" maxLength="254" value={form.assignee?.email ?? ''} onChange={(event) => updateContact('assignee', 'email', event.target.value)} placeholder="member@company.com" /></label>
        </div>}
        <footer className="dialog-footer"><button type="button" className="button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : incident ? 'Save changes' : 'Create incident'}</button></footer>
      </form>
    </section>
  </div>;
}
