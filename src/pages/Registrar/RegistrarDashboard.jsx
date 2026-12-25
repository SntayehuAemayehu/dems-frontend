// frontend/src/pages/Registrar/RegistrarDashboard.jsx
// COMPLETE FIXED - Full workflow: Notify → Upload → Verify → Activate
// WITH DOCUMENT VIEWER AND DOWNLOAD FUNCTIONALITY
// WITH BATCH PROCESSING

import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Users, UserPlus, CheckCircle, XCircle, Clock,
  Search, Filter, RefreshCw, Download,
  CreditCard, FileText, Bell, Upload, Eye,
  Send, Check, X, DollarSign, Building2
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/api';
import BatchProcessor from '../../components/BatchProcessor/BatchProcessor';

// ✅ Import the document viewer component from the SAME folder
import RegistrarDocumentViewer from './RegistrarDocumentViewer';

// ============================================================
// MAIN REGISTRAR DASHBOARD
// ============================================================

const RegistrarDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  
  // ============ STATE ============
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [documentRejectionReason, setDocumentRejectionReason] = useState('');
  const [isUsingSampleData, setIsUsingSampleData] = useState(false);
  const [dataSource, setDataSource] = useState('none');
  const [activeBatchAction, setActiveBatchAction] = useState('');
  const [semesterRegistrations, setSemesterRegistrations] = useState([]);
  const [semesterRegistrationTerm, setSemesterRegistrationTerm] = useState(null);
  const [loadingSemesterRegistrations, setLoadingSemesterRegistrations] = useState(false);
  const [registeringStudentId, setRegisteringStudentId] = useState(null);
  
  // Modal states
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showIdModal, setShowIdModal] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');
  
  // Statistics
  const [stats, setStats] = useState({
    total: 0,
    verified: 0,
    pending: 0,
    rejected: 0,
    active: 0,
    documents_submitted: 0,
    ready_for_activation: 0,
    pending_upload: 0,
    notification_sent: 0
  });

  // ============ FETCH STUDENTS ============
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setRefreshing(true);
      setError(null);
      setIsUsingSampleData(false);
      const response = await api.get('/auth/registrar/students/');
      const studentsData = Array.isArray(response.data?.results)
        ? response.data.results
        : Array.isArray(response.data)
          ? response.data
          : null;

      if (!studentsData) {
        throw new Error('Registrar API returned an invalid student list.');
      }

      const processed = studentsData.map((student) => ({
        id: student.id,
        user: {
          full_name: student.user?.full_name || '',
          email: student.user?.email || '',
        },
        student_id: student.student_id || '',
        department: student.department || 'Not Assigned',
        payment_status: student.payment_status || 'PENDING',
        documents_verified: student.documents_verified || false,
        documents_submitted: student.documents_submitted || false,
        documents_status: student.documents_status || (student.documents_verified ? 'APPROVED' : 'NOT_SUBMITTED'),
        documents_rejection_reason: student.documents_rejection_reason || '',
        is_enrolled: student.is_enrolled || false,
        grade_8_certificate: student.grade_8_certificate || null,
        grade_12_certificate: student.grade_12_certificate || null,
        transcript: student.transcript || null,
        other_documents: student.other_documents || null,
        cgpa: student.cgpa || '0.00',
        notification_sent: student.notification_sent || false,
      }));

      setStudents(processed);
      setFilteredStudents(processed);
      setDataSource('registrar');
      calculateStats(processed);
      if (processed.length) {
        toast.success(`Loaded ${processed.length} students from database`);
      } else {
        setError('No student profiles found.');
      }
    } catch (error) {
      console.error('Failed to load registrar student profiles:', error);
      const message = error.response?.data?.detail || error.response?.data?.error || error.message;
      setError(message || 'Failed to load student profiles.');
      toast.error(message || 'Failed to load student profiles.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchSemesterRegistrations = useCallback(async () => {
    setLoadingSemesterRegistrations(true);
    try {
      const { data } = await api.get('/auth/registrar/semester-registrations/');
      setSemesterRegistrations(Array.isArray(data.results) ? data.results : []);
      setSemesterRegistrationTerm(
        data.academic_year
          ? `${data.academic_year} · Semester ${data.semester}`
          : null,
      );
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.error
          || 'Could not load students awaiting semester registration.',
      );
    } finally {
      setLoadingSemesterRegistrations(false);
    }
  }, []);

  const registerStudentForSemester = async (student) => {
    setRegisteringStudentId(student.student_id);
    try {
      const { data } = await api.post(
        `/auth/registrar/semester-registrations/${student.student_id}/register/`,
        { payment_id: student.payment_id },
      );
      toast.success(
        `${student.student_name} registered for Year ${data.year_of_study}, Semester ${data.semester_of_year}.`,
      );
      await fetchSemesterRegistrations();
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.error || 'Could not register this student.',
      );
    } finally {
      setRegisteringStudentId(null);
    }
  };

  // ============ LOAD SAMPLE DATA ============
  const loadSampleData = () => {
    const sampleStudents = [
      {
        id: 1,
        user: { full_name: 'Abebe Kebede', email: 'abebe@example.com' },
        student_id: 'STU20240001',
        department: 'Computer Science',
        payment_status: 'VERIFIED',
        documents_verified: false,
        documents_submitted: true,
        is_enrolled: false,
        grade_8_certificate: 'grade8.pdf',
        grade_12_certificate: 'grade12.pdf',
        transcript: 'transcript.pdf',
        other_documents: null,
        cgpa: '3.20',
        notification_sent: true
      },
      {
        id: 2,
        user: { full_name: 'Betelehem Tesfaye', email: 'bete@example.com' },
        student_id: 'STU20240002',
        department: 'Software Engineering',
        payment_status: 'VERIFIED',
        documents_verified: true,
        documents_submitted: true,
        is_enrolled: false,
        grade_8_certificate: 'grade8.pdf',
        grade_12_certificate: 'grade12.pdf',
        transcript: 'transcript.pdf',
        other_documents: null,
        cgpa: '3.45',
        notification_sent: true
      },
      {
        id: 3,
        user: { full_name: 'Chala Desta', email: 'chala@example.com' },
        student_id: 'STU20240003',
        department: 'Information Systems',
        payment_status: 'VERIFIED',
        documents_verified: true,
        documents_submitted: true,
        is_enrolled: true,
        grade_8_certificate: 'grade8.pdf',
        grade_12_certificate: 'grade12.pdf',
        transcript: 'transcript.pdf',
        other_documents: 'other.pdf',
        cgpa: '3.78',
        notification_sent: true
      },
      {
        id: 4,
        user: { full_name: 'Daniel Worku', email: 'daniel@example.com' },
        student_id: 'STU20240004',
        department: 'Computer Science',
        payment_status: 'VERIFIED',
        documents_verified: false,
        documents_submitted: false,
        is_enrolled: false,
        grade_8_certificate: null,
        grade_12_certificate: null,
        transcript: null,
        other_documents: null,
        cgpa: '0.00',
        notification_sent: false
      },
    ];
    setStudents(sampleStudents);
    setFilteredStudents(sampleStudents);
    setDataSource('sample');
    setIsUsingSampleData(true);
    calculateStats(sampleStudents);
    toast.success('📊 Sample data loaded for testing');
  };

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    const userRole = user?.role?.toUpperCase();
    if (userRole !== 'REGISTRAR' && userRole !== 'ADMIN') {
      toast.error(`Access denied. Role: ${user?.role}. Registrar only.`);
      navigate('/');
      return;
    }
    fetchStudents();
    fetchSemesterRegistrations();
  }, [isAuthenticated, navigate, user, fetchStudents, fetchSemesterRegistrations]);

  // ============ CALCULATE STATISTICS ============
  const calculateStats = (data) => {
    const arr = Array.isArray(data) ? data : [];
    setStats({
      total: arr.length,
      verified: arr.filter(s => s.documents_verified === true).length,
      pending: arr.filter(s => !s.documents_verified && s.documents_status !== 'REJECTED' && s.payment_status !== 'REJECTED').length,
      rejected: arr.filter(s => s.documents_status === 'REJECTED' || s.payment_status === 'REJECTED').length,
      active: arr.filter(s => s.is_enrolled === true).length,
      documents_submitted: arr.filter(s => s.documents_submitted === true).length,
      ready_for_activation: arr.filter(s => s.documents_verified === true && s.payment_status === 'VERIFIED' && !s.is_enrolled).length,
      pending_upload: arr.filter(s => s.payment_status === 'VERIFIED' && !s.documents_submitted).length,
      notification_sent: arr.filter(s => s.notification_sent === true).length,
    });
  };

  // ============ SEND NOTIFICATION TO STUDENT ============
  const sendDocumentNotification = async (studentId) => {
    setActionLoading(true);
    try {
      const message = notificationMessage || 'Please upload your required documents (Grade 8, Grade 12, Transcript) for verification.';
      
      console.log(`📧 Sending notification to student:`, studentId);
      console.log(`📝 Message:`, message);
      
      const response = await api.post(`/auth/registrar/students/${studentId}/notify-document/`, {
        message: message
      });
      
      console.log('✅ Response:', response.data);
      toast.success('📧 Notification sent to student successfully!');
      
      setStudents(prev => prev.map(s => 
        s.id === studentId ? { ...s, notification_sent: true } : s
      ));
      setFilteredStudents(prev => prev.map(s => 
        s.id === studentId ? { ...s, notification_sent: true } : s
      ));
      
      calculateStats(students.map(s => 
        s.id === studentId ? { ...s, notification_sent: true } : s
      ));
      
      setShowNotifyModal(false);
      setNotificationMessage('');
      setSelectedStudent(null);
      
    } catch (error) {
      console.error('❌ Failed to send notification:', error);
      
      if (error.response?.status === 403) {
        toast.error('Permission denied. Only Registrar can send notifications.');
      } else if (error.response?.status === 404) {
        toast.error('Student not found.');
      } else {
        toast.error(error.response?.data?.error || 'Failed to send notification');
      }
    } finally {
      setActionLoading(false);
    }
  };

  // ============ VERIFY STUDENT DOCUMENTS ============
  const verifyStudentDocuments = async (studentId, action, reason = '') => {
    setActionLoading(true);
    try {
      console.log(`🔍 ${action === 'verify' ? 'Verifying' : 'Rejecting'} documents for student:`, studentId);
      
      const response = await api.post(`/auth/registrar/students/${studentId}/verify/`, {
        action: action,
        reason: reason
      });
      
      console.log('✅ Response:', response.data);
      toast.success(`Documents ${action === 'verify' ? 'verified' : 'rejected'} successfully`);
      
      await fetchStudents();
      setShowVerifyModal(false);
      setSelectedStudent(null);
      setDocumentRejectionReason('');
      return true;
      
    } catch (error) {
      console.error('❌ Failed to verify documents:', error);
      
      if (error.response?.status === 403) {
        toast.error('Permission denied. Only Registrar can verify documents.');
      } else if (error.response?.status === 404) {
        toast.error('Student not found.');
      } else {
        toast.error(error.response?.data?.error || 'Failed to verify documents');
      }
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // ============ GENERATE STUDENT ID ============
  const generateStudentId = async (studentId, regenerate = false) => {
    setActionLoading(true);
    try {
      console.log('🔍 Generating ID for student:', studentId);
      let customId = '';
      if (regenerate) {
        customId = window.prompt('Enter a new student ID, or leave blank to auto-regenerate:', '')?.trim() || '';
      }
      const response = await api.post(`/auth/registrar/students/${studentId}/generate-id/`, {
        action: regenerate ? 'regenerate' : 'generate',
        regenerate,
        student_id: customId,
      });
      console.log('✅ Response:', response.data);
      
      toast.success(regenerate ? 'Student ID regenerated successfully!' : 'Student ID generated successfully!');
      await fetchStudents();
      setShowIdModal(false);
      setSelectedStudent(null);
      
    } catch (error) {
      console.error('❌ Failed to generate student ID:', error);
      toast.error(error.response?.data?.error || 'Failed to generate student ID');
    } finally {
      setActionLoading(false);
    }
  };

  // ============ ACTIVATE STUDENT ACCOUNT ============
  const activateAccount = async (studentId) => {
    setActionLoading(true);
    try {
      console.log('🔍 Activating student account:', studentId);
      
      const student = students.find(s => s.id === studentId);
      if (student) {
        if (!student.documents_verified) {
          toast.error('Documents not verified. Please verify documents first.');
          setActionLoading(false);
          return;
        }
        if (student.payment_status !== 'VERIFIED') {
          toast.error('Payment not verified. Finance must verify payment first.');
          setActionLoading(false);
          return;
        }
        if (!student.student_id) {
          toast.error('Student ID not generated. Please generate ID first.');
          setActionLoading(false);
          return;
        }
      }
      
      const response = await api.post(`/auth/registrar/students/${studentId}/activate/`);
      console.log('✅ Response:', response.data);
      
      toast.success('✅ Account activated successfully! Student can now enroll.');
      await fetchStudents();
      setShowActivateModal(false);
      setSelectedStudent(null);
      
    } catch (error) {
      console.error('❌ Failed to activate account:', error);
      
      if (error.response?.status === 403) {
        toast.error('Permission denied. Only Registrar can activate accounts.');
      } else if (error.response?.status === 400) {
        toast.error(error.response?.data?.error || 'Cannot activate account. Please check conditions.');
      } else {
        toast.error(error.response?.data?.error || 'Failed to activate account');
      }
    } finally {
      setActionLoading(false);
    }
  };

  // ============ FILTER AND SEARCH ============
  const handleSearch = (e) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    filterData(term, filterStatus);
  };

  const handleFilter = (status) => {
    setFilterStatus(status);
    filterData(searchTerm, status);
  };

  const filterData = (term, status) => {
    let filtered = students;
    
    if (term) {
      filtered = filtered.filter(s => 
        (s.user?.full_name?.toLowerCase() || '').includes(term) ||
        (s.user?.email?.toLowerCase() || '').includes(term) ||
        (s.student_id?.toLowerCase() || '').includes(term)
      );
    }
    
    if (status !== 'all') {
      filtered = filtered.filter(s => {
        if (status === 'verified') return s.documents_verified === true;
        if (status === 'pending') return !s.documents_verified && s.documents_status !== 'REJECTED' && s.payment_status !== 'REJECTED';
        if (status === 'rejected') return s.documents_status === 'REJECTED' || s.payment_status === 'REJECTED';
        if (status === 'active') return s.is_enrolled === true;
        if (status === 'documents') return s.documents_submitted === true;
        if (status === 'ready') return s.documents_verified === true && s.payment_status === 'VERIFIED' && !s.is_enrolled;
        if (status === 'pending_upload') return s.payment_status === 'VERIFIED' && !s.documents_submitted;
        if (status === 'notified') return s.notification_sent === true;
        return true;
      });
    }
    
    setFilteredStudents(filtered);
  };

  // ============ STATUS BADGE ============
  const getStatusBadge = (student) => {
    if (student.documents_status === 'REJECTED' || student.payment_status === 'REJECTED') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 600,
          background: '#fee2e2',
          color: '#dc2626',
        }} title={student.documents_rejection_reason || undefined}>
          <XCircle size={16} />
          {student.documents_status === 'REJECTED' ? 'Documents Rejected' : 'Rejected'}
        </span>
      );
    } else if (student.is_enrolled && student.documents_verified) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#dcfce7',
          color: '#16a34a',
        }}>
          <CheckCircle size={16} />
          Active
        </span>
      );
    } else if (student.documents_verified && student.payment_status === 'VERIFIED' && !student.is_enrolled) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#dbeafe',
          color: '#2563eb',
        }}>
          <CheckCircle size={16} />
          Ready to Activate
        </span>
      );
    } else if (student.documents_verified) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#dbeafe',
          color: '#2563eb',
        }}>
          <CheckCircle size={16} />
          Verified
        </span>
      );
    } else if (student.documents_submitted && student.payment_status === 'VERIFIED') {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#fef3c7',
          color: '#d97706',
        }}>
          <Upload size={16} />
          Docs Uploaded
        </span>
      );
    } else if (student.payment_status === 'VERIFIED' && !student.documents_submitted && student.notification_sent) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#fef3c7',
          color: '#d97706',
        }}>
          <Bell size={16} />
          Notified
        </span>
      );
    } else if (student.payment_status === 'VERIFIED' && !student.documents_submitted) {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#f3f4f6',
          color: '#6b7280',
        }}>
          <Clock size={16} />
          Awaiting Docs
        </span>
      );
    } else {
      return (
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: '4px 12px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 500,
          background: '#f3f4f6',
          color: '#6b7280',
        }}>
          <Clock size={16} />
          Pending
        </span>
      );
    }
  };
  // ============ EXPORT TO CSV FUNCTION ============
  const handleExport = () => {
    if (filteredStudents.length === 0) {
      toast.error('No student data to export');
      return;
    }

    const headers = ['Full Name', 'Email', 'Student ID', 'Department', 'Payment Status', 'Docs Verified', 'Enrolled'];
    const rows = filteredStudents.map(s => [
      `"${s.user?.full_name || 'Unknown'}"`,
      `"${s.user?.email || 'N/A'}"`,
      `"${s.student_id || 'N/A'}"`,
      `"${s.department || 'N/A'}"`,
      s.payment_status,
      s.documents_verified ? 'YES' : 'NO',
      s.is_enrolled ? 'YES' : 'NO'
    ]);

    const csvContent = [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `DEMS_Students_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Students exported successfully!');
  };
  // ============ EXPORT TO CSV FUNCTION ============
  
  // ============ LOADING STATE ============
  if (loading && students.length === 0) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '400px',
        flexDirection: 'column',
        gap: '16px',
      }}>
        <div style={{
          width: '48px',
          height: '48px',
          border: '4px solid #e2e8f0',
          borderTopColor: '#2563eb',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: '#64748b' }}>Loading...</p>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
          @keyframes fadeUp {
            from { opacity: 0; transform: translateY(15px); }
            to { opacity: 1; transform: translateY(0); }
          }

        
        /* 👇 NEW 3D CLASSES 👇 */
        .batch-3d-wrapper {
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
        }
        .batch-3d-wrapper:hover {
          transform: translateY(-4px);
          box-shadow: 0 15px 30px -5px rgba(0,0,0,0.1);
        }

        .table-row-3d {
          transition: all 0.3s ease;
        }
        .table-row-3d:hover {
          background: #f8fafc !important;
          transform: scale(1.002);
          box-shadow: 0 4px 10px rgba(0,0,0,0.03);
          z-index: 10;
          position: relative;
        }

        .action-btn-3d {
          transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
        }
        .action-btn-3d:hover {
          transform: translateY(-3px) scale(1.05);
        }
        .action-btn-3d:active {
          transform: translateY(1px) scale(0.98);
        }

        `}</style>
      </div>
    );
  }

  // ============ RENDER ============
  return (
    <div style={{
      maxWidth: '1400px',
      margin: '0 auto',
      padding: '24px',
    }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes registrarStatEnter {
          from { opacity: 0; transform: translateY(24px) scale(.94); }
          72% { opacity: 1; transform: translateY(-4px) scale(1.01); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes registrarStatSheen {
          from { transform: translateX(-150%) skewX(-18deg); }
          to { transform: translateX(250%) skewX(-18deg); }
        }
        @keyframes registrarStatGlow {
          0%, 100% { opacity: .35; transform: scale(.92); }
          50% { opacity: .7; transform: scale(1.08); }
        }
        @keyframes registrarStatIconFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }
        .registrar-stat-card {
          position: relative;
          overflow: hidden;
          isolation: isolate;
          animation: registrarStatEnter .65s cubic-bezier(.2,.8,.2,1) both !important;
          transition: transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease !important;
          will-change: transform;
        }
        .registrar-stat-card:nth-child(2) { animation-delay: 80ms !important; }
        .registrar-stat-card:nth-child(3) { animation-delay: 160ms !important; }
        .registrar-stat-card:nth-child(4) { animation-delay: 240ms !important; }
        .registrar-stat-card:nth-child(5) { animation-delay: 320ms !important; }
        .registrar-stat-card:nth-child(6) { animation-delay: 400ms !important; }
        .registrar-stat-card::before {
          content: '';
          position: absolute;
          z-index: 1;
          top: 0;
          bottom: 0;
          left: -45%;
          width: 38%;
          pointer-events: none;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,.72), transparent);
          transform: translateX(-150%) skewX(-18deg);
        }
        .registrar-stat-card::after {
          content: '';
          position: absolute;
          z-index: 0;
          width: 130px;
          height: 130px;
          right: -44px;
          top: -55px;
          border-radius: 50%;
          pointer-events: none;
          background: radial-gradient(circle, rgba(59,130,246,.13), transparent 70%);
          animation: registrarStatGlow 4s ease-in-out infinite;
        }
        .registrar-stat-card > * { position: relative; z-index: 2; }
        .registrar-stat-card > div:first-child {
          animation: registrarStatIconFloat 3s ease-in-out infinite;
          transition: transform .35s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease;
        }
        .registrar-stat-card > div:nth-child(2) > span:first-child {
          transition: color .25s ease, transform .25s ease;
        }
        .registrar-stat-card:hover,
        .registrar-stat-card:focus-visible {
          transform: translateY(-8px) scale(1.025) !important;
          box-shadow: 0 20px 36px -12px rgba(37,99,235,.3), 0 8px 18px -8px rgba(15,23,42,.16) !important;
          outline: none;
        }
        .registrar-stat-card:hover::before,
        .registrar-stat-card:focus-visible::before { animation: registrarStatSheen .75s ease-out; }
        .registrar-stat-card:hover > div:first-child,
        .registrar-stat-card:focus-visible > div:first-child {
          transform: translateY(-3px) rotate(-5deg) scale(1.08);
          box-shadow: 0 8px 16px rgba(37,99,235,.18);
        }
        .registrar-stat-card:hover > div:nth-child(2) > span:first-child,
        .registrar-stat-card:focus-visible > div:nth-child(2) > span:first-child {
          color: #2563eb !important;
          transform: scale(1.08);
          transform-origin: left center;
        }
        @media (prefers-reduced-motion: reduce) {
          .registrar-stat-card, .registrar-stat-card::after, .registrar-stat-card > div:first-child {
            animation: none !important;
            transition: none !important;
          }
          .registrar-stat-card:hover, .registrar-stat-card:focus-visible { transform: none !important; }
          .registrar-stat-card:hover::before, .registrar-stat-card:focus-visible::before { animation: none !important; }
        }
        
        /* 👇 3D ANIMATIONS FOR OUTER BATCH WRAPPER 👇 */
        .batch-3d-wrapper {
          transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease;
        }
        .batch-3d-wrapper:hover {
          transform: translateY(-4px);
          box-shadow: 0 15px 30px -5px rgba(0,0,0,0.1);
        }

        /* 👇 3D ANIMATIONS FOR INNER BATCH CARDS 👇 */
        /* This targets the buttons inside the BatchProcessor component */
        .batch-inner-card {
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
          cursor: pointer !important;
        }
        .batch-inner-card:hover {
          transform: translateY(-6px) scale(1.02) !important;
          box-shadow: 0 10px 20px -5px rgba(0,0,0,0.15) !important;
          border-color: #3b82f6 !important; /* Optional: Adds a blue glow border on hover */
        }
        .batch-inner-card:active {
          transform: translateY(0) scale(0.98) !important;
        }

        /* 👇 3D ANIMATIONS FOR TABLE & BUTTONS 👇 */
        .table-row-3d {
          transition: all 0.3s ease;
        }
        .table-row-3d:hover {
          background: #f8fafc !important;
          transform: scale(1.002);
          box-shadow: 0 4px 10px rgba(0,0,0,0.03);
          z-index: 10;
          position: relative;
        }

        .action-btn-3d {
          transition: all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
        }
        .action-btn-3d:hover {
          transform: translateY(-3px) scale(1.05);
        }
        .action-btn-3d:active {
          transform: translateY(1px) scale(0.98);
        }

        @keyframes premiumHeaderEnter {
          from { opacity: 0; transform: translateY(-12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes premiumHeaderSweep {
          from { background-position: 0% 50%; }
          to { background-position: 200% 50%; }
        }
        .premium-dashboard-header {
          position: relative;
          isolation: isolate;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 28px;
          padding: 24px 28px;
          overflow: hidden;
          border: 1px solid rgba(255,255,255,.16);
          border-radius: 20px;
          background: linear-gradient(118deg, #0b1020 0%, #312e81 42%, #4f46e5 76%, #0891b2 125%);
          box-shadow: 0 18px 42px -20px rgba(49,46,129,.72), inset 0 1px 0 rgba(255,255,255,.12);
          animation: premiumHeaderEnter .6s cubic-bezier(.2,.8,.2,1) both;
        }
        .premium-dashboard-header::before {
          content: '';
          position: absolute;
          z-index: 0;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, #60a5fa, #a78bfa, #22d3ee, #60a5fa);
          background-size: 200% 100%;
          animation: premiumHeaderSweep 7s linear infinite;
        }
        .premium-dashboard-header::after {
          content: '';
          position: absolute;
          z-index: 0;
          width: 360px;
          height: 220px;
          right: 18%;
          top: -150px;
          border-radius: 50%;
          pointer-events: none;
          background: radial-gradient(ellipse, rgba(167,139,250,.25), transparent 70%);
        }
        .premium-dashboard-header-copy,
        .premium-dashboard-header-actions { position: relative; z-index: 1; }
        .premium-dashboard-header h1 {
          color: #fff !important;
          font-size: clamp(24px, 3vw, 32px) !important;
          letter-spacing: -.035em;
          text-shadow: 0 3px 18px rgba(15,23,42,.28);
        }
        .premium-dashboard-header h1 svg {
          color: #bfdbfe !important;
          vertical-align: middle;
          filter: drop-shadow(0 3px 8px rgba(96,165,250,.45));
        }
        .premium-dashboard-header .premium-dashboard-subtitle {
          color: rgba(239,246,255,.82) !important;
          margin-top: 7px !important;
          line-height: 1.5;
        }
        .premium-dashboard-header .premium-dashboard-workflow-label { color: #bfdbfe !important; }
        .premium-dashboard-header .premium-dashboard-workflow-text { color: rgba(239,246,255,.82) !important; }
        .premium-dashboard-header .premium-dashboard-warning { color: #fde68a !important; }
        .premium-dashboard-header .premium-dashboard-error { color: #fecaca !important; }
        .premium-dashboard-header .premium-dashboard-success { color: #bbf7d0 !important; }
        .premium-dashboard-header-actions {
          display: flex;
          gap: 10px !important;
          flex-wrap: wrap;
        }
        .premium-dashboard-header-button {
          border: 1px solid rgba(255,255,255,.24) !important;
          border-radius: 11px !important;
          background: rgba(255,255,255,.11) !important;
          color: #fff !important;
          font-weight: 600;
          backdrop-filter: blur(12px);
          box-shadow: 0 6px 18px rgba(2,6,23,.16);
          transition: transform .22s ease, background .22s ease, box-shadow .22s ease !important;
        }
        .premium-dashboard-header-button:hover:not(:disabled) {
          transform: translateY(-3px) !important;
          background: rgba(255,255,255,.2) !important;
          box-shadow: 0 10px 24px rgba(2,6,23,.24) !important;
        }
        .premium-dashboard-header-button:active:not(:disabled) { transform: translateY(0) scale(.98) !important; }
        .premium-dashboard-header-button--highlight {
          border-color: rgba(196,181,253,.48) !important;
          background: linear-gradient(135deg, #7c3aed, #4f46e5 58%, #0891b2) !important;
          box-shadow: 0 8px 22px rgba(79,70,229,.36);
        }
        @media (max-width: 700px) {
          .premium-dashboard-header { align-items: flex-start; padding: 21px; }
          .premium-dashboard-header-actions { width: 100%; }
          .premium-dashboard-header-button { justify-content: center; flex: 1 1 auto; }
        }
        @media (prefers-reduced-motion: reduce) {
          .premium-dashboard-header, .premium-dashboard-header::before { animation: none !important; }
          .premium-dashboard-header-button { transition: none !important; }
          .premium-dashboard-header-button:hover:not(:disabled) { transform: none !important; }
        }
        @media (max-width: 768px) {
          .stats-grid { grid-template-columns: repeat(3, 1fr) !important; }
          .search-filter-bar { flex-direction: column !important; }
          .students-table-container { overflow-x: auto; }
          .action-buttons { flex-wrap: wrap !important; }
        }
      `}</style>

      {/* HEADER */}
      <div className="premium-dashboard-header">
        <div className="premium-dashboard-header-copy">
          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            color: '#0f172a',
            margin: 0,
          }} className="registrar-dashboard-title">
            <FileText size={28} style={{ display: 'inline', marginRight: '8px', color: '#2563eb' }} />
            Registrar Dashboard
          </h1>
          <p style={{
            color: '#64748b',
            margin: '4px 0 0 0',
          }} className="premium-dashboard-subtitle">
            Manage student registrations, documents, and accounts
            <br />
            <span style={{ fontSize: '13px' }}>
              <span style={{ fontWeight: 'bold', color: '#2563eb' }} className="premium-dashboard-workflow-label">📋 Workflow:</span> 
              <span style={{ color: '#64748b' }} className="premium-dashboard-workflow-text"> Notify → Upload → Verify → Activate</span>
            </span>
            {dataSource === 'none' && !isUsingSampleData && (
              <span style={{ display: 'block', color: '#dc2626', fontSize: '14px', marginTop: '4px' }} className="premium-dashboard-error">⚠️ No data loaded</span>
            )}
            {isUsingSampleData && (
              <span style={{ display: 'block', color: '#f59e0b', fontSize: '14px', marginTop: '4px' }} className="premium-dashboard-warning">⚠️ Using SAMPLE data</span>
            )}
            {dataSource !== 'none' && !isUsingSampleData && students.length > 0 && (
              <span style={{ display: 'block', color: '#16a34a', fontSize: '14px', marginTop: '4px' }} className="premium-dashboard-success">✅ {students.length} students from database</span>
            )}
            {error && (
              <span style={{ display: 'block', color: '#dc2626', fontSize: '14px', marginTop: '4px' }} className="premium-dashboard-error">⚠️ {error}</span>
            )}
          </p>
        </div>
        <div className="premium-dashboard-header-actions">
          <button
            className="premium-dashboard-header-button"
            onClick={() => {
              fetchStudents();
              fetchSemesterRegistrations();
            }}
            disabled={refreshing || loadingSemesterRegistrations}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: '#f1f5f9',
              border: 'none',
              borderRadius: '8px',
              color: '#475569',
              cursor: refreshing || loadingSemesterRegistrations ? 'not-allowed' : 'pointer',
              transition: 'all 0.3s ease',
              opacity: refreshing || loadingSemesterRegistrations ? 0.6 : 1,
            }}
          >
            <RefreshCw size={18} className={refreshing ? 'spinning' : ''} />
            Refresh
          </button>

          <button
            className="premium-dashboard-header-button premium-dashboard-header-button--highlight"
            type="button"
            onClick={() => navigate('/registrar/results')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: '#0f766e',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            <FileText size={18} />
            Results & Certificates
          </button>

          <button
            className="premium-dashboard-header-button"
            type="button"
            onClick={() => navigate('/registrar/department-placements')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: '#7c3aed',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
          >
            <Building2 size={18} />
            Manage Departments
          </button>

          <button
            className="premium-dashboard-header-button"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 20px',
              background: '#2563eb',
              border: 'none',
              borderRadius: '8px',
              color: 'white',
              cursor: 'pointer',
              transition: 'all 0.3s ease',
            }}
          onClick={handleExport}>
            <Download size={18} />
            Export
          </button>
        </div>
      </div>
      {/* STATS CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '24px' }} className="stats-grid">
        
        <div className="registrar-stat-card" onClick={() => handleFilter('all')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #3b82f6', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 0.5s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#eff6ff', color: '#3b82f6' }}><Users size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.total}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Total Students</span></div>
        </div>

        <div className="registrar-stat-card" onClick={() => handleFilter('pending_upload')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #f59e0b', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 0.6s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fef3c7', color: '#f59e0b' }}><Bell size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.pending_upload}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Awaiting Docs</span></div>
        </div>

        <div className="registrar-stat-card" onClick={() => handleFilter('documents')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #8b5cf6', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 0.7s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ede9fe', color: '#8b5cf6' }}><Upload size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.documents_submitted}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Docs Uploaded</span></div>
        </div>

        <div className="registrar-stat-card" onClick={() => handleFilter('ready')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #22c55e', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 0.8s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#dcfce7', color: '#22c55e' }}><UserPlus size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.ready_for_activation}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Ready to Activate</span></div>
        </div>

        <div className="registrar-stat-card" onClick={() => handleFilter('active')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #0ea5e9', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 0.9s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e0f2fe', color: '#0ea5e9' }}><CheckCircle size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.active}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Active</span></div>
        </div>

        <div className="registrar-stat-card" onClick={() => handleFilter('notified')} style={{ background: 'white', padding: '20px', borderRadius: '16px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', borderLeft: '4px solid #f97316', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.3s ease', animation: 'fadeUp 1s ease-out' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#ffedd5', color: '#f97316' }}><Send size={24} /></div>
          <div><span style={{ fontSize: '24px', fontWeight: 700, color: '#0f172a', display: 'block', lineHeight: 1.2 }}>{stats.notification_sent}</span><span style={{ fontSize: '14px', color: '#64748b', fontWeight: 500 }}>Notified</span></div>
        </div>
      </div>

      {/* ============ BATCH PROCESSING SECTION ============ */}
      <div style={{
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flexWrap: 'wrap',
      }}>
        <label htmlFor="registrar-batch-action" style={{ fontWeight: 600, color: '#334155' }}>
          Batch actions
        </label>
        <select
          id="registrar-batch-action"
          value={activeBatchAction}
          onChange={(event) => setActiveBatchAction(event.target.value)}
          style={{
            minWidth: '280px',
            padding: '10px 12px',
            border: '1px solid #cbd5e1',
            borderRadius: '8px',
            background: 'white',
            color: '#0f172a',
            fontSize: '14px',
          }}
        >
          <option value="">Select a batch action...</option>
          <option value="activation">Batch Student Activation</option>
          <option value="id-generation">Batch Student ID Generation</option>
          <option value="document-verification">Batch Document Verification</option>
          <option value="document-notification">Batch Notify — Upload Documents</option>
        </select>
      </div>

      {activeBatchAction === 'activation' && (
      <div className="batch-3d-wrapper">
      <BatchProcessor
        endpoint="/analytics/batch/activate-students/"
        title="Batch Student Activation"
        description="Activate multiple students at once"
        icon={UserPlus}
        batchTypes={[
          { value: 'ids', label: 'By Student IDs', icon: '📋', description: 'Comma separated IDs' },
          { value: 'department', label: 'By Department', icon: '🏛️', description: 'Department name' },
          { value: 'semester', label: 'By Semester', icon: '📚', description: 'Semester number (1-8)' },
          { value: 'all', label: 'All Eligible', icon: '👥', description: 'All students ready for activation' },
        ]}
        onSuccess={() => {
          fetchStudents();
        }}
        color="blue"
        bgColor="#eff6ff"
      />
</div>
      )}
      {/* Batch ID Generation */}
      {activeBatchAction === 'id-generation' && (
      <div className="batch-3d-wrapper">
      <BatchProcessor
        endpoint="/analytics/batch/generate-ids/"
        title="Batch Student ID Generation"
        description="Generate IDs for multiple students at once"
        icon={CreditCard}
        batchTypes={[
          { value: 'ids', label: 'By Student IDs', icon: '📋', description: 'Comma separated IDs' },
          { value: 'department', label: 'By Department', icon: '🏛️', description: 'Department name' },
          { value: 'all', label: 'All Eligible', icon: '👥', description: 'All verified students without ID' },
        ]}
        onSuccess={() => {
          fetchStudents();
        }}
        color="purple"
        bgColor="#f5f3ff"
      />
</div>
      )}
      {/* Batch Document Verification */}
      {activeBatchAction === 'document-verification' && (
      <div className="batch-3d-wrapper">
      <BatchProcessor
        endpoint="/analytics/batch/verify-documents/"
        title="Batch Document Verification"
        description="Verify documents for multiple students at once"
        icon={FileText}
        batchTypes={[
          { value: 'ids', label: 'By Student IDs', icon: '📋', description: 'Comma separated IDs' },
          { value: 'department', label: 'By Department', icon: '🏛️', description: 'Department name' },
          { value: 'all', label: 'All Pending', icon: '📄', description: 'All students with uploaded documents' },
        ]}
        onSuccess={() => {
          fetchStudents();
        }}
        color="orange"
        bgColor="#fff7ed"
      />
      </div>
      )}
{/* ============ BATCH NOTIFY — UPLOAD DOCUMENTS ============ */}
{activeBatchAction === 'document-notification' && (
<div className="batch-3d-wrapper">
<BatchProcessor
  endpoint="/analytics/batch/send-notifications/"
  title="Batch Notify — Upload Documents"
  description="Send 'Please upload your documents' notifications to multiple students at once"
  icon={Bell}
  color="purple"
  bgColor="#f5f3ff"
  defaultPayload={{
    title: '📄 Document Upload Required',
    message:
      'Your payment has been verified. Please upload your Grade 8 Certificate, Grade 12 Certificate, and Transcript for verification.',
    notification_type: 'SYSTEM_ALERT',
    link: '/upload-documents',
  }}
  batchTypes={[
    {
      value: 'all_pending_upload',
      label: 'All Awaiting Documents',
      icon: '📄',
      description:
        'Notify every student whose payment is VERIFIED but has not uploaded documents yet',
    },
    {
      value: 'department',
      label: 'By Department',
      icon: '🏛️',
      description:
        'Notify pending-upload students in a specific department',
    },
    {
      value: 'ids',
      label: 'By Student DB IDs',
      icon: '📋',
      description:
        'Notify specific students by their database IDs (comma separated)',
    },
  ]}
  onSuccess={() => {
    fetchStudents();
  }}
/>
</div>
)}

      {/* SEARCH AND FILTER */}
      <div style={{
        display: 'flex',
        gap: '16px',
        marginBottom: '24px',
      }} className="search-filter-bar">
        <div style={{
          flex: 1,
          position: 'relative',
        }}>
          <Search size={20} style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#94a3b8',
          }} />
          <input
            type="text"
            placeholder="Search by Name, Email, or Student ID..."
            value={searchTerm}
            onChange={handleSearch}
            style={{
              width: '100%',
              padding: '10px 12px 10px 40px',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '16px',
              transition: 'all 0.3s ease',
            }}
            onFocus={(e) => {
              e.currentTarget.style.outline = 'none';
              e.currentTarget.style.borderColor = '#3b82f6';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = '#e2e8f0';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
        </div>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <Filter size={20} />
          <select
            value={filterStatus}
            onChange={(e) => handleFilter(e.target.value)}
            style={{
              padding: '10px 12px',
              border: '2px solid #e2e8f0',
              borderRadius: '8px',
              fontSize: '16px',
              background: 'white',
              transition: 'all 0.3s ease',
            }}
          >
            <option value="all">All Students</option>
            <option value="pending_upload">Awaiting Documents</option>
            <option value="documents">Documents Uploaded</option>
            <option value="ready">Ready to Activate</option>
            <option value="active">Active</option>
            <option value="notified">Notified</option>
          </select>
        </div>
      </div>

      <section style={{ marginBottom: 24, background: '#fff', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,.1)', overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px', borderBottom: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: 0, color: '#0f172a', fontSize: 18 }}>Students Awaiting Semester Registration</h2>
          <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: 13 }}>
            Finance-verified payments {semesterRegistrationTerm ? `for ${semesterRegistrationTerm}` : 'for the active term'}.
          </p>
        </div>
        {loadingSemesterRegistrations ? (
          <p style={{ padding: 20, color: '#64748b' }}>Loading registration queue…</p>
        ) : semesterRegistrations.length === 0 ? (
          <p style={{ padding: 20, margin: 0, color: '#64748b' }}>No students are awaiting registration.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead style={{ background: '#f8fafc' }}>
                <tr>
                  {['Student', 'Student ID', 'Department', 'Verified payment', 'Next term', 'Action'].map((label) => (
                    <th key={label} style={{ padding: '11px 14px', textAlign: 'left', color: '#64748b', fontSize: 12, textTransform: 'uppercase' }}>{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {semesterRegistrations.map((student) => (
                  <tr key={student.student_id} style={{ borderTop: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '12px 14px' }}>
                      <strong style={{ display: 'block', color: '#0f172a' }}>{student.student_name}</strong>
                      <span style={{ color: '#64748b', fontSize: 12 }}>{student.email}</span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{student.student_number || '—'}</td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{student.department || '—'}</td>
                    <td style={{ padding: '12px 14px', color: '#047857', fontWeight: 600 }}>
                      ETB {student.amount}
                      <span style={{ display: 'block', color: '#64748b', fontSize: 12 }}>{student.transaction_id}</span>
                    </td>
                    <td style={{ padding: '12px 14px', color: '#334155' }}>
                      Year {student.target_year}, Semester {student.target_semester}
                      {student.is_retake ? ' · Retake' : ''}
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <button
                        type="button"
                        onClick={() => registerStudentForSemester(student)}
                        disabled={registeringStudentId !== null}
                        style={{ padding: '8px 12px', border: 0, borderRadius: 7, background: '#059669', color: '#fff', fontWeight: 600, cursor: registeringStudentId !== null ? 'wait' : 'pointer', opacity: registeringStudentId !== null ? 0.65 : 1 }}
                      >
                        {registeringStudentId === student.student_id ? 'Registering…' : 'Register'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* STUDENTS TABLE */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
        overflow: 'hidden',
      }}>
        <div style={{ overflowX: 'auto' }} className="students-table-container">
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
          }}>
            <thead style={{ background: '#f8fafc' }}>
              <tr>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}>Student</th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}>Student ID</th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}>Department</th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}>Payment</th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}>Status</th>
                <th style={{
                  padding: '12px 16px',
                  textAlign: 'left',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#64748b',
                  textTransform: 'uppercase',
                }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{
                    textAlign: 'center',
                    padding: '48px',
                  }}>
                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '12px',
                      color: '#94a3b8',
                    }}>
                      <Users size={48} style={{ opacity: 0.5 }} />
                      <p style={{ margin: 0, fontSize: '16px' }}>
                        {error || 'No students found in database'}
                      </p>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                        <button
                          onClick={fetchStudents}
                          style={{
                            padding: '8px 20px',
                            background: '#3b82f6',
                            color: 'white',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                          }}
                        >
                          Refresh
                        </button>

                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id || Math.random()}
                    className="table-row-3d"
                    style={{
                      borderBottom: '1px solid #f1f5f9',
                      cursor: 'default',
                    }}
                  >
                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                    }}>
                      <div>
                        <span style={{
                          fontWeight: 500,
                          color: '#0f172a',
                          display: 'block',
                        }}>{student.user?.full_name || 'Unknown'}</span>
                        <span style={{
                          fontSize: '12px',
                          color: '#94a3b8',
                        }}>{student.user?.email || ''}</span>
                      </div>
                    </td>

                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                      color: '#475569',
                    }}>
                      {student.student_id || '—'}
                    </td>

                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                      color: '#475569',
                    }}>
                      {student.department || '—'}
                    </td>

                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                    }}>
                      {student.payment_status === 'VERIFIED' ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 500,
                          background: '#dcfce7',
                          color: '#16a34a',
                        }}>
                          <DollarSign size={14} />
                          VERIFIED
                        </span>
                      ) : (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          padding: '4px 12px',
                          borderRadius: '20px',
                          fontSize: '12px',
                          fontWeight: 500,
                          background: '#fef3c7',
                          color: '#d97706',
                        }}>
                          <Clock size={14} />
                          PENDING
                        </span>
                      )}
                    </td>

                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                    }}>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                        {getStatusBadge(student)}
                        {student.documents_status === 'REJECTED' && student.documents_rejection_reason && (
                          <span style={{ fontSize: '12px', color: '#b91c1c' }}>
                            Comment to student: {student.documents_rejection_reason}
                          </span>
                        )}
                      </div>
                    </td>

                    <td style={{
                      padding: '12px 16px',
                      fontSize: '14px',
                    }}>
                      <div style={{
                        display: 'flex',
                        gap: '6px',
                        flexWrap: 'wrap',
                      }} className="action-buttons">
                        
                                               {/* 1. SEND NOTIFICATION */}
                        {student.payment_status === 'VERIFIED' && !student.documents_submitted && (
                          <button
                            className="action-btn-3d"
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowNotifyModal(true);
                            }}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px', cursor: 'pointer',
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#dbeafe', color: '#2563eb', fontSize: '12px',
                            }}
                            title="Send Document Upload Notification"
                          >
                            <Bell size={16} /> Notify
                          </button>
                        )}

                        {/* 2. VIEW DOCUMENTS */}
                        {(student.grade_8_certificate || student.grade_12_certificate || student.transcript || student.other_documents || student.documents_submitted) && (
                          <button
                            className="action-btn-3d"
                            onClick={() => { setSelectedStudent(student); setShowDocumentModal(true); }}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px', cursor: 'pointer',
                              transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#f1f5f9', color: '#475569', fontSize: '12px',
                            }}
                            title="View Documents"
                          >
                            <Eye size={16} /> View Docs
                          </button>
                        )}

                        {/* 3. VERIFY DOCUMENTS */}
                        {student.documents_submitted && !student.documents_verified && student.documents_status !== 'REJECTED' && student.payment_status === 'VERIFIED' && (
                          <button
                            className="action-btn-3d"
                            onClick={() => {
                              setSelectedStudent(student);
                              setDocumentRejectionReason('');
                              setShowVerifyModal(true);
                            }}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px', cursor: 'pointer',
                              transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#dcfce7', color: '#22c55e', fontSize: '12px',
                            }}
                            title="Verify Documents"
                          >
                            <Check size={16} /> Verify
                          </button>
                        )}

                        {student.documents_submitted && !student.documents_verified && student.documents_status !== 'REJECTED' && student.payment_status === 'VERIFIED' && (
                          <button
                            className="action-btn-3d"
                            onClick={() => {
                              setSelectedStudent(student);
                              setDocumentRejectionReason('');
                              setShowVerifyModal(true);
                            }}
                            disabled={actionLoading}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px',
                              cursor: actionLoading ? 'not-allowed' : 'pointer',
                              transition: 'all 0.3s ease', display: 'flex',
                              alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#fee2e2', color: '#dc2626',
                              fontSize: '12px', opacity: actionLoading ? 0.6 : 1,
                            }}
                            title="Reject Documents with a Comment"
                          >
                            <XCircle size={16} /> Reject
                          </button>
                        )}

                        {/* 4. GENERATE ID */}
                        {student.documents_verified && student.payment_status === 'VERIFIED' && !student.student_id && (
                          <button
                            className="action-btn-3d"
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowIdModal(true);
                            }}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px', cursor: 'pointer',
                              transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#dbeafe', color: '#3b82f6', fontSize: '12px',
                            }}
                            title="Generate Student ID"
                          >
                            <CreditCard size={16} /> Generate ID
                          </button>
                        )}

                        {/* 5. ACTIVATE */}
                        {student.documents_verified && student.payment_status === 'VERIFIED' && student.student_id && !student.is_enrolled && (
                          <button
                            className="action-btn-3d"
                            onClick={() => {
                              setSelectedStudent(student);
                              setShowActivateModal(true);
                            }}
                            style={{
                              padding: '6px 10px', border: 'none', borderRadius: '6px', cursor: 'pointer',
                              transition: 'all 0.3s ease', display: 'flex', alignItems: 'center', justifyContent: 'center',
                              gap: '4px', background: '#22c55e', color: 'white', fontSize: '12px', fontWeight: 'bold',
                            }}
                            title="Activate Account"
                          >
                            <UserPlus size={16} /> Activate
                          </button>
                        )} 
                        {/* 6. ACTIVE badge */}
                        {student.is_enrolled && (
                          <span style={{
                            padding: '4px 12px',
                            background: '#dcfce7',
                            color: '#16a34a',
                            borderRadius: '20px',
                            fontSize: '12px',
                            fontWeight: 500,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}>
                            <CheckCircle size={14} />
                            Active
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {students.length > 0 && (
          <div style={{
            padding: '12px 16px',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '13px',
            color: '#64748b',
            flexWrap: 'wrap',
            gap: '8px',
          }}>
            <span>Showing {filteredStudents.length} of {students.length} students</span>
            <span>
              📋 Workflow: <span style={{ color: '#2563eb' }}>Notify</span> → 
              <span style={{ color: '#f59e0b' }}> Upload</span> → 
              <span style={{ color: '#8b5cf6' }}> Verify</span> → 
              <span style={{ color: '#22c55e' }}> Activate ✅</span>
            </span>
          </div>
        )}
      </div>

      {/* ============ NOTIFY MODAL ============ */}
      {showNotifyModal && selectedStudent && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowNotifyModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>
                <Bell size={24} style={{ display: 'inline', marginRight: '8px', color: '#2563eb' }} />
                Send Document Notification
              </h2>
              <button
                onClick={() => setShowNotifyModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '28px', cursor: 'pointer', color: '#94a3b8' }}
              >×</button>
            </div>
            
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '16px',
              background: '#f8fafc',
              borderRadius: '8px',
              marginBottom: '16px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Name:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.full_name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Email:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Department:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.department || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Status:</span>
                <span style={{ fontWeight: 500, color: '#f59e0b' }}>⏳ Awaiting Documents</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Payment:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ VERIFIED</span>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                fontSize: '14px',
                fontWeight: 500,
                color: '#334155',
                marginBottom: '4px',
              }}>
                Notification Message
              </label>
              <textarea
                rows="4"
                placeholder="Please upload your required documents (Grade 8, Grade 12, Transcript) for verification."
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  border: '2px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '14px',
                  resize: 'vertical',
                }}
                value={notificationMessage}
                onChange={(e) => setNotificationMessage(e.target.value)}
              />
              <p style={{
                fontSize: '12px',
                color: '#64748b',
                marginTop: '4px',
              }}>
                This notification will be sent to the student via email and in-app notification.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowNotifyModal(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  background: 'none',
                  color: '#374151',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => sendDocumentNotification(selectedStudent.id)}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  background: '#2563eb',
                  color: 'white',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <Send size={18} />
                {actionLoading ? 'Sending...' : 'Send Notification'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ DOCUMENT VIEWER MODAL ============ */}
      {showDocumentModal && selectedStudent && (
        <RegistrarDocumentViewer
          studentId={selectedStudent.id}
          onClose={() => {
            setShowDocumentModal(false);
            setSelectedStudent(null);
            fetchStudents();
          }}
          onVerify={(studentId, action, reason) => verifyStudentDocuments(studentId, action, reason)}
        />
      )}

      {/* ============ VERIFY MODAL ============ */}
      {showVerifyModal && selectedStudent && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => {
          setShowVerifyModal(false);
          setDocumentRejectionReason('');
        }}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>
                <Check size={24} style={{ display: 'inline', marginRight: '8px', color: '#22c55e' }} />
                Review Student Documents
              </h2>
              <button
                onClick={() => {
                  setShowVerifyModal(false);
                  setDocumentRejectionReason('');
                }}
                style={{ background: 'none', border: 'none', fontSize: '28px', cursor: 'pointer', color: '#94a3b8' }}
              >×</button>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '16px',
              background: '#f8fafc',
              borderRadius: '8px',
              marginBottom: '24px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Name:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.full_name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Email:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Department:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.department || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Payment:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ VERIFIED</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Documents:</span>
                <span style={{ fontWeight: 500, color: '#f59e0b' }}>📄 Uploaded - Pending Review</span>
              </div>
            </div>

            <label style={{
              display: 'block',
              marginBottom: '20px',
              color: '#334155',
              fontSize: '14px',
              fontWeight: 600,
            }}>
              Comment for the student (required to reject)
              <textarea
                value={documentRejectionReason}
                onChange={(event) => setDocumentRejectionReason(event.target.value)}
                placeholder="Explain what needs to be corrected"
                rows={3}
                maxLength={1000}
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '6px',
                  padding: '10px 12px',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  font: 'inherit',
                }}
              />
            </label>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => verifyStudentDocuments(selectedStudent.id, 'reject', documentRejectionReason.trim())}
                disabled={actionLoading || !documentRejectionReason.trim()}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  background: '#fee2e2',
                  color: '#dc2626',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <XCircle size={18} />
                Reject
              </button>
              <button
                onClick={() => verifyStudentDocuments(selectedStudent.id, 'verify')}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  background: '#dcfce7',
                  color: '#16a34a',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <CheckCircle size={18} />
                {actionLoading ? 'Processing...' : 'Verify Documents'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ GENERATE ID MODAL ============ */}
      {showIdModal && selectedStudent && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowIdModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>
                <CreditCard size={24} style={{ display: 'inline', marginRight: '8px', color: '#3b82f6' }} />
                Generate Student ID
              </h2>
              <button
                onClick={() => setShowIdModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '28px', cursor: 'pointer', color: '#94a3b8' }}
              >×</button>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '16px',
              background: '#f8fafc',
              borderRadius: '8px',
              marginBottom: '24px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Name:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.full_name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Email:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.email}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Department:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.department || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Payment:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ VERIFIED</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Documents:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ Verified</span>
              </div>
            </div>

            <p style={{
              color: '#64748b',
              marginBottom: '16px',
              fontSize: '14px',
            }}>
              This will generate a unique Student ID for this student. The student will be notified.
            </p>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowIdModal(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  background: 'none',
                  color: '#374151',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => generateStudentId(selectedStudent.id)}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  background: '#dbeafe',
                  color: '#2563eb',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <CreditCard size={18} />
                {actionLoading ? 'Generating...' : 'Generate ID'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============ ACTIVATE MODAL ============ */}
      {showActivateModal && selectedStudent && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowActivateModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '32px',
            maxWidth: '500px',
            width: '90%',
          }} onClick={(e) => e.stopPropagation()}>
            
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
            }}>
              <h2 style={{ fontSize: '24px', fontWeight: 700, margin: 0 }}>
                <UserPlus size={24} style={{ display: 'inline', marginRight: '8px', color: '#22c55e' }} />
                Activate Student Account
              </h2>
              <button
                onClick={() => setShowActivateModal(false)}
                style={{ background: 'none', border: 'none', fontSize: '28px', cursor: 'pointer', color: '#94a3b8' }}
              >×</button>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              padding: '16px',
              background: '#f8fafc',
              borderRadius: '8px',
              marginBottom: '24px',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Name:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.user?.full_name}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Student ID:</span>
                <span style={{ fontWeight: 600, color: '#2563eb', fontFamily: 'monospace' }}>
                  {selectedStudent.student_id}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Department:</span>
                <span style={{ fontWeight: 500, color: '#0f172a' }}>{selectedStudent.department || '—'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Payment:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ VERIFIED</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Documents:</span>
                <span style={{ fontWeight: 500, color: '#16a34a' }}>✅ Verified</span>
              </div>
            </div>

            <div style={{
              background: '#f0fdf4',
              padding: '16px',
              borderRadius: '8px',
              border: '1px solid #bbf7d0',
              marginBottom: '16px',
            }}>
              <p style={{
                color: '#166534',
                margin: 0,
                fontSize: '14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <CheckCircle size={18} color="#16a34a" />
                All conditions met! This student is ready for activation.
              </p>
            </div>

            <p style={{
              color: '#64748b',
              marginBottom: '16px',
              fontSize: '14px',
            }}>
              This will ACTIVATE the student's account. They will be able to:
              <ul style={{
                marginTop: '8px',
                paddingLeft: '20px',
                listStyle: 'disc',
              }}>
                <li>Enroll in courses</li>
                <li>Access all learning materials</li>
                <li>Take exams</li>
                <li>View their dashboard</li>
              </ul>
            </p>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowActivateModal(false)}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '1px solid #d1d5db',
                  borderRadius: '8px',
                  background: 'none',
                  color: '#374151',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
              >
                Cancel
              </button>
              <button
                onClick={() => activateAccount(selectedStudent.id)}
                disabled={actionLoading}
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: 600,
                  cursor: actionLoading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s ease',
                  background: '#22c55e',
                  color: 'white',
                  opacity: actionLoading ? 0.6 : 1,
                }}
              >
                <UserPlus size={18} />
                {actionLoading ? 'Activating...' : '✅ Activate Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RegistrarDashboard;