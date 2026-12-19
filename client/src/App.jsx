import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, AlertTriangle, ArrowDownRight, ArrowRight, CheckCircle2,
  ChevronLeft, ChevronRight, CircleDot, Cloud, LayoutDashboard, ListFilter,
  Plus, RefreshCw, Search, ShieldAlert, Siren, Wifi, WifiOff,
} from 'lucide-react';
import { IncidentDetail } from './components/IncidentDetail.jsx';
import { IncidentForm } from './components/IncidentForm.jsx';
import { IncidentTable } from './components/IncidentTable.jsx';
import { incidentApi } from './services/incidentApi.js';

const statusNames = ['Open', 'Investigating', 'Resolved'];

function getErrorMessage(reason) {
  if (reason?.status === 503) return 'MongoDB is not connected yet. The API will reconnect automatically; your incident data will appear once the database is available.';
  return reason?.message ?? 'CloudPulse could not load the latest incident data.';
}

function StatCard({ title, value, caption, icon: Icon, tone, trend }) {
  return <article className="stat-card">
    <div className={`stat-icon ${tone}`}><Icon size={19} strokeWidth={1.9} /></div>
    <div className="stat-heading"><span>{title}</span><span className={`stat-trend ${trend ?? ''}`}>{trend === 'positive' ? <ArrowDownRight size={13} /> : null}{caption}</span></div>
    <div className="stat-value">{value ?? '—'}</div>
    <div className="stat-caption">{title === 'Total incidents' ? 'Across all services' : 'Incidents tracked'}</div>
  </article>;
}

function Sidebar({ page, setPage, onCreate, connection }) {
  return <aside className="sidebar">
    <div className="brand"><span className="brand-mark"><Activity size={19} strokeWidth={2.4} /></span><span>Cloud<span>Pulse</span></span></div>
    <div className="workspace-label">WORKSPACE</div>
    <nav className="side-nav" aria-label="Main navigation">
      <button className={page === 'overview' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('overview')}><LayoutDashboard size={17} /><span>Overview</span></button>
      <button className={page === 'incidents' ? 'nav-link active' : 'nav-link'} onClick={() => setPage('incidents')}><ListFilter size={17} /><span>All incidents</span></button>
    </nav>
    <div className="sidebar-bottom">
      <button className="sidebar-create" onClick={onCreate}><Plus size={17} />Report incident</button>
      <div className="sidebar-connection">
        <span className={`connection-indicator ${connection === 'connected' ? 'online' : ''}`} />
        <div><strong>{connection === 'connected' ? 'System operational' : 'Waiting for database'}</strong><small>{connection === 'connected' ? 'MongoDB connected' : 'Connection will retry'}</small></div>
        {connection === 'connected' ? <Wifi size={15} /> : <WifiOff size={15} />}
      </div>
      <div className="sidebar-user"><span className="user-avatar">CP</span><div><strong>Operations team</strong><small>CloudPulse workspace</small></div><span className="user-menu">•••</span></div>
    </div>
  </aside>;
}

function StatusOverview({ stats }) {
  const total = stats?.total ?? 0;
  const values = [
    { name: 'Open', value: stats?.byStatus?.Open ?? 0, color: '#f59e0b' },
    { name: 'Investigating', value: stats?.byStatus?.Investigating ?? 0, color: '#6366f1' },
    { name: 'Resolved', value: stats?.byStatus?.Resolved ?? 0, color: '#10b981' },
  ];
  const circumference = 2 * Math.PI * 42;
  let offset = 0;

  return <section className="panel status-panel">
    <div className="panel-heading"><div><h2>Incident overview</h2><p>Current status across your workspace</p></div><span className="live-label"><span />LIVE</span></div>
    <div className="status-overview-content">
      <div className="donut-wrap" aria-label={`${total} total incidents`}>
        <svg viewBox="0 0 104 104" role="img" aria-hidden="true">
          <circle className="donut-track" cx="52" cy="52" r="42" />
          {total > 0 && values.map((item) => {
            const length = circumference * item.value / total;
            const circle = <circle key={item.name} cx="52" cy="52" r="42" fill="none" stroke={item.color} strokeWidth="9" strokeDasharray={`${length} ${circumference - length}`} strokeDashoffset={-offset} strokeLinecap="round" transform="rotate(-90 52 52)" />;
            offset += length;
            return circle;
          })}
        </svg>
        <div className="donut-center"><strong>{stats ? total : '—'}</strong><span>total</span></div>
      </div>
      <div className="status-legend">
        {values.map((item) => <div className="status-legend-row" key={item.name}><span className="legend-name"><i style={{ backgroundColor: item.color }} />{item.name}</span><strong>{stats ? item.value : '—'}</strong></div>)}
      </div>
    </div>
    <div className="overview-footnote"><CircleDot size={14} /><span>Status distribution updates as incidents change</span></div>
  </section>;
}

function SeverityOverview({ stats }) {
  const items = [
    { label: 'Critical', value: stats?.bySeverity?.Critical ?? 0, color: '#ef4444' },
    { label: 'High', value: stats?.bySeverity?.High ?? 0, color: '#f97316' },
    { label: 'Medium', value: stats?.bySeverity?.Medium ?? 0, color: '#eab308' },
    { label: 'Low', value: stats?.bySeverity?.Low ?? 0, color: '#22c55e' },
  ];
  const max = Math.max(1, ...items.map((item) => item.value));
  return <section className="panel severity-panel">
    <div className="panel-heading"><div><h2>Severity breakdown</h2><p>Incidents by priority level</p></div><span className="panel-icon"><ShieldAlert size={17} /></span></div>
    <div className="severity-bars">
      {items.map((item) => <div className="severity-row" key={item.label}><div className="severity-row-heading"><span>{item.label}</span><strong>{stats ? item.value : '—'}</strong></div><div className="bar-track"><div style={{ width: stats ? `${Math.max(item.value ? 5 : 0, item.value / max * 100)}%` : '0%', background: item.color }} /></div></div>)}
    </div>
    <div className="severity-note"><AlertTriangle size={14} /><span>Critical incidents need immediate attention</span></div>
  </section>;
}

function App() {
  const [page, setPage] = useState('overview');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [connection, setConnection] = useState('checking');
  const [loadError, setLoadError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState(null);
  const [selectedIncident, setSelectedIncident] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setPageNumber(1);
      setSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query = useMemo(() => ({
    search,
    severity,
    status,
    page: pageNumber,
    limit: page === 'overview' ? 5 : 10,
    sortBy: 'updatedAt',
    order: 'desc',
  }), [search, severity, status, pageNumber, page]);

  const loadData = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setIsRefreshing(true);
    setIsLoading(true);
    const results = await Promise.allSettled([incidentApi.health(), incidentApi.stats(), incidentApi.list(query)]);

    if (results[0].status === 'fulfilled') {
      setConnection(results[0].value.database === 'connected' ? 'connected' : 'disconnected');
    } else {
      setConnection('disconnected');
    }
    if (results[0].status !== 'fulfilled' || results[0].value.database !== 'connected') {
      setStats(null);
      setIncidents([]);
      setPagination({ page: 1, totalPages: 1, totalItems: 0 });
      setLoadError(results[0].status === 'rejected'
        ? getErrorMessage(results[0].reason)
        : 'MongoDB is not connected yet. The API will reconnect automatically; your incident data will appear once the database is available.');
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }
    if (results[1].status === 'fulfilled') setStats(results[1].value.data);
    if (results[2].status === 'fulfilled') {
      setIncidents(results[2].value.data);
      setPagination(results[2].value.pagination);
    }

    const failure = results.find((result) => result.status === 'rejected');
    setLoadError(failure ? getErrorMessage(failure.reason) : '');
    setIsLoading(false);
    setIsRefreshing(false);
  }, [query]);

  useEffect(() => { void loadData({ quiet: true }); }, [loadData]);
  useEffect(() => {
    if (connection === 'connected') return undefined;
    const timer = setInterval(() => void loadData({ quiet: true }), 8_000);
    return () => clearInterval(timer);
  }, [connection, loadData]);

  useEffect(() => {
    if (!actionError) return undefined;
    const timer = setTimeout(() => setActionError(''), 5000);
    return () => clearTimeout(timer);
  }, [actionError]);

  async function openIncident(id) {
    setSelectedIncident(null);
    setDetailLoading(true);
    setActionError('');
    try {
      const response = await incidentApi.get(id);
      setSelectedIncident(response.data);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setDetailLoading(false);
    }
  }

  async function saveIncident(payload) {
    if (editingIncident) await incidentApi.update(editingIncident._id, payload);
    else await incidentApi.create(payload);
    setFormOpen(false);
    setEditingIncident(null);
    setSelectedIncident(null);
    await loadData({ quiet: true });
  }

  async function changeStatus(id, nextStatus) {
    const response = await incidentApi.updateStatus(id, nextStatus);
    setSelectedIncident(response.data);
    await loadData({ quiet: true });
  }

  async function deleteIncident(id) {
    await incidentApi.remove(id);
    setSelectedIncident(null);
    await loadData({ quiet: true });
  }

  function openCreate() {
    setEditingIncident(null);
    setSelectedIncident(null);
    setFormOpen(true);
  }

  function editIncident(incident) {
    setSelectedIncident(null);
    setEditingIncident(incident);
    setFormOpen(true);
  }

  const isOverview = page === 'overview';
  const pageTitle = isOverview ? 'Good to see you, team' : 'All incidents';
  const filtered = Boolean(search || severity || status);

  return <div className="app-shell">
    <Sidebar page={page} setPage={setPage} onCreate={openCreate} connection={connection} />
    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{isOverview ? 'Overview' : 'All incidents'}</strong></div><div className="topbar-actions"><span className="topbar-date">{new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span><span className={`topbar-status ${connection === 'connected' ? 'is-connected' : ''}`}><span />{connection === 'connected' ? 'Connected' : 'Reconnecting'}</span><button className="button-primary top-create" onClick={openCreate}><Plus size={16} />Create incident</button></div></header>
      <div className="page-content">
        <div className="page-heading"><div><div className="eyebrow page-eyebrow">{isOverview ? new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase() : 'INCIDENT REGISTER'}</div><h1>{pageTitle}</h1><p>{isOverview ? 'Here’s what’s happening across your cloud operations.' : 'Search, filter and manage incidents across your services.'}</p></div><button className="button-secondary refresh-button" onClick={() => void loadData()} disabled={isRefreshing}><RefreshCw size={15} className={isRefreshing ? 'spin' : ''} />{isRefreshing ? 'Refreshing' : 'Refresh'}</button></div>

        {loadError && <div className="connection-banner" role="status"><div className="banner-icon"><WifiOff size={17} /></div><div><strong>{connection === 'connected' ? 'Some dashboard data could not be loaded' : 'Database connection unavailable'}</strong><p>{loadError}</p></div><button className="banner-retry" onClick={() => void loadData()}><RefreshCw size={14} />Retry</button></div>}

        {isOverview && <section className="stats-grid" aria-label="Incident statistics">
          <StatCard title="Total incidents" value={stats?.total} caption="Across all services" icon={Activity} tone="tone-blue" />
          <StatCard title="Open" value={stats?.byStatus?.Open} caption="Needs attention" icon={CircleDot} tone="tone-amber" />
          <StatCard title="Critical" value={stats?.bySeverity?.Critical} caption="High impact" icon={Siren} tone="tone-red" />
          <StatCard title="Resolved" value={stats?.byStatus?.Resolved} caption="Successfully mitigated" icon={CheckCircle2} tone="tone-green" trend="positive" />
        </section>}

        {isOverview && <div className="overview-grid"><StatusOverview stats={stats} /><SeverityOverview stats={stats} /></div>}

        <section className="panel incidents-panel">
          <div className="incidents-heading"><div><div className="section-title-row"><h2>{isOverview ? 'Recent incidents' : 'Incident register'}</h2><span className="count-pill">{stats ? (isOverview ? stats.total : pagination.totalItems) : '—'}</span></div><p>{isOverview ? 'The latest activity from your workspace' : 'Browse and update reported incidents'}</p></div>{isOverview && <button className="text-link" onClick={() => setPage('incidents')}>View all incidents <ArrowRight size={15} /></button>}</div>
          <div className="table-toolbar"><div className="search-field"><Search size={16} /><input aria-label="Search incidents" value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search incidents or services…" />{searchInput && <button aria-label="Clear search" onClick={() => setSearchInput('')}>×</button>}</div><div className="filter-controls"><label className="filter-select"><span>Severity</span><select aria-label="Filter by severity" value={severity} onChange={(event) => { setSeverity(event.target.value); setPageNumber(1); }}><option value="">All severities</option><option>Critical</option><option>High</option><option>Medium</option><option>Low</option></select></label><label className="filter-select"><span>Status</span><select aria-label="Filter by status" value={status} onChange={(event) => { setStatus(event.target.value); setPageNumber(1); }}><option value="">All statuses</option>{statusNames.map((name) => <option key={name}>{name}</option>)}</select></label></div></div>
          <IncidentTable incidents={incidents} onOpen={openIncident} loading={isLoading && !stats} error={connection !== 'connected' && !isLoading ? loadError : ''} onRetry={() => void loadData()} />
          {!isOverview && <div className="table-pagination"><span>{pagination.totalItems ? `Showing ${(pagination.page - 1) * 10 + 1}–${Math.min(pagination.page * 10, pagination.totalItems)} of ${pagination.totalItems}` : filtered ? 'No matching incidents' : 'No incidents yet'}</span><div><button aria-label="Previous page" disabled={pageNumber <= 1 || isLoading} onClick={() => setPageNumber((value) => value - 1)}><ChevronLeft size={16} /></button><span>Page {pagination.page ?? 1} of {Math.max(1, pagination.totalPages ?? 1)}</span><button aria-label="Next page" disabled={pageNumber >= (pagination.totalPages ?? 1) || isLoading} onClick={() => setPageNumber((value) => value + 1)}><ChevronRight size={16} /></button></div></div>}
        </section>
        <footer className="page-footer"><span><Cloud size={14} />CloudPulse Operations</span><span>Cloud incident management</span></footer>
      </div>
    </main>

    {formOpen && <IncidentForm incident={editingIncident} onClose={() => { setFormOpen(false); setEditingIncident(null); }} onSave={saveIncident} />}
    {detailLoading && <div className="modal-backdrop"><div className="dialog detail-loading"><RefreshCw className="spin" size={20} />Loading incident details…</div></div>}
    {selectedIncident && <IncidentDetail incident={selectedIncident} onClose={() => setSelectedIncident(null)} onEdit={editIncident} onStatusChange={changeStatus} onDelete={deleteIncident} />}
    {actionError && <div className="toast-error" role="alert"><AlertCircle size={17} />{actionError}<button onClick={() => setActionError('')} aria-label="Dismiss">×</button></div>}
  </div>;
}

export default App;
