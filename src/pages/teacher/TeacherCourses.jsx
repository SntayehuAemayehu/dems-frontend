// frontend/src/pages/teacher/TeacherCourses.jsx
// COMPLETE - WITH VIDEO UPLOAD SUPPORT AND FIXES

import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { Modal } from 'antd';
import { 
  Plus, BookOpen, Users, Clock, Eye, EyeOff, Video, 
  Upload, FileText, Trash2, X, Calendar, 
  Paperclip, Download, CheckCircle, AlertCircle,
  Edit, Copy, Link as LinkIcon, MessageSquare,
  File, FolderOpen, Archive, Play, Music,
  Image, FileSpreadsheet, FileCode, FileJson
} from 'lucide-react';
import toast from 'react-hot-toast';
import { fetchCourses } from '../../store/slices/courseSlice';
import api, { getAllPages } from '../../api/api';
import CourseFilePreview from '../../components/CourseFilePreview';
import { downloadCourseFile, getCourseFileName, isOfficeDocument, openCourseFile } from '../../utils/courseFiles';

  const TeacherCourses = () => {
  const dispatch = useDispatch();
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useSelector((state) => state.auth || {});
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const [materialModalMode, setMaterialModalMode] = useState('add');
  const [assignmentModalMode, setAssignmentModalMode] = useState('add');
  const [showViewModal, setShowViewModal] = useState(false); // For View Button
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [materialsLoading, setMaterialsLoading] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [assignmentsError, setAssignmentsError] = useState('');
  const [togglingAssignmentId, setTogglingAssignmentId] = useState(null);
  const [materialData, setMaterialData] = useState({
    title: '',
    description: '',
    material_type: 'PDF',
    file: null,
  });
  const [assignmentData, setAssignmentData] = useState({
    title: '',
    description: '',
    due_date: '',
    total_marks: 100,
    attachment: null,
    video_attachment: null,
    link_url: '',
  });
  const [filePreview, setFilePreview] = useState(null);
  const [assignmentFilePreview, setAssignmentFilePreview] = useState(null);
  const [assignmentVideoPreview, setAssignmentVideoPreview] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    fetchTeacherCourses();
  }, []);
 
  const fetchTeacherCourses = async () => {
    try {
      setIsLoading(true);
      console.log('🔄 Fetching courses for teacher:', user?.id);
      
      const response = await api.get('/courses/');
      let allCourses = [];
      
      if (response.data && response.data.results) {
        allCourses = response.data.results;
      } else if (Array.isArray(response.data)) {
        allCourses = response.data;
      }

      // ✅ FIX: Strict matching, then set the state
      const filteredCourses = allCourses.filter(c => Number(c.instructor) === Number(user?.id));
      setCourses(filteredCourses);
      
      console.log('✅ Teacher Courses Loaded:', filteredCourses);
    } catch (error) {
      console.error('❌ Failed to fetch courses:', error);
      toast.error('Failed to load courses');
      setCourses([]);
    } finally {
      setIsLoading(false);
    }
  };
  const myCourses = courses;
  const handleUploadMaterial = async (e) => {
    e.preventDefault();
    if (!materialData.file) {
      toast.error('Please select a file');
      return;
    }
    
    setLoading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('title', materialData.title);
    formData.append('description', materialData.description);
    formData.append('material_type', materialData.material_type);
    formData.append('file', materialData.file);
    
    try {
      const response = await api.post(`/courses/${selectedCourse.id}/materials/`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}` // Ensure token is sent
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      });
      
      console.log('✅ Material uploaded:', response.data);
      toast.success('Material uploaded successfully!');
      setShowMaterialModal(false);
      fetchMaterials(selectedCourse.id);
      setMaterialData({
        title: '',
        description: '',
        material_type: 'PDF',
        file: null,
      });
      setFilePreview(null);
      setUploadProgress(0);
    } catch (error) {
      console.error('❌ Failed to upload material:', error);
      if (error.response?.status === 403) {
        toast.error('Permission denied. Please make sure you are the instructor of this course.');
      } else {
        toast.error(error.response?.data?.error || 'Failed to upload material');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchMaterials = async (courseId) => {
    try {
      setMaterialsLoading(true);
      setMaterials(await getAllPages(`/courses/${courseId}/materials/`));
    } catch (error) {
      console.error('Failed to fetch materials:', error);
      setMaterials([]);
      toast.error(error.response?.data?.detail || 'Could not load course materials.');
    } finally {
      setMaterialsLoading(false);
    }
  };

  const handleDeleteMaterial = (materialId) => {
    Modal.confirm({
      title: 'Delete material?',
      content: 'Are you sure you want to delete this material? This action cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.delete(`/courses/materials/${materialId}/`);
          toast.success('Material deleted');
          fetchMaterials(selectedCourse.id);
        } catch (error) {
          toast.error('Failed to delete material');
          throw error;
        }
      },
    });
  };

  const toggleMaterialVisibility = async (material) => {
    try {
      const { data } = await api.patch(`/courses/materials/${material.id}/`, {
        is_visible: !material.is_visible,
      });
      setMaterials((current) => current.map((item) => (
        item.id === material.id ? data : item
      )));
      toast.success(data.is_visible ? 'Material is visible to students.' : 'Material hidden from students.');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not change material visibility.');
    }
  };

  const toggleAssignmentVisibility = async (assignment) => {
    setTogglingAssignmentId(assignment.id);
    try {
      const { data } = await api.patch(`/courses/assignments/${assignment.id}/`, {
        is_visible: !assignment.is_visible,
      });
      setAssignments((current) => current.map((item) => (
        item.id === assignment.id ? data : item
      )));
      toast.success(data.is_visible ? 'Assignment is visible to students.' : 'Assignment hidden from students.');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Could not change assignment visibility.');
    } finally {
      setTogglingAssignmentId(null);
    }
  };

  // ============ ASSIGNMENT FUNCTIONS ============
  const handleCreateAssignment = async (e) => {
    e.preventDefault();
    if (!assignmentData.title) {
      toast.error('Assignment title is required');
      return;
    }
    if (!assignmentData.due_date) {
      toast.error('Due date is required');
      return;
    }
    
    setLoading(true);
    setUploadProgress(0);
    const formData = new FormData();
    formData.append('title', assignmentData.title);
    formData.append('description', assignmentData.description || '');
    formData.append('due_date', assignmentData.due_date);
    formData.append('total_marks', assignmentData.total_marks);
    
    if (assignmentData.attachment) {
      formData.append('attachment', assignmentData.attachment);
    }
    
    if (assignmentData.video_attachment) {
      formData.append('video_attachment', assignmentData.video_attachment);
    }
    
    if (assignmentData.link_url) {
      formData.append('link_url', assignmentData.link_url);
    }
    
    try {
      const response = await api.post(`/courses/${selectedCourse.id}/assignments/`, formData, {
        headers: { 
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${localStorage.getItem('accessToken')}`
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        },
      });
      
      console.log('✅ Assignment created:', response.data);
      toast.success('Assignment created successfully!');
      setShowAssignmentModal(false);
      fetchAssignments(selectedCourse.id);
      setAssignmentData({
        title: '',
        description: '',
        due_date: '',
        total_marks: 100,
        attachment: null,
        video_attachment: null,
        link_url: '',
      });
      setAssignmentFilePreview(null);
      setAssignmentVideoPreview(null);
      setUploadProgress(0);
    } catch (error) {
      console.error('❌ Failed to create assignment:', error);
      if (error.response?.status === 403) {
        toast.error('Permission denied. Please make sure you are the instructor of this course.');
      } else {
        toast.error(error.response?.data?.error || 'Failed to create assignment');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignments = async (courseId) => {
    setAssignmentsLoading(true);
    setAssignmentsError('');
    try {
      setAssignments(await getAllPages(`/courses/${courseId}/assignments/`));
    } catch (error) {
      console.error('Failed to fetch assignments:', error);
      setAssignments([]);
      setAssignmentsError(error.response?.data?.detail || 'Could not load this course’s assignments.');
    } finally {
      setAssignmentsLoading(false);
    }
  };

  const handleDeleteAssignment = (assignmentId) => {
    Modal.confirm({
      title: 'Delete assignment?',
      content: 'Are you sure you want to delete this assignment? This action cannot be undone.',
      okText: 'Delete',
      okButtonProps: { danger: true },
      cancelText: 'Cancel',
      onOk: async () => {
        try {
          await api.delete(`/courses/assignments/${assignmentId}/`);
          toast.success('Assignment deleted');
          fetchAssignments(selectedCourse.id);
        } catch (error) {
          toast.error('Failed to delete assignment');
          throw error;
        }
      },
    });
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      // Allow videos up to 500MB
      const maxSize = 500 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error('File size exceeds 500MB limit');
        return;
      }
      
      // Check if it's a video
      const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
      const isVideo = videoTypes.includes(file.type) || file.name.match(/\.(mp4|webm|mov|avi|mkv)$/i);
      
      setMaterialData({ 
        ...materialData, 
        file: file,
        material_type: isVideo ? 'VIDEO' : materialData.material_type 
      });
      setFilePreview(file.name);
    }
  };

  const handleAssignmentFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const maxSize = 50 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error('File size exceeds 50MB limit');
        return;
      }
      setAssignmentData({ ...assignmentData, attachment: file });
      setAssignmentFilePreview(file.name);
    }
  };

  const handleAssignmentVideoChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const maxSize = 500 * 1024 * 1024;
      if (file.size > maxSize) {
        toast.error('Video file size exceeds 500MB limit');
        return;
      }
      
      // Validate video type
      const videoTypes = ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
      if (!videoTypes.includes(file.type) && !file.name.match(/\.(mp4|webm|mov|avi|mkv)$/i)) {
        toast.error('Please select a valid video file (MP4, WebM, MOV, AVI, MKV)');
        return;
      }
      
      setAssignmentData({ ...assignmentData, video_attachment: file });
      setAssignmentVideoPreview(file.name);
    }
  };

  const openMaterialModal = (course, mode = 'add') => {
    setSelectedCourse(course);
    setMaterialModalMode(mode);
    if (mode === 'view') {
      void fetchMaterials(course.id);
    } else {
      setMaterialData({
        title: '',
        description: '',
        material_type: 'PDF',
        file: null,
      });
      setFilePreview(null);
      setUploadProgress(0);
    }
    setShowMaterialModal(true);
  };

  const openAssignmentModal = (course, mode = 'add') => {
    setSelectedCourse(course);
    setAssignmentModalMode(mode);
    if (mode === 'view') {
      setAssignments([]);
      setAssignmentsError('');
      void fetchAssignments(course.id);
    } else {
      setAssignmentData({
        title: '',
        description: '',
        due_date: '',
        total_marks: 100,
        attachment: null,
        video_attachment: null,
        link_url: '',
      });
      setAssignmentFilePreview(null);
      setAssignmentVideoPreview(null);
      setUploadProgress(0);
    }
    setShowAssignmentModal(true);
  };

  // NEW: Opens the View Course Modal
  const openViewModal = (course) => {
    setSelectedCourse(course);
    setShowViewModal(true);
  };

  const downloadFile = (file, filename) => {
    downloadCourseFile(file, filename).catch((error) => {
      console.error('Could not download course file:', error);
      toast.error(error.response?.data?.detail || 'Could not download this file.');
    });
  };

  const openFile = (file) => {
    if (!file) {
      toast.error('No file is available to open.');
      return;
    }
    if (isOfficeDocument(file)) {
      setPreviewFile({ file, title: getCourseFileName(file) });
      return;
    }
    if (!openCourseFile(file)) toast.error('No file is available to open.');
  };

  const getMaterialIcon = (type) => {
    switch(type?.toUpperCase()) {
      case 'PDF': return <FileText size={16} />;
      case 'VIDEO': return <Play size={16} />;
      case 'SLIDE': return <FileSpreadsheet size={16} />;
      case 'DOC': return <File size={16} />;
      case 'IMAGE': return <Image size={16} />;
      default: return <File size={16} />;
    }
  };

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '256px',
      }}>
        <div style={{
          animation: 'spin 1s linear infinite',
          borderRadius: '9999px',
          height: '48px',
          width: '48px',
          border: '4px solid #e5e7eb',
          borderTopColor: '#2563eb',
        }} />
        <style>{`
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '24px' }}>
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        @media (max-width: 768px) {
          .course-grid {
            grid-template-columns: 1fr !important;
          }
          .action-buttons {
            flex-wrap: wrap !important;
          }
        }
        .teacher-course-actions { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px !important; }
        .teacher-course-action { display: inline-flex; min-height: 46px; align-items: center; justify-content: center; gap: 7px; padding: 10px 12px; border: 1px solid transparent; border-radius: 12px; font-size: 13px; font-weight: 700; cursor: pointer; transition: transform 180ms ease, box-shadow 180ms ease, filter 180ms ease; }
        .teacher-course-action:hover { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(15, 23, 42, .12); filter: brightness(1.02); }
        .teacher-course-action:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
        .teacher-course-action-view { color: #334155; background: linear-gradient(135deg, #f8fafc, #e2e8f0); border-color: #e2e8f0; }
        .teacher-course-action-course-view { grid-column: 1 / -1; }
        .teacher-course-action-materials { color: white; background: linear-gradient(135deg, #2563eb, #4f46e5); box-shadow: 0 5px 14px rgba(37, 99, 235, .2); }
        .teacher-course-action-assignments { color: white; background: linear-gradient(135deg, #c2410c, #db2777); box-shadow: 0 5px 14px rgba(219, 39, 119, .16); }
        @media (max-width: 420px) {
          .teacher-course-actions { grid-template-columns: 1fr; }
          .teacher-course-action { min-height: 44px; }
        }
      `}</style>

      {/* Header - Create Course Button Removed */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div>
          <h1 style={{
            fontSize: '28px',
            fontWeight: 700,
            color: '#0f172a',
            margin: 0,
          }}>My Courses</h1>
          <p style={{
            color: '#64748b',
            margin: '4px 0 0 0',
          }}>
            {myCourses.length} course{myCourses.length !== 1 ? 's' : ''} assigned to you
          </p>
        </div>
      </div>

      {myCourses.length === 0 ? (
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '48px',
          textAlign: 'center',
          boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
        }}>
          <BookOpen size={64} style={{ margin: '0 auto 16px', color: '#9ca3af' }} />
          <h3 style={{
            fontSize: '18px',
            fontWeight: 500,
            color: '#111827',
            marginBottom: '8px',
          }}>No courses assigned yet</h3>
          <p style={{ color: '#6b7280' }}>The administration has not assigned any courses to you yet.</p>
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))',
          gap: '24px',
        }} className="course-grid">
          {myCourses.map((course) => (
            <div key={course.id} style={{
              background: 'white',
              borderRadius: '12px',
              boxShadow: '0 1px 3px 0 rgba(0,0,0,0.1)',
              overflow: 'hidden',
              transition: 'all 0.3s ease',
            }}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = '0 1px 3px 0 rgba(0,0,0,0.1)'}>
              <div style={{ padding: '20px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                }}>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    background: '#eff6ff',
                    color: '#2563eb',
                    padding: '4px 8px',
                    borderRadius: '4px',
                  }}>{course.course_code}</span>
                  <span style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    background: course.is_approved ? '#dcfce7' : '#fef3c7',
                    color: course.is_approved ? '#16a34a' : '#d97706',
                    padding: '4px 8px',
                    borderRadius: '4px',
                  }}>
                    {course.is_approved ? 'Approved' : 'Pending Approval'}
                  </span>
                </div>
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: 600,
                  color: '#111827',
                  marginTop: '8px',
                  marginBottom: '8px',
                }}>{course.title}</h3>
                <p style={{
                  fontSize: '14px',
                  color: '#6b7280',
                  marginBottom: '16px',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}>{course.description || 'No description provided'}</p>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  marginBottom: '16px',
                }}>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#6b7280',
                  }}>
                    <Users size={16} style={{ marginRight: '8px' }} />
                    {course.enrolled_count || 0} / {course.capacity} students
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#6b7280',
                  }}>
                    <Clock size={16} style={{ marginRight: '8px' }} />
                    Semester {course.semester}
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    fontSize: '14px',
                    color: '#6b7280',
                  }}>
                    <BookOpen size={16} style={{ marginRight: '8px' }} />
                    {course.credit_hours} Credit Hours
                  </div>
                </div>
                
                {/* Action Buttons - Live Button Removed, View Button Functional */}
                <div style={{
                  paddingTop: '16px',
                  borderTop: '1px solid #e5e7eb',
                }} className="action-buttons teacher-course-actions">
                  <button
                    onClick={() => openViewModal(course)}
                    className="teacher-course-action teacher-course-action-view teacher-course-action-course-view"
                  >
                    <Eye size={16} />
                    View
                  </button>
                  
                  <button
                    onClick={() => openMaterialModal(course, 'view')}
                    className="teacher-course-action teacher-course-action-materials"
                  >
                    <Eye size={16} />
                    View materials
                  </button>
                  <button
                    onClick={() => openMaterialModal(course, 'add')}
                    className="teacher-course-action teacher-course-action-view"
                  >
                    <Upload size={16} />
                    Add material
                  </button>
                  
                  <button
                    onClick={() => openAssignmentModal(course, 'view')}
                    className="teacher-course-action teacher-course-action-assignments"
                  >
                    <Eye size={16} />
                    View assignments
                  </button>
                  <button
                    onClick={() => openAssignmentModal(course, 'add')}
                    className="teacher-course-action teacher-course-action-view"
                  >
                    <Plus size={16} />
                    Add assignment
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ============ VIEW COURSE DETAILS MODAL ============ */}
      {showViewModal && selectedCourse && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowViewModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}>
              <h2 style={{
                fontSize: '22px',
                fontWeight: 'bold',
                margin: 0,
                color: '#1e293b'
              }}>
                {selectedCourse.course_code} - {selectedCourse.title}
              </h2>
              <button
                onClick={() => setShowViewModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                <X size={24} />
              </button>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#374151', marginBottom: '8px' }}>Description</h3>
              <p style={{ color: '#4b5563', fontSize: '15px', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                {selectedCourse.description || 'No description provided for this course.'}
              </p>
            </div>

            <div style={{ 
              display: 'grid', 
              gridTemplateColumns: '1fr 1fr', 
              gap: '16px',
              background: '#f8fafc',
              padding: '16px',
              borderRadius: '8px',
              marginBottom: '20px'
            }}>
              <div>
                <span style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Credit Hours</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{selectedCourse.credit_hours} Hours</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Semester</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>Semester {selectedCourse.semester}</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Capacity</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{selectedCourse.capacity} Students</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Enrolled</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{selectedCourse.enrolled_count || 0} Students</span>
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '13px', color: '#64748b', marginBottom: '4px' }}>Status</span>
                <span style={{ 
                  fontWeight: 600, 
                  color: selectedCourse.is_approved ? '#16a34a' : '#d97706' 
                }}>
                  {selectedCourse.is_approved ? 'Approved' : 'Pending Approval'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowViewModal(false)}
              style={{
                width: '100%',
                padding: '10px',
                border: 'none',
                borderRadius: '6px',
                background: '#2563eb',
                color: 'white',
                cursor: 'pointer',
                fontWeight: 500,
                transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => e.currentTarget.style.background = '#1d4ed8'}
              onMouseLeave={(e) => e.currentTarget.style.background = '#2563eb'}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* ============ MATERIAL UPLOAD MODAL ============ */}
      {showMaterialModal && selectedCourse && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowMaterialModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}>
              <h2 style={{
                fontSize: '20px',
                fontWeight: 'bold',
                margin: 0,
              }}>
                <Upload size={20} style={{ display: 'inline', marginRight: '8px', color: '#2563eb' }} />
                {materialModalMode === 'view' ? 'Course Materials' : 'Add Course Material'} - {selectedCourse.title}
              </h2>
              <button
                onClick={() => setShowMaterialModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                <X size={24} />
              </button>
            </div>

            {materialModalMode === 'view' && materialsLoading && (
              <p role="status" style={{ color: '#64748b', padding: '12px 0' }}>Loading course materials…</p>
            )}
            {materialModalMode === 'view' && !materialsLoading && materials.length === 0 && (
              <p style={{ color: '#64748b', padding: '12px 0' }}>No materials have been added to this course yet.</p>
            )}

            {/* List existing materials */}
            {materialModalMode === 'view' && !materialsLoading && materials.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <h3 style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '8px',
                }}>Uploaded Materials ({materials.length})</h3>
                <div style={{
                  maxHeight: '150px',
                  overflowY: 'auto',
                }}>
                  {materials.map((material) => (
                    <div key={material.id} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                      flexWrap: 'wrap',
                      padding: '8px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      marginBottom: '6px',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                        {getMaterialIcon(material.material_type)}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '14px', color: '#0f172a' }}>{material.title}</div>
                          <div style={{ fontSize: '12px', color: '#6b7280' }}>{material.material_type}{material.file_extension ? ` · ${material.file_extension.toUpperCase()}` : ''}</div>
                          {material.description && <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>{material.description}</div>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => toggleMaterialVisibility(material)}
                          title={material.is_visible ? 'Hide from students' : 'Show to students'}
                          aria-label={`${material.is_visible ? 'Hide' : 'Unhide'} ${material.title} for students`}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: material.is_visible ? '#fff7ed' : '#ecfdf5', color: material.is_visible ? '#c2410c' : '#047857', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                        >
                          {material.is_visible ? <EyeOff size={14} /> : <Eye size={14} />}
                          {material.is_visible ? 'Hide' : 'Unhide'}
                        </button>
                        {(material.file_url || material.file) && (
                          <>
                            <button
                              type="button"
                              onClick={() => openFile(material.file_url || material.file)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#eff6ff', color: '#1d4ed8', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Eye size={14} /> Open
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFile(material.file_url || material.file, material.title)}
                              title="Download material"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#f1f5f9', color: '#334155', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Download size={14} /> Download
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDeleteMaterial(material.id)}
                          style={{
                            padding: '4px 8px',
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Upload form */}
            {materialModalMode === 'add' && (
            <form onSubmit={handleUploadMaterial}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>Title *</label>
                <input
                  type="text"
                  required
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                  }}
                  value={materialData.title}
                  onChange={(e) => setMaterialData({ ...materialData, title: e.target.value })}
                  placeholder="Enter material title"
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>Description</label>
                <textarea
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                    minHeight: '60px',
                    resize: 'vertical',
                  }}
                  value={materialData.description}
                  onChange={(e) => setMaterialData({ ...materialData, description: e.target.value })}
                  placeholder="Brief description of the material..."
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>Material Type</label>
                <select
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                    background: 'white',
                  }}
                  value={materialData.material_type}
                  onChange={(e) => setMaterialData({ ...materialData, material_type: e.target.value })}
                >
                  <option value="PDF">PDF Document</option>
                  <option value="VIDEO">Video (MP4, WebM, etc.)</option>
                  <option value="SLIDE">Presentation</option>
                  <option value="DOC">Document</option>
                  <option value="IMAGE">Image</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>File * (Max 500MB for videos)</label>
                <div style={{
                  border: '2px dashed #d1d5db',
                  borderRadius: '6px',
                  padding: '16px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563eb'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
                onClick={() => document.getElementById('fileInput').click()}
                >
                  <input
                    id="fileInput"
                    type="file"
                    required
                    style={{ display: 'none' }}
                    onChange={handleFileChange}
                  />
                  <Upload size={24} style={{ color: '#9ca3af', marginBottom: '8px' }} />
                  <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
                    {filePreview ? `Selected: ${filePreview}` : 'Click to browse or drag and drop'}
                  </p>
                  <p style={{ color: '#9ca3af', fontSize: '12px', margin: '4px 0 0 0' }}>
                    Supported: PDF, DOC, DOCX, PPT, PPTX, MP4, WebM, MOV, AVI, MKV, JPG, PNG (Max 500MB)
                  </p>
                </div>
              </div>
              {uploadProgress > 0 && uploadProgress < 100 && (
                <div style={{ marginBottom: '12px' }}>
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: '#e5e7eb',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${uploadProgress}%`,
                      height: '100%',
                      background: '#2563eb',
                      transition: 'width 0.3s ease',
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                    Uploading: {uploadProgress}%
                  </p>
                </div>
              )}
              <div style={{
                display: 'flex',
                gap: '12px',
                paddingTop: '16px',
              }}>
                <button
                  type="button"
                  onClick={() => setShowMaterialModal(false)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    background: 'none',
                    color: '#374151',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={loading || !materialData.file}
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: 'none',
                    borderRadius: '6px',
                    background: loading || !materialData.file ? '#94a3b8' : '#2563eb',
                    color: 'white',
                    cursor: loading || !materialData.file ? 'not-allowed' : 'pointer',
                    opacity: loading || !materialData.file ? 0.6 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  {loading ? 'Uploading...' : 'Upload Material'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}

      {/* ============ ASSIGNMENT MODAL ============ */}
      {showAssignmentModal && selectedCourse && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }} onClick={() => setShowAssignmentModal(false)}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '24px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '16px',
            }}>
              <h2 style={{
                fontSize: '20px',
                fontWeight: 'bold',
                margin: 0,
              }}>
                <Paperclip size={20} style={{ display: 'inline', marginRight: '8px', color: '#d97706' }} />
                {assignmentModalMode === 'view' ? 'Course Assignments' : 'Add Course Assignment'} - {selectedCourse.title}
              </h2>
              <button
                onClick={() => setShowAssignmentModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#94a3b8',
                }}
              >
                <X size={24} />
              </button>
            </div>

            {/* List existing assignments */}
            {assignmentModalMode === 'view' && (assignmentsLoading ? (
              <p role="status" style={{ color: '#64748b', padding: '12px 0' }}>Loading posted assignments…</p>
            ) : assignmentsError ? (
              <p role="alert" style={{ color: '#b91c1c', padding: '12px 0' }}>{assignmentsError}</p>
            ) : assignments.length > 0 ? (
              <div style={{ marginBottom: '16px' }}>
                <h3 style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: '#374151',
                  marginBottom: '8px',
                }}>Posted Assignments ({assignments.length})</h3>
                <div style={{
                  maxHeight: '200px',
                  overflowY: 'auto',
                }}>
                  {assignments.map((assignment) => (
                    <div key={assignment.id} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 8,
                      flexWrap: 'wrap',
                      padding: '8px 12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      marginBottom: '6px',
                      background: new Date(assignment.due_date) < new Date() ? '#fef2f2' : 'white',
                    }}>
                      <div style={{ flex: '1 1 190px', minWidth: 0 }}>
                        <div style={{ fontWeight: 500, fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {assignment.title}
                          {new Date(assignment.due_date) < new Date() && (
                            <span style={{ fontSize: '10px', color: '#dc2626', background: '#fee2e2', padding: '2px 6px', borderRadius: '4px' }}>
                              Overdue
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '12px', color: '#6b7280' }}>
                          Due: {new Date(assignment.due_date).toLocaleString()} • {assignment.total_marks} marks
                        </div>
                        {assignment.link_url && (
                          <div style={{ fontSize: '12px', color: '#2563eb' }}>
                            <LinkIcon size={12} style={{ display: 'inline' }} /> {assignment.link_url}
                          </div>
                        )}
                        {assignment.video_attachment && (
                          <div style={{ fontSize: '12px', color: '#dc2626' }}>
                            <Video size={12} style={{ display: 'inline' }} /> Video attached
                          </div>
                        )}
                        {!assignment.is_visible && (
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 4, color: '#b45309', fontSize: 11, fontWeight: 700 }}>
                            <EyeOff size={12} /> Hidden from students
                          </div>
                        )}
                        {previewFile && (
                          <CourseFilePreview
                            file={previewFile.file}
                            title={previewFile.title}
                            onClose={() => setPreviewFile(null)}
                          />
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => toggleAssignmentVisibility(assignment)}
                          disabled={togglingAssignmentId === assignment.id}
                          title={assignment.is_visible ? 'Hide from students' : 'Show to students'}
                          aria-label={`${assignment.is_visible ? 'Hide' : 'Show'} ${assignment.title} for students`}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '6px 9px',
                            background: assignment.is_visible ? '#fff7ed' : '#ecfdf5',
                            color: assignment.is_visible ? '#c2410c' : '#047857',
                            border: 0,
                            borderRadius: 5,
                            cursor: togglingAssignmentId === assignment.id ? 'wait' : 'pointer',
                            fontSize: 12,
                            fontWeight: 600,
                          }}
                        >
                          {assignment.is_visible ? <EyeOff size={14} /> : <Eye size={14} />}
                          {assignment.is_visible ? 'Hide' : 'Show'}
                        </button>
                        {assignment.attachment && (
                          <>
                            <button
                              type="button"
                              onClick={() => openFile(assignment.attachment)}
                              title="Open assignment attachment in a new tab"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#eff6ff', color: '#1d4ed8', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Eye size={14} /> Open
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFile(assignment.attachment, `${assignment.title}-attachment`)}
                              title="Download assignment attachment"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#f1f5f9', color: '#334155', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Download size={14} /> Download
                            </button>
                          </>
                        )}
                        {assignment.video_attachment && (
                          <>
                            <button
                              type="button"
                              onClick={() => openFile(assignment.video_url || assignment.video_attachment)}
                              title="Open assignment video in a new tab"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#fef3c7', color: '#b45309', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Video size={14} /> Open
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadFile(assignment.video_url || assignment.video_attachment, `${assignment.title}-video`)}
                              title="Download assignment video"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 9px', background: '#f1f5f9', color: '#334155', border: 0, borderRadius: 5, cursor: 'pointer', fontSize: 12, fontWeight: 600 }}
                            >
                              <Download size={14} /> Download
                            </button>
                          </>
                        )}
                        <button
                          onClick={() => handleDeleteAssignment(assignment.id)}
                          style={{
                            padding: '4px 8px',
                            background: '#fee2e2',
                            color: '#dc2626',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p style={{ color: '#64748b', padding: '12px 0' }}>No assignments have been posted for this course yet.</p>
            ))}

            {/* Create Assignment Form */}
            {assignmentModalMode === 'add' && (
            <form onSubmit={handleCreateAssignment}>
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>Assignment Title *</label>
                <input
                  type="text"
                  required
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                  }}
                  value={assignmentData.title}
                  onChange={(e) => setAssignmentData({ ...assignmentData, title: e.target.value })}
                  placeholder="e.g., Midterm Assignment"
                />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>Description</label>
                <textarea
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                    minHeight: '60px',
                    resize: 'vertical',
                  }}
                  value={assignmentData.description}
                  onChange={(e) => setAssignmentData({ ...assignmentData, description: e.target.value })}
                  placeholder="Describe the assignment requirements..."
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#374151',
                    marginBottom: '4px',
                  }}>Due Date *</label>
                  <input
                    type="datetime-local"
                    required
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                    value={assignmentData.due_date}
                    onChange={(e) => setAssignmentData({ ...assignmentData, due_date: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{
                    display: 'block',
                    fontSize: '14px',
                    fontWeight: 500,
                    color: '#374151',
                    marginBottom: '4px',
                  }}>Total Marks</label>
                  <input
                    type="number"
                    min="1"
                    max="1000"
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      fontSize: '14px',
                    }}
                    value={assignmentData.total_marks}
                    onChange={(e) => setAssignmentData({ ...assignmentData, total_marks: parseInt(e.target.value) || 100 })}
                  />
                </div>
              </div>

              {/* Attachment Section */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>
                  Attachment (Optional)
                </label>
                <div style={{
                  border: '2px dashed #d1d5db',
                  borderRadius: '6px',
                  padding: '12px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#d97706'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
                onClick={() => document.getElementById('assignmentFileInput').click()}
                >
                  <input
                    id="assignmentFileInput"
                    type="file"
                    style={{ display: 'none' }}
                    onChange={handleAssignmentFileChange}
                  />
                  <Paperclip size={20} style={{ color: '#9ca3af', marginBottom: '4px' }} />
                  <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
                    {assignmentFilePreview ? `Selected: ${assignmentFilePreview}` : 'Click to attach a file (Optional)'}
                  </p>
                  <p style={{ color: '#9ca3af', fontSize: '11px', margin: '4px 0 0 0' }}>
                    PDF, DOC, DOCX, PPT, PPTX, JPG, PNG (Max 50MB)
                  </p>
                </div>
              </div>

              {/* Video Attachment Section */}
              <div style={{ marginBottom: '12px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>
                  Video Attachment (Optional - Max 500MB)
                </label>
                <div style={{
                  border: '2px dashed #d1d5db',
                  borderRadius: '6px',
                  padding: '12px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                }}
                onMouseEnter={(e) => e.currentTarget.style.borderColor = '#d97706'}
                onMouseLeave={(e) => e.currentTarget.style.borderColor = '#d1d5db'}
                onClick={() => document.getElementById('videoInput').click()}
                >
                  <input
                    id="videoInput"
                    type="file"
                    accept="video/*"
                    style={{ display: 'none' }}
                    onChange={handleAssignmentVideoChange}
                  />
                  <Video size={20} style={{ color: '#9ca3af', marginBottom: '4px' }} />
                  <p style={{ color: '#6b7280', fontSize: '14px', margin: 0 }}>
                    {assignmentVideoPreview ? `Selected: ${assignmentVideoPreview}` : 'Click to attach a video (Optional)'}
                  </p>
                  <p style={{ color: '#9ca3af', fontSize: '11px', margin: '4px 0 0 0' }}>
                    MP4, WebM, MOV, AVI, MKV (Max 500MB)
                  </p>
                </div>
              </div>

              {/* Link URL Section */}
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  fontSize: '14px',
                  fontWeight: 500,
                  color: '#374151',
                  marginBottom: '4px',
                }}>
                  Link URL (Optional)
                </label>
                <input
                  type="url"
                  value={assignmentData.link_url || ''}
                  onChange={(e) => setAssignmentData({ ...assignmentData, link_url: e.target.value })}
                  placeholder="https://example.com/resource"
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '14px',
                  }}
                />
              </div>

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div style={{ marginBottom: '12px' }}>
                  <div style={{
                    width: '100%',
                    height: '8px',
                    background: '#e5e7eb',
                    borderRadius: '4px',
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${uploadProgress}%`,
                      height: '100%',
                      background: '#d97706',
                      transition: 'width 0.3s ease',
                    }} />
                  </div>
                  <p style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>
                    Uploading: {uploadProgress}%
                  </p>
                </div>
              )}

              <div style={{
                display: 'flex',
                gap: '12px',
                paddingTop: '16px',
              }}>
                <button
                  type="button"
                  onClick={() => setShowAssignmentModal(false)}
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    background: 'none',
                    color: '#374151',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'none'}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || !assignmentData.title || !assignmentData.due_date}
                  style={{
                    flex: 1,
                    padding: '10px',
                    border: 'none',
                    borderRadius: '6px',
                    background: loading || !assignmentData.title || !assignmentData.due_date ? '#94a3b8' : '#d97706',
                    color: 'white',
                    cursor: loading || !assignmentData.title || !assignmentData.due_date ? 'not-allowed' : 'pointer',
                    opacity: loading || !assignmentData.title || !assignmentData.due_date ? 0.6 : 1,
                    transition: 'all 0.2s',
                  }}
                >
                  {loading ? 'Creating...' : 'Create Assignment'}
                </button>
              </div>
            </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherCourses;