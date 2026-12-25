import React, { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Building2, CheckCircle, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/api';

const DepartmentSelection = () => {
  const [data, setData] = useState(null);
  const [rankedIds, setRankedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPlacement = async () => {
    try {
      setLoading(true);
      const response = await api.get('/auth/student/department-placement/');
      setData(response.data);
      const departments = response.data.departments || [];
      const submittedChoices = response.data.application?.choices || [];
      setRankedIds(submittedChoices.length
        ? submittedChoices.map((choice) => choice.id)
        : departments.map((department) => department.id));
    } catch (error) {
      console.error('Could not load department selection:', error);
      toast.error(error.response?.data?.error || 'Could not load department choices.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPlacement();
  }, []);

  const departmentsById = useMemo(
    () => new Map((data?.departments || []).map((department) => [department.id, department])),
    [data],
  );
  const rankedDepartments = rankedIds.map((id) => departmentsById.get(id)).filter(Boolean);
  const application = data?.application;
  const isApproved = application?.status === 'APPROVED';

  const moveDepartment = (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= rankedIds.length) return;
    const updated = [...rankedIds];
    [updated[index], updated[targetIndex]] = [updated[targetIndex], updated[index]];
    setRankedIds(updated);
  };

  const submitChoices = async () => {
    if (rankedIds.length !== (data?.departments || []).length) {
      toast.error('Rank every department before submitting.');
      return;
    }
    try {
      setSaving(true);
      await api.post('/auth/student/department-placement/', { department_ids: rankedIds });
      window.dispatchEvent(new Event('department-placement-updated'));
      toast.success('Your ranked department choices were submitted.');
      await loadPlacement();
    } catch (error) {
      console.error('Could not submit department choices:', error);
      toast.error(error.response?.data?.error || 'Could not submit department choices.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <main style={styles.page}><p>Loading department choices…</p></main>;
  }

  return (
    <main style={styles.page}>
      <header style={styles.header}>
        <div>
          <p style={styles.eyebrow}>YEAR 2 PLACEMENT</p>
          <h1 style={styles.title}>Rank your departments</h1>
          <p style={styles.subtitle}>
            Put every department in the database in your preferred order. The Registrar reviews
            your choices and assigns the highest available department you qualify for.
          </p>
        </div>
        <Building2 size={38} color="#2563eb" />
      </header>

      {!data?.eligible && !isApproved && (
        <section style={styles.notice}>
          <strong>Department selection is not open yet.</strong>
          <p style={{ margin: '6px 0 0' }}>{data?.reason || 'You can select departments after advancing to Year 2.'}</p>
        </section>
      )}

      {isApproved && (
        <section style={styles.success}>
          <CheckCircle size={22} />
          <div>
            <strong>Placement approved: {application.assigned_department}</strong>
            <p style={{ margin: '5px 0 0' }}>The Registrar has approved your department assignment.</p>
          </div>
        </section>
      )}

      {application?.status === 'PENDING' && (
        <section style={styles.notice}>
          Your department ranking has been submitted and is waiting for the Registrar.
          You cannot change your ranking while it is under review.
        </section>
      )}

      {application?.status === 'REJECTED' && (
        <section style={styles.notice}>
          <strong>Your previous placement was not approved.</strong>
          {application.rejection_reason && <p style={{ margin: '6px 0 0' }}>{application.rejection_reason}</p>}
          <p style={{ margin: '6px 0 0' }}>You can update your department ranking and submit again.</p>
        </section>
      )}

      {data?.eligible && !isApproved && (!application || application.status === 'REJECTED') && (
        <>
          <section style={styles.listHeader}>
            <div>
              <h2 style={{ margin: 0, fontSize: 18 }}>Your ranking</h2>
              <p style={styles.helper}>
                Use the arrows to arrange all {rankedDepartments.length} departments. Rank 1 is your first choice.
              </p>
            </div>
            <span style={styles.count}>{rankedDepartments.length} departments</span>
          </section>

          {rankedDepartments.length === 0 ? (
            <section style={styles.notice}>There are no departments available in the database yet.</section>
          ) : (
            <ol style={styles.list}>
              {rankedDepartments.map((department, index) => (
                <li key={department.id} style={styles.row}>
                  <span style={styles.rank}>{index + 1}</span>
                  <div style={{ flex: 1 }}>
                    <strong style={styles.departmentName}>{department.name}</strong>
                    <span style={styles.code}>{department.code}</span>
                    <p style={styles.helper}>
                      Minimum CGPA {department.minimum_cgpa} · {department.available_seats} seats available
                    </p>
                  </div>
                  <div style={styles.controls}>
                    <button
                      type="button"
                      aria-label={`Move ${department.name} up`}
                      disabled={index === 0}
                      onClick={() => moveDepartment(index, -1)}
                      style={styles.arrowButton}
                    ><ArrowUp size={18} /></button>
                    <button
                      type="button"
                      aria-label={`Move ${department.name} down`}
                      disabled={index === rankedDepartments.length - 1}
                      onClick={() => moveDepartment(index, 1)}
                      style={styles.arrowButton}
                    ><ArrowDown size={18} /></button>
                  </div>
                </li>
              ))}
            </ol>
          )}

          {rankedDepartments.length > 0 && (
            <button type="button" onClick={submitChoices} disabled={saving} style={styles.submit}>
              {saving ? 'Submitting…' : application?.status === 'REJECTED' ? 'Resubmit my ranking' : 'Submit my ranking'}
            </button>
          )}
        </>
      )}

      <button type="button" onClick={loadPlacement} disabled={loading} style={styles.refresh}>
        <RefreshCw size={16} /> Refresh status
      </button>
    </main>
  );
};

const styles = {
  page: { maxWidth: 1000, margin: '0 auto', padding: '32px 20px 56px', color: '#0f172a' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 20, marginBottom: 24 },
  eyebrow: { color: '#2563eb', fontWeight: 700, fontSize: 12, letterSpacing: 1.2, margin: '0 0 8px' },
  title: { fontSize: 30, margin: 0 },
  subtitle: { color: '#64748b', maxWidth: 700, lineHeight: 1.6 },
  notice: { background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 12, padding: 16, marginBottom: 20, color: '#1e3a8a' },
  success: { display: 'flex', alignItems: 'center', gap: 12, background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 12, padding: 16, marginBottom: 20, color: '#065f46' },
  listHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginTop: 28 },
  helper: { color: '#64748b', fontSize: 13, margin: '6px 0 0' },
  count: { color: '#475569', background: '#f1f5f9', padding: '7px 12px', borderRadius: 20, fontSize: 13 },
  list: { listStyle: 'none', margin: '14px 0 20px', padding: 0, display: 'grid', gap: 10 },
  row: { display: 'flex', alignItems: 'center', gap: 14, padding: 16, background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, boxShadow: '0 2px 6px rgba(15,23,42,.04)' },
  rank: { display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: '50%', background: '#dbeafe', color: '#1d4ed8', fontWeight: 800, flexShrink: 0 },
  departmentName: { fontSize: 16 },
  code: { color: '#64748b', marginLeft: 8, fontSize: 13 },
  controls: { display: 'flex', flexDirection: 'column', gap: 4 },
  arrowButton: { display: 'grid', placeItems: 'center', width: 34, height: 30, border: '1px solid #cbd5e1', borderRadius: 6, background: 'white', color: '#334155', cursor: 'pointer' },
  submit: { border: 0, borderRadius: 9, background: '#2563eb', color: 'white', fontWeight: 700, padding: '12px 20px', cursor: 'pointer' },
  refresh: { display: 'flex', alignItems: 'center', gap: 7, border: 0, background: 'transparent', color: '#475569', padding: '12px 0', cursor: 'pointer' },
};

export default DepartmentSelection;
