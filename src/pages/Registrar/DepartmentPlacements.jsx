import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, ChevronDown, ChevronRight, RefreshCw, Save, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/api';

const DepartmentPlacements = () => {
  const navigate = useNavigate();
  const [data, setData] = useState({ departments: [], applications: [] });
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [rejectionReasons, setRejectionReasons] = useState({});
  const [expandedApplicationId, setExpandedApplicationId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/auth/registrar/department-placements/');
      setData(response.data);
      setSettings(Object.fromEntries((response.data.departments || []).map((department) => [
        department.id,
        { minimum_cgpa: department.minimum_cgpa, capacity: String(department.capacity) },
      ])));
    } catch (error) {
      console.error('Could not load department placements:', error);
      toast.error(error.response?.data?.error || 'Could not load department placements.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveSettings = async (departmentId) => {
    try {
      setBusy(`settings-${departmentId}`);
      await api.patch(
        `/auth/registrar/departments/${departmentId}/placement-settings/`,
        settings[departmentId],
      );
      toast.success('Department placement settings saved.');
      await loadData();
    } catch (error) {
      console.error('Could not save department placement settings:', error);
      toast.error(error.response?.data?.error || 'Could not save department settings.');
    } finally {
      setBusy('');
    }
  };

  const decide = async (application, payload) => {
    const actionKey = `${application.id}-${payload.action}-${payload.department_id || ''}`;
    try {
      setBusy(actionKey);
      await api.post(`/auth/registrar/department-placements/${application.id}/decision/`, payload);
      toast.success(payload.action === 'reject' ? 'Placement rejected.' : 'Department assignment approved.');
      await loadData();
    } catch (error) {
      console.error('Could not save department placement decision:', error);
      toast.error(error.response?.data?.error || 'Could not save the placement decision.');
    } finally {
      setBusy('');
    }
  };

  const pendingApplications = (data.applications || []).filter((application) => application.status === 'PENDING');
  const reviewedApplications = (data.applications || []).filter((application) => application.status !== 'PENDING');

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <button type="button" onClick={() => navigate('/registrar/dashboard')} style={styles.backButton}>
            <ArrowLeft size={16} /> Back to dashboard
          </button>
          <p style={styles.eyebrow}>REGISTRAR</p>
          <h1 style={styles.title}>Department placement</h1>
          <p style={styles.subtitle}>Set each department’s Year 2 CGPA requirement and available seats, then review students’ complete rankings.</p>
        </div>
        <button type="button" onClick={loadData} disabled={loading} style={styles.refresh}>
          <RefreshCw size={17} /> Refresh
        </button>
      </header>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}><Building2 size={20} /> Departments</h2>
        <div style={styles.departmentGrid}>
          {(data.departments || []).map((department) => {
            const form = settings[department.id] || {};
            return (
              <article key={department.id} style={styles.card}>
                <div style={styles.cardHeader}>
                  <div>
                    <strong style={styles.departmentName}>{department.name}</strong>
                    <span style={styles.code}>{department.code}</span>
                  </div>
                  <span style={styles.seats}>{department.available_seats} seats available</span>
                </div>
                <p style={styles.meta}>{department.occupied} assigned · capacity {department.capacity}</p>
                <div style={styles.formRow}>
                  <label style={styles.label}>
                    Minimum CGPA
                    <input
                      type="number"
                      min="0"
                      max="4"
                      step="0.01"
                      value={form.minimum_cgpa ?? ''}
                      onChange={(event) => setSettings((current) => ({
                        ...current,
                        [department.id]: { ...current[department.id], minimum_cgpa: event.target.value },
                      }))}
                      style={styles.input}
                    />
                  </label>
                  <label style={styles.label}>
                    Year 2 seat capacity
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={form.capacity ?? ''}
                      onChange={(event) => setSettings((current) => ({
                        ...current,
                        [department.id]: { ...current[department.id], capacity: event.target.value },
                      }))}
                      style={styles.input}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => saveSettings(department.id)}
                  disabled={Boolean(busy)}
                  style={styles.saveButton}
                >
                  <Save size={16} /> {busy === `settings-${department.id}` ? 'Saving…' : 'Save settings'}
                </button>
              </article>
            );
          })}
          {data.departments?.length === 0 && !loading && <p style={styles.empty}>No departments are configured yet.</p>}
        </div>
      </section>

      <section style={styles.section}>
        <h2 style={styles.sectionTitle}>Waiting for review <span style={styles.badge}>{pendingApplications.length}</span></h2>
        {loading ? <p style={styles.empty}>Loading student rankings…</p> : pendingApplications.length === 0 ? (
          <p style={styles.empty}>No pending department choices.</p>
        ) : (
          <div style={styles.applicationList}>
            {pendingApplications.map((application) => (
              <article key={application.id} style={styles.application}>
                <div style={styles.applicationHeader}>
                  <button
                    type="button"
                    aria-expanded={expandedApplicationId === application.id}
                    onClick={() => setExpandedApplicationId(
                      expandedApplicationId === application.id ? null : application.id,
                    )}
                    style={styles.studentToggle}
                  >
                    {expandedApplicationId === application.id
                      ? <ChevronDown size={20} />
                      : <ChevronRight size={20} />}
                    <span>
                      <strong style={styles.studentName}>{application.student_name}</strong>
                      <span style={styles.meta}>
                        {application.student_number || application.student_email} · Year {application.year} · CGPA {application.cgpa}
                      </span>
                    </span>
                  </button>
                  <span style={styles.statusPending}>Pending</span>
                </div>
                {expandedApplicationId === application.id && (
                  <>
                    <h4 style={styles.rankingTitle}>Department ranking</h4>
                    <ol style={styles.choices}>
                      {application.choices.map((choice) => {
                        const belowCutoff = !choice.eligible_by_cgpa;
                        const full = choice.available_seats <= 0;
                        const disabled = Boolean(busy) || belowCutoff || full;
                        return (
                          <li key={choice.id} style={styles.choice}>
                            <div>
                              <strong>{choice.rank}. {choice.name} ({choice.code})</strong>
                              <p style={styles.meta}>
                                Min CGPA {choice.minimum_cgpa} · {choice.available_seats} seats left
                                {belowCutoff ? ' · Student is below cutoff' : ''}
                                {!belowCutoff && full ? ' · Full — review the next choice' : ''}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={disabled}
                              onClick={() => decide(application, { action: 'assign', department_id: choice.id })}
                              style={{ ...styles.assignButton, opacity: disabled ? 0.5 : 1 }}
                            >
                              <CheckCircle size={16} /> Assign this choice
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                    <div style={styles.rejectRow}>
                      <input
                        aria-label={`Rejection reason for ${application.student_name}`}
                        placeholder="Reason if rejecting all choices (optional)"
                        value={rejectionReasons[application.id] || ''}
                        onChange={(event) => setRejectionReasons((current) => ({
                          ...current,
                          [application.id]: event.target.value,
                        }))}
                        style={{ ...styles.input, flex: 1 }}
                      />
                      <button
                        type="button"
                        disabled={Boolean(busy)}
                        onClick={() => decide(application, {
                          action: 'reject',
                          reason: rejectionReasons[application.id] || '',
                        })}
                        style={styles.rejectButton}
                      >
                        <XCircle size={16} /> Reject all
                      </button>
                    </div>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {reviewedApplications.length > 0 && (
        <section style={styles.section}>
          <h2 style={styles.sectionTitle}>Reviewed placements <span style={styles.badge}>{reviewedApplications.length}</span></h2>
          <div style={styles.reviewedList}>
            {reviewedApplications.map((application) => (
              <article key={application.id} style={styles.reviewedCard}>
                <div>
                  <strong>{application.student_name}</strong>
                  <p style={styles.meta}>{application.student_number || application.student_email}</p>
                </div>
                <span style={application.status === 'APPROVED' ? styles.statusApproved : styles.statusRejected}>
                  {application.status === 'APPROVED' ? application.assigned_department : 'Rejected'}
                </span>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
};

const styles = {
  page: { maxWidth: 1200, margin: '0 auto', padding: '30px 20px 60px', color: '#0f172a' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 18, marginBottom: 28 },
  backButton: { display: 'inline-flex', alignItems: 'center', gap: 7, border: '1px solid #cbd5e1', borderRadius: 8, background: 'white', color: '#334155', padding: '8px 11px', marginBottom: 18, cursor: 'pointer' },
  eyebrow: { color: '#2563eb', fontWeight: 700, fontSize: 12, letterSpacing: 1.2, margin: '0 0 8px' },
  title: { fontSize: 30, margin: 0 },
  subtitle: { color: '#64748b', lineHeight: 1.5, maxWidth: 760 },
  refresh: { display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #cbd5e1', borderRadius: 8, background: 'white', padding: '10px 14px', color: '#334155', cursor: 'pointer' },
  section: { marginTop: 26 },
  sectionTitle: { display: 'flex', alignItems: 'center', gap: 9, fontSize: 19, margin: '0 0 14px' },
  departmentGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 },
  card: { background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 17, boxShadow: '0 2px 6px rgba(15,23,42,.04)' },
  cardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  departmentName: { fontSize: 16 },
  code: { color: '#64748b', fontSize: 13, marginLeft: 7 },
  seats: { background: '#ecfdf5', color: '#047857', borderRadius: 20, padding: '5px 8px', fontSize: 11, whiteSpace: 'nowrap' },
  meta: { color: '#64748b', fontSize: 13, margin: '6px 0 12px' },
  formRow: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  label: { display: 'grid', gap: 6, color: '#475569', fontSize: 12, fontWeight: 600 },
  input: { boxSizing: 'border-box', width: '100%', minWidth: 0, border: '1px solid #cbd5e1', borderRadius: 7, padding: '9px 10px', color: '#0f172a', background: 'white' },
  saveButton: { display: 'inline-flex', alignItems: 'center', gap: 7, marginTop: 12, border: 0, borderRadius: 7, padding: '9px 12px', background: '#1d4ed8', color: 'white', fontWeight: 600, cursor: 'pointer' },
  badge: { borderRadius: 20, background: '#e2e8f0', color: '#334155', fontSize: 12, padding: '3px 8px' },
  empty: { color: '#64748b', padding: 14, background: 'white', borderRadius: 10 },
  applicationList: { display: 'grid', gap: 14 },
  application: { background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, boxShadow: '0 2px 6px rgba(15,23,42,.04)' },
  applicationHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  studentToggle: { display: 'flex', alignItems: 'center', gap: 9, flex: 1, border: 0, background: 'transparent', padding: 0, color: '#0f172a', textAlign: 'left', cursor: 'pointer' },
  studentName: { margin: 0, fontSize: 17 },
  rankingTitle: { margin: '18px 0 0', color: '#334155', fontSize: 14 },
  statusPending: { background: '#fef3c7', color: '#92400e', padding: '5px 10px', borderRadius: 20, fontSize: 12, fontWeight: 700 },
  choices: { display: 'grid', gap: 8, paddingLeft: 28, margin: '12px 0' },
  choice: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, border: '1px solid #e2e8f0', borderRadius: 9, padding: 11 },
  assignButton: { display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, border: 0, borderRadius: 7, padding: '8px 10px', color: 'white', background: '#059669', cursor: 'pointer', fontWeight: 600, fontSize: 12 },
  rejectRow: { display: 'flex', alignItems: 'center', gap: 9, marginTop: 14 },
  rejectButton: { display: 'inline-flex', alignItems: 'center', gap: 6, border: '1px solid #fecaca', borderRadius: 7, padding: '9px 11px', color: '#b91c1c', background: '#fff', cursor: 'pointer', whiteSpace: 'nowrap' },
  reviewedList: { display: 'grid', gap: 8 },
  reviewedCard: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, background: 'white', border: '1px solid #e2e8f0', borderRadius: 9, padding: 13 },
  statusApproved: { background: '#dcfce7', color: '#166534', borderRadius: 20, padding: '5px 10px', fontSize: 12, fontWeight: 700 },
  statusRejected: { background: '#fee2e2', color: '#991b1b', borderRadius: 20, padding: '5px 10px', fontSize: 12, fontWeight: 700 },
};

export default DepartmentPlacements;
