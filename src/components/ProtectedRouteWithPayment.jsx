// frontend/src/components/ProtectedRouteWithPayment.jsx
// ✅ GLOBAL PAYMENT GUARD - REDIRECTS LOCKED STUDENTS TO PAYMENTS

import React, { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../api/api';
import toast from 'react-hot-toast';

const ProtectedRouteWithPayment = ({ children, roles = [] }) => {
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const isPendingStudent = String(user?.role || '').toUpperCase() === 'STUDENT'
    && user?.student_profile?.is_enrolled === false;

  useEffect(() => {
    let active = true;
    setIsChecking(true);
    setIsLocked(false);

    const checkPaymentAccess = async () => {
      if (
        !isAuthenticated
        || String(user?.role || '').toUpperCase() !== 'STUDENT'
        || (isPendingStudent && location.pathname === '/dashboard')
      ) {
        if (active) setIsChecking(false);
        return;
      }

      try {
        const response = await api.get('/analytics/check-access/?service_type=ALL_SERVICES');

        if (response.data.has_access === false || response.data.is_locked === true) {
          if (active) {
            setIsLocked(true);
            toast.error('🔒 Your account is locked. Please make payment.');
          }
        }
      } catch (error) {
        if (active && error.response?.status === 403) {
          setIsLocked(true);
          toast.error('🔒 Your account is locked. Please make payment.');
        }
      } finally {
        if (active) setIsChecking(false);
      }
    };

    checkPaymentAccess();
    return () => {
      active = false;
    };
  }, [
    isAuthenticated,
    isPendingStudent,
    location.pathname,
    user?.role,
  ]);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles.length > 0) {
    const userRole = user?.role?.toUpperCase();
    const hasRole = roles.some(role => role.toUpperCase() === userRole);
    if (!hasRole) {
      return <Navigate to="/" replace />;
    }
  }

  // Pending students can access the dashboard to complete registration.
  if (isPendingStudent && location.pathname === '/dashboard') {
    return children;
  }

  if (isLocked) {
    return <Navigate to="/payments?locked=true" replace />;
  }

  if (isChecking) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight: '300px',
        flexDirection: 'column',
      }}>
        <div style={{
          width: '40px',
          height: '40px',
          border: '4px solid #e2e8f0',
          borderTopColor: '#3b82f6',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
        <p style={{ color: '#64748b', marginTop: '12px' }}>Checking access...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  return children;
};

export default ProtectedRouteWithPayment;