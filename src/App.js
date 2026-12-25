
// frontend/src/App.js
// COMPLETE - WITH REAL CHAT ENABLED FOR ALL ROLES

import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useParams } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ConfigProvider, theme } from 'antd';
import MainLayout from './layouts/MainLayout';
import HomePage from './pages/HomePage/HomePage';
import NewsPage from './pages/News/NewsPage';
import NewsDetailPage from './pages/News/NewsDetailPage';
import TermsPolicyPage from './pages/TermsPolicyPage';
import Header from './components/Header/Header';
import ChatWidget from './components/Chat/ChatWidget';
import { DarkModeProvider, useDarkMode } from './context/DarkModeContext';
import ProtectedRouteWithPayment from './components/ProtectedRouteWithPayment';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyOTP from './pages/auth/VerifyOTP';
import ResetPassword from './pages/auth/ResetPassword';
import AdminLogin from './pages/admin/AdminLogin';

// Student Pages
import Dashboard from './pages/Student/Dashboard';
import Courses from './pages/Student/Courses';
import CourseDetail from './pages/CourseDetail';
import Exams from './pages/Student/Exams';
import TakeExam from './pages/Student/TakeExam';          // ✅ FIXED PATH
import ExamResults from './pages/Student/ExamResults';
import ExamDetails from './pages/Student/ExamDetails'; 
import SEBReturn from './pages/Student/SEBReturn';
import SEBLaunchPage from './pages/Student/SEBLaunchPage';
import Payments from './pages/Student/Payments';
import Profile from './pages/Student/Profile';
import LiveClasses from './pages/Student/LiveClasses';
import DocumentUpload from './pages/Student/DocumentUpload';
import AssignmentResults from './pages/Student/AssignmentResults';
import DepartmentSelection from './pages/Student/DepartmentSelection';

// Live Class Component
import LiveClass from './pages/LiveClass';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherCourses from './pages/teacher/TeacherCourses';
import TeacherExams from './pages/teacher/TeacherExams';
import TeacherResults from './pages/teacher/TeacherResults';
import LiveExamView from './pages/teacher/LiveExamView';
import ProctoringImagesPage from './pages/teacher/ProctoringImagesPage';
import Greading from './pages/teacher/Grading';
// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminNews from './pages/admin/AdminNews';

// Finance Pages
import FinanceDashboard from './pages/Finance/FinanceDashboard';

// Registrar Pages
import RegistrarDashboard from './pages/Registrar/RegistrarDashboard';
import RegistrarResults from './pages/Registrar/RegistrarResults';
import DepartmentPlacements from './pages/Registrar/DepartmentPlacements';

// Department Head Pages
import DeptDashboard from './pages/DepartmentHead/DeptDashboard';
import EnrollFacePage from './pages/Student/EnrollFacePage'; 
import ProtectedRoute from './components/common/ProtectedRoute';
import AIInsights from './components/AI/AIInsights';
import Leaderboard from './components/Gamification/Leaderboard';
import AILearningPath from './components/AI/AILearningPath';
import GamificationProfile from './components/Gamification/GamificationProfile';
import CertificateViewer from './components/Certificates/IssuedCertificates';
import PerformancePrediction from './components/AI/PerformancePrediction';
import RealTimeDashboard from './components/Analytics/RealTimeDashboard';
import LanguageSelector from './components/i18n/LanguageSelector';
import CurrencySelector from './components/Payment/CurrencySelector';
// Inner component that uses dark mode context
import SessionTimeout from './components/SessionTimeout';
import Grading from './pages/teacher/Grading';
// import StartExam from './pages/Student/StartExam'; 
// import ExamPage from './pages/Student/ExamPage';
import AnimatedBackground from './components/Motion/AnimatedBackground';
import { AnimatePresence } from 'motion/react';
import { useLocation } from 'react-router-dom';
import AIAssistantWidget from './components/AIAssistantWidget';
import ContactPage from './pages/ContactPage';
// ✅ Small helper component for the redirect (needed because examId is not in scope)
const RedirectToStartExam = () => {
  const { examId } = useParams();
  return <Navigate to={`/exams/${examId}/start`} replace />;
};

// ✅ NEW: Inner component that uses useLocation (must live inside <Router>)
const AnimatedRoutes = () => {
  const location = useLocation();
  const { isDarkMode, toggleDarkMode } = useDarkMode(); // ← added: gives access to dark mode props
  const isExamPage = /^\/exams\/[^/]+\/start\/?$/.test(location.pathname);
  return (
    <>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
        {/* Public Routes with Header */}
        <Route
          path="/"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <HomePage />
            </>
          }
        />
        <Route
          path="/news"
          element={<><Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} /><NewsPage /></>}
        />
        <Route
          path="/news/:newsId"
          element={<><Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} /><NewsDetailPage /></>}
        />
        <Route
          path="/terms-and-policy"
          element={<><Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} /><TermsPolicyPage /></>}
        />
     <Route
     path="/contact"
     element={<><Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} /><ContactPage /></>}
    />


        <Route
          path="/login"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <Login />
            </>
          }
        />
        {/* ✅ ADDED ADMIN LOGIN ROUTE */}
        <Route
          path="/admin-login"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <AdminLogin />
            </>
          }
        />
        <Route
          path="/register"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <Register />
            </>
          }
        />
        <Route
          path="/forgot-password"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <ForgotPassword />
            </>
          }
        />
        <Route
          path="/verify-otp"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <VerifyOTP />
            </>
          }
        />
        <Route
          path="/reset-password"
          element={
            <>
              <Header isDarkMode={isDarkMode} toggleDarkMode={toggleDarkMode} />
              <ResetPassword />
            </>
          }
        />

        <Route
          path="/exams/:examId/launch-seb"
          element={<ProtectedRouteWithPayment roles={['STUDENT']}><SEBLaunchPage /></ProtectedRouteWithPayment>}
        />

        {/* Protected Routes - With MainLayout */}
        <Route element={<MainLayout />}>
          {/* Student Routes */}
          <Route path="/dashboard" element={<ProtectedRouteWithPayment roles={['STUDENT']}><Dashboard /></ProtectedRouteWithPayment>} />
          <Route path="/courses" element={<ProtectedRouteWithPayment roles={['STUDENT']}><Courses /></ProtectedRouteWithPayment>} />
          <Route path="/courses/:id" element={<ProtectedRouteWithPayment roles={['STUDENT']}><CourseDetail /></ProtectedRouteWithPayment>} />
          <Route path="/exams" element={<ProtectedRouteWithPayment roles={['STUDENT']}><Exams /></ProtectedRouteWithPayment>} />
          
          {/* ✅ THE SECURE EXAM ROUTES */}
          
          {/* 1. View Exam Details (Read Only) */}
          <Route path="/exams/:examId/details" element={<ProtectedRouteWithPayment roles={['STUDENT']}><ExamDetails /></ProtectedRouteWithPayment>} />
          
          {/* 2. SECURE START EXAM (Identity Verification Gatekeeper) */}
          <Route path="/exams/:examId/start" element={<ProtectedRouteWithPayment roles={['STUDENT']}><TakeExam /></ProtectedRouteWithPayment>} />

          {/* 3. Redirect old /take route to the new /start route */}
          <Route
            path="/exams/:examId/take"
            element={<RedirectToStartExam />}
          />

          {/* Results & Others */}
          <Route path="/seb-return" element={<ProtectedRoute roles={['STUDENT']}><SEBReturn /></ProtectedRoute>} />
          <Route path="/results" element={<ProtectedRoute roles={['STUDENT']}><ExamResults /></ProtectedRoute>} />
          <Route path="/payments" element={<ProtectedRoute roles={['STUDENT']}><Payments /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/live-classes" element={<ProtectedRouteWithPayment roles={['STUDENT', 'TEACHER']}><LiveClasses /></ProtectedRouteWithPayment>} />
          <Route path="/upload-documents" element={<ProtectedRoute roles={['STUDENT']}><DocumentUpload /></ProtectedRoute>} />
          <Route path="/assignment-results" element={<ProtectedRoute roles={['STUDENT']}><AssignmentResults /></ProtectedRoute>} />
          <Route path="/department-selection" element={<ProtectedRoute roles={['STUDENT']}><DepartmentSelection /></ProtectedRoute>} />
          <Route path="/live-class/:courseId" element={<ProtectedRouteWithPayment roles={['STUDENT', 'TEACHER']}><LiveClass /></ProtectedRouteWithPayment>} />
          <Route path="/enroll-face" element={<ProtectedRoute roles={['STUDENT', 'TEACHER']}><EnrollFacePage /></ProtectedRoute>} />
          
          {/* Teacher Routes */}
          <Route path="/teacher/dashboard" element={<ProtectedRoute roles={['TEACHER']}><TeacherDashboard /></ProtectedRoute>} />
          <Route path="/teacher/courses" element={<ProtectedRoute roles={['TEACHER']}><TeacherCourses /></ProtectedRoute>} />
          <Route path="/teacher/exams" element={<ProtectedRoute roles={['TEACHER']}><TeacherExams /></ProtectedRoute>} />
          <Route path="/teacher/results" element={<ProtectedRoute roles={['TEACHER']}><TeacherResults /></ProtectedRoute>} />
          <Route path="/teacher/exams/:examId/live" element={<ProtectedRoute roles={['TEACHER']}><LiveExamView /></ProtectedRoute>} />
          <Route path="/teacher/courses/:courseId/proctoring-images" element={<ProtectedRoute roles={['TEACHER']}><ProctoringImagesPage /></ProtectedRoute>} />
          <Route path="/teacher/grade/:type/:id" element={<Grading />} />
          
          {/* Admin Routes */}
          <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/dashboard/new" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/news" element={<ProtectedRoute roles={['ADMIN']}><AdminNews /></ProtectedRoute>} />
          <Route path="/admin/proctoring-review" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />

          {/* Finance Routes */}
          <Route path="/finance/dashboard" element={<ProtectedRoute roles={['FINANCE', 'ADMIN']}><FinanceDashboard /></ProtectedRoute>} />

          {/* Registrar Routes */}
          <Route path="/registrar/dashboard" element={<ProtectedRoute roles={['REGISTRAR', 'ADMIN']}><RegistrarDashboard /></ProtectedRoute>} />
          <Route path="/registrar/results" element={<ProtectedRoute roles={['REGISTRAR', 'ADMIN']}><RegistrarResults /></ProtectedRoute>} />
          <Route path="/registrar/department-placements" element={<ProtectedRoute roles={['REGISTRAR', 'ADMIN']}><DepartmentPlacements /></ProtectedRoute>} />

          {/* Department Head Routes */}
          <Route path="/dept/dashboard" element={<ProtectedRoute roles={['DEPT_HEAD']}><DeptDashboard /></ProtectedRoute>} />

          {/* AI & Gamification Routes */}
          <Route path="/ai-insights" element={<ProtectedRoute roles={['STUDENT']}><AIInsights /></ProtectedRoute>} />
          <Route path="/leaderboard" element={<ProtectedRoute roles={['STUDENT']}><Leaderboard /></ProtectedRoute>} />
          <Route path="/learning-path" element={<ProtectedRoute roles={['STUDENT']}><AILearningPath /></ProtectedRoute>} />
          <Route path="/gamification" element={<ProtectedRoute roles={['STUDENT']}><GamificationProfile /></ProtectedRoute>} />
          <Route path="/certificates" element={<ProtectedRouteWithPayment roles={['STUDENT']}><CertificateViewer /></ProtectedRouteWithPayment>} />
          <Route path="/predictions" element={<ProtectedRoute roles={['STUDENT']}><PerformancePrediction /></ProtectedRoute>} />
          <Route path="/admin/analytics" element={<ProtectedRoute roles={['ADMIN']}><RealTimeDashboard /></ProtectedRoute>} />
        </Route>

        {/* ✅ CATCH-ALL MUST BE THE VERY LAST ROUTE */}
        <Route path="*" element={<Navigate to="/" replace />} />

        </Routes>
      </AnimatePresence>
      {!isExamPage && <ChatWidget />}
      {!isExamPage && <AIAssistantWidget />}
    </>
  );
};


const AppContent = () => {
  const { isDarkMode, toggleDarkMode } = useDarkMode();

  return (
    <ConfigProvider
      theme={{
        algorithm: isDarkMode ? theme.darkAlgorithm : theme.defaultAlgorithm,
        token: {
          colorPrimary: '#3b82f6',
          borderRadius: 8,
          fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif',
        },
      }}
    >
      <div className={isDarkMode ? 'dark' : ''}>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: isDarkMode ? '#1e293b' : '#ffffff',
              color: isDarkMode ? '#f1f5f9' : '#0f172a',
            },
          }}
        />
         
        <Router>
         <SessionTimeout> 
          <AnimatedRoutes />
          </SessionTimeout>
          <AnimatedBackground dark={isDarkMode} density={60} />
        </Router>
        
      </div>
    </ConfigProvider>
  );
};

// Main App component with DarkModeProvider
function App() {
  return (
    <DarkModeProvider>
      <AppContent />
    </DarkModeProvider>
  );
}

export default App;