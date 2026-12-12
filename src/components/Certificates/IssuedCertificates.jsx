
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  ArrowLeft,
  RefreshCw,
  Printer,
  GraduationCap,
  BookOpen,
  User,
  Building2,
  Calendar,
  ShieldCheck,
  ChevronDown,
  Download,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/api';
import toast from 'react-hot-toast';

const IssuedCertificates = () => {
  const navigate = useNavigate();

  const [certificates, setCertificates] = useState([]);
  const [transcripts, setTranscripts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCertificateId, setSelectedCertificateId] = useState(null);
  const [archiveOpen, setArchiveOpen] = useState(false);

  // ============================================================
  // FETCH CERTIFICATES
  // ============================================================

  const fetchCertificates = useCallback(async () => {
    try {
      setLoading(true);

      const { data } = await api.get('/certificates/');

      const certificateList = Array.isArray(data) ? data : [];
      setCertificates(certificateList);
      const transcriptResponse = await api.get('/certificates/transcripts/');
      setTranscripts(Array.isArray(transcriptResponse.data) ? transcriptResponse.data : []);
      setSelectedCertificateId((current) => (
        certificateList.some((certificate) => certificate.id === current)
          ? current
          : certificateList[0]?.id || null
      ));
    } catch (error) {
      console.error('Failed to load certificates:', error);

      toast.error(
        error.response?.data?.error ||
        'Failed to load certificate.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  // ============================================================
  // STUDENT INFORMATION
  // ============================================================

  const student = certificates.find(
    (certificate) => certificate.id === selectedCertificateId,
  ) || certificates[0] || {};

  const studentName =
    student.student_name ||
    student.student?.full_name ||
    student.student?.name ||
    'Student Name';

  const studentId =
    student.student_id ||
    student.student?.student_id ||
    student.student?.username ||
    'Not available';

  const department =
    student.department ||
    student.student?.department ||
    'Not available';

  const academicYear =
    student.year ||
    student.academic_year ||
    student.year_of_study ||
    student.student?.year ||
    'Not available';

  const semester =
    student.semester ||
    student.semester_name ||
    student.academic_semester ||
    student.student?.semester ||
    'Not available';

  // ============================================================
  // COURSE INFORMATION
  // The backend provides every enrolled course and withholds unpublished results.
  // ============================================================

  const courses = useMemo(() => {
    const records = student.courses || [];
    return records.map((course) => ({
      id: course.course_id,
      courseId: course.course_code || course.course_id || 'N/A',
      courseName: course.course_name || 'Course Name',
      year: course.year || 'N/A',
      semester: course.semester || 'N/A',
      score: course.score === null || course.score === undefined
        ? null
        : Number(course.score),
      scorePossible: course.score_possible === null || course.score_possible === undefined
        ? null
        : Number(course.score_possible),
      grade: course.grade || 'Not issued',
      gpa: course.gpa === null || course.gpa === undefined
        ? null
        : Number(course.gpa),
    }));
  }, [student]);

  const semesterGpa = student.gpa;
  const cumulativeGpa = student.cgpa;

  // ============================================================
  // CERTIFICATE ISSUE DATE
  // ============================================================

  const issueDate = student.issued_at
    ? new Date(student.issued_at).toLocaleDateString()
    : new Date().toLocaleDateString();

  // ============================================================
  // PRINT CERTIFICATE / SAVE AS PDF
  // ============================================================

  const handlePrint = () => {
    if (certificates.length === 0) {
      toast.error('No certificate is available to print.');
      return;
    }

    window.print();
  };

  const downloadCertificatePdf = async (certificate) => {
    try {
      const { data } = await api.get(
        `/certificates/${certificate.certification_id}/download/`,
        { responseType: 'blob' },
      );
      const contentType = data.type || '';
      if (!contentType.includes('pdf') || data.size === 0) {
        const errorText = await data.text();
        let errorMessage = 'The server did not return a valid PDF.';
        try {
          const errorData = JSON.parse(errorText);
          errorMessage = errorData.error || errorData.detail || errorMessage;
        } catch {
          if (errorText) errorMessage = errorText;
        }
        throw new Error(errorMessage);
      }

      const url = window.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `certificate_${certificate.course_code || certificate.certification_id}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      let message = error.response?.data?.error || error.message;
      const responseData = error.response?.data;
      if (responseData && typeof responseData.text === 'function') {
        const errorText = await responseData.text();
        try {
          const errorData = JSON.parse(errorText);
          message = errorData.error || errorData.detail || message;
        } catch {
          if (errorText) message = errorText;
        }
      }
      toast.error(message || 'Could not download this certificate.');
    }
  };

  const downloadTranscriptPdf = async (transcript) => {
    try {
      const { data } = await api.get(
        `/certificates/transcripts/${transcript.id}/download/`,
        { responseType: 'blob' },
      );
      if (!data.type?.includes('pdf') || data.size === 0) {
        throw new Error('The server did not return a valid transcript PDF.');
      }
      const url = window.URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = `transcript_${transcript.student_id || transcript.transcript_id}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error.response?.data?.error || error.message || 'Could not download transcript.');
    }
  };

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (loading) {
    return (
      <div className="certificate-loading">
        <RefreshCw
          size={32}
          className="certificate-loading-icon"
        />

        <p>Loading your certificate...</p>

        <style>{`
          .certificate-loading {
            min-height: 70vh;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: #64748b;
            gap: 15px;
          }

          .certificate-loading-icon {
            animation: certificateSpin 1s linear infinite;
          }

          @keyframes certificateSpin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // ============================================================
  // NO CERTIFICATE
  // ============================================================

  if (certificates.length === 0 && transcripts.length === 0) {
    return (
      <main className="certificate-empty">
        <Award size={55} color="#94a3b8" />

        <h2>Certificate Not Available</h2>

        <p>
          Your certificate will appear here when it is available.
        </p>

        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="empty-back-button"
        >
          <ArrowLeft size={15} />
          Back to Dashboard
        </button>

        <style>{`
          .certificate-empty {
            max-width: 800px;
            margin: 60px auto;
            padding: 25px;
            text-align: center;
            color: #64748b;
          }

          .certificate-empty h2 {
            color: #0f172a;
          }

          .empty-back-button {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            padding: 11px 20px;
            border: 0;
            border-radius: 8px;
            background: #102a43;
            color: #fff;
            cursor: pointer;
          }
        `}</style>
      </main>
    );
  }

  if (certificates.length === 0) {
    return (
      <main className="certificate-page" style={{ maxWidth: 1000, margin: '0 auto', padding: 24 }}>
        <button type="button" onClick={() => navigate('/dashboard')} className="toolbar-button back-button">
          <ArrowLeft size={17} /> Dashboard
        </button>
        <h1 style={{ color: '#102a43' }}>Academic Documents</h1>
        {transcripts.map((transcript) => (
          <article key={transcript.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: 18, marginBottom: 12, border: '1px solid #e2e8f0', borderRadius: 12, background: '#fff' }}>
            <div>
              <strong>Official consolidated transcript</strong>
              <div style={{ color: '#64748b', fontSize: 13 }}>
                {transcript.transcript_id} · Issued {new Date(transcript.issued_at).toLocaleDateString()}
              </div>
            </div>
            <button type="button" onClick={() => downloadTranscriptPdf(transcript)} className="toolbar-button">
              <Download size={16} /> Download PDF
            </button>
          </article>
        ))}
      </main>
    );
  }

  // ============================================================
  // MAIN CERTIFICATE PAGE
  // ============================================================

  return (
    <main className="certificate-page">

      {/* PAGE ACTIONS */}

      <div className="certificate-toolbar">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="toolbar-button back-button"
        >
          <ArrowLeft size={17} />
          Dashboard
        </button>

        <div className="toolbar-right">
          <button
            type="button"
            onClick={fetchCertificates}
            className="toolbar-button refresh-button"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="toolbar-button print-button"
          >
            <Printer size={17} />
            Print / Download PDF
          </button>
        </div>
      </div>

      <section className={`certificate-archive ${archiveOpen ? 'certificate-archive-open' : ''}`} aria-label="Certificate archive">
        <button
          type="button"
          className="certificate-archive-toggle"
          onClick={() => setArchiveOpen((open) => !open)}
          aria-expanded={archiveOpen}
          aria-controls="certificate-archive-list"
        >
          <span className="certificate-archive-icon"><Award size={21} /></span>
          <span className="certificate-archive-heading">
            <strong>Certificate archive</strong>
            <span>{certificates.length} certificate{certificates.length === 1 ? '' : 's'} issued to you</span>
          </span>
          <span className="certificate-archive-toggle-label">{archiveOpen ? 'Hide archive' : 'View archive'}</span>
          <ChevronDown size={19} className="certificate-archive-chevron" />
        </button>
        {archiveOpen && (
          <div className="certificate-archive-list" id="certificate-archive-list">
            {certificates.map((certificate) => {
              const selected = certificate.id === student.id;
              return (
                <article key={certificate.id} className={`certificate-archive-card ${selected ? 'certificate-archive-card-selected' : ''}`}>
                  <button
                    type="button"
                    className="certificate-archive-select"
                    onClick={() => setSelectedCertificateId(certificate.id)}
                    aria-current={selected ? 'true' : undefined}
                  >
                    <span className="certificate-archive-card-meta">
                      {certificate.academic_year || 'Academic year'} · Year {certificate.year} · Semester {certificate.semester}
                    </span>
                    <span className="certificate-archive-card-date">
                      Issued {certificate.issued_at ? new Date(certificate.issued_at).toLocaleDateString() : 'Date unavailable'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadCertificatePdf(certificate)}
                    className="certificate-download-button"
                    aria-label={`Download certificate for ${certificate.course_title || certificate.course_code || 'course'}`}
                  >
                    <Download size={16} />
                    <span>Download PDF</span>
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {transcripts.length > 0 && (
        <section style={{ marginBottom: 20, padding: 18, border: '1px solid #dbeafe', borderRadius: 14, background: '#eff6ff' }}>
          <h2 style={{ margin: '0 0 10px', color: '#102a43', fontSize: 18 }}>Consolidated Transcripts</h2>
          {transcripts.map((transcript) => (
            <div key={transcript.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, padding: '10px 0', borderTop: '1px solid #dbeafe' }}>
              <div>
                <strong>{transcript.transcript_id}</strong>
                <div style={{ color: '#64748b', fontSize: 13 }}>
                  Issued {new Date(transcript.issued_at).toLocaleDateString()}
                </div>
              </div>
              <button type="button" onClick={() => downloadTranscriptPdf(transcript)} className="toolbar-button">
                <Download size={16} /> Download Transcript
              </button>
            </div>
          ))}
        </section>
      )}

      {/* SELECTED SEMESTER CERTIFICATE */}

      <article className="official-certificate">
        <div className="certificate-inner-border">

          {/* UNIVERSITY HEADER */}

          <header className="certificate-header">
            <img
              src="/Mekdela_Amba_University_logo.jpg"
              alt="Mekdela Amba University"
              className="university-logo"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />

            <h1 className="university-name">
              MEKDELA AMBA UNIVERSITY
            </h1>

            <p className="university-subtitle">
              DISTANCE EDUCATION MANAGEMENT SYSTEM
            </p>

            <div className="header-divider">
              <span />
              <Award size={19} />
              <span />
            </div>

            <h2 className="certificate-title">
              CERTIFICATE OF COMPLETION
            </h2>

            <p className="certificate-description">
              ACADEMIC ACHIEVEMENT CERTIFICATE
            </p>
          </header>

          {/* PRESENTATION TEXT */}

          <section className="certificate-presentation">
            <p className="presented-text">
              This certificate is proudly presented to
            </p>

            <h2 className="student-name">
              {studentName}
            </h2>

            <div className="student-name-line" />

            <p className="completion-text">
              In recognition of the successful completion of the
              following academic courses at Mekdela Amba University.
            </p>
          </section>

          {/* STUDENT DETAILS */}

          <section className="student-details">
            <div className="detail-item">
              <User size={16} />

              <div>
                <span className="detail-label">STUDENT ID</span>
                <strong>{studentId}</strong>
              </div>
            </div>

            <div className="detail-item">
              <Building2 size={16} />

              <div>
                <span className="detail-label">DEPARTMENT</span>
                <strong>{department}</strong>
              </div>
            </div>

            <div className="detail-item">
              <GraduationCap size={16} />

              <div>
                <span className="detail-label">ACADEMIC YEAR</span>
                <strong>
                  {String(academicYear).toLowerCase().includes('year')
                    ? academicYear
                    : `Year ${academicYear}`}
                </strong>
              </div>
            </div>

            <div className="detail-item">
              <Calendar size={16} />

              <div>
                <span className="detail-label">SEMESTER</span>
                <strong>{semester}</strong>
              </div>
            </div>
          </section>

          {/* COURSE RESULTS TABLE */}

          <section className="certificate-courses">
            <div className="courses-heading">
              <BookOpen size={17} />
              <h3>ACADEMIC COURSE RESULTS</h3>
            </div>

            <table className="certificate-table">
              <thead>
                <tr>
                  <th className="course-id-column">COURSE ID</th>
                  <th className="course-name-column">COURSE NAME</th>
                  <th className="score-column">SCORE</th>
                  <th className="grade-column">GRADE</th>
                  <th className="gpa-column">GPA</th>
                </tr>
              </thead>

              <tbody>
                {courses.map((course, index) => (
                  <tr key={course.id ?? index}>
                    <td className="course-id-column">
                      {course.courseId}
                    </td>

                    <td className="course-name-column">
                      {course.courseName}
                    </td>

                    <td className="score-column">
                      {course.score === null
                        ? 'Not issued'
                        : course.scorePossible === null
                          ? course.score.toFixed(2)
                          : `${course.score.toFixed(2)} `}
                    </td>

                    <td className="grade-column">
                      <span className="course-grade">
                        {course.grade}
                      </span>
                    </td>

                    <td className="gpa-column">
                      {course.gpa === null ? '—' : course.gpa.toFixed(2)}
                    </td>
                  </tr>
                ))}

              </tbody>
            </table>
          </section>

          {/* CALCULATED ACADEMIC SUMMARY */}

          <section className="certificate-summary">
            <div className="summary-item">
              <span>SEMESTER GPA</span>
              <strong>{semesterGpa === null || semesterGpa === undefined ? 'N/A' : Number(semesterGpa).toFixed(2)}</strong>
            </div>

            <div className="summary-item">
              <span>CUMULATIVE GPA (CGPA)</span>
              <strong>{cumulativeGpa === null || cumulativeGpa === undefined ? 'N/A' : Number(cumulativeGpa).toFixed(2)}</strong>
            </div>
          </section>

          {/* CERTIFICATE FOOTER */}

          <footer className="certificate-footer">
            <div className="footer-signature">
              <div className="signature-line" />
              <p>Registrar Office</p>
              <span>MEKDELA AMBA UNIVERSITY</span>
            </div>

            <div className="certificate-seal">
              <ShieldCheck size={32} />
              <span>OFFICIAL</span>
              <small>ACADEMIC RECORD</small>
            </div>

            <div className="footer-date">
              <div className="signature-line" />
              <p>{issueDate}</p>
              <span>DATE OF ISSUE</span>
            </div>
          </footer>

          <div className="certificate-bottom-text">
            MEKDELA AMBA UNIVERSITY · DISTANCE EDUCATION
          </div>

        </div>
      </article>

      {/* ALL CERTIFICATE STYLES */}

      <style>{`
        * {
          box-sizing: border-box;
        }

        .certificate-page {
          width: 100%;
          max-width: 1250px;
          margin: 0 auto;
          padding: 25px;
          background: #f1f5f9;
          min-height: 100vh;
        }

        .certificate-toolbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 22px;
        }

        .toolbar-right {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
        }

        .toolbar-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 16px;
          border-radius: 9px;
          border: 1px solid #e2e8f0;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all .2s ease;
        }

        .back-button {
          background: #ffffff;
          color: #334155;
        }

        .refresh-button {
          background: #ffffff;
          color: #1d4ed8;
        }

        .print-button {
          background: #102a43;
          color: #ffffff;
          border-color: #102a43;
        }

        .toolbar-button:hover {
          transform: translateY(-1px);
          opacity: .9;
        }

        .certificate-archive {
          max-width: 1100px;
          margin: 0 auto 22px;
          overflow: hidden;
          border: 1px solid #dce5f1;
          border-radius: 17px;
          background: #ffffff;
          box-shadow: 0 8px 24px rgba(15, 23, 42, .06);
        }

        .certificate-archive-toggle {
          display: flex;
          width: 100%;
          align-items: center;
          gap: 13px;
          padding: 17px 20px;
          border: 0;
          color: #172554;
          background: linear-gradient(110deg, #fff, #f8fbff);
          text-align: left;
          cursor: pointer;
        }

        .certificate-archive-toggle:hover {
          background: #f5f8ff;
        }

        .certificate-archive-icon {
          display: grid;
          width: 43px;
          height: 43px;
          flex-shrink: 0;
          place-items: center;
          border-radius: 13px;
          color: #1d4ed8;
          background: #eaf1ff;
        }

        .certificate-archive-heading {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          gap: 4px;
        }

        .certificate-archive-heading strong {
          font-size: 15px;
          font-weight: 750;
        }

        .certificate-archive-heading > span {
          color: #64748b;
          font-size: 12px;
        }

        .certificate-archive-toggle-label {
          color: #2563eb;
          font-size: 12px;
          font-weight: 700;
        }

        .certificate-archive-chevron {
          flex-shrink: 0;
          color: #64748b;
          transition: transform .2s ease;
        }

        .certificate-archive-open .certificate-archive-chevron {
          transform: rotate(180deg);
        }

        .certificate-archive-list {
          display: grid;
          gap: 10px;
          padding: 0 16px 16px;
          animation: certificateArchiveReveal .18s ease-out;
        }

        @keyframes certificateArchiveReveal {
          from { opacity: 0; transform: translateY(-5px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .certificate-archive-card {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 13px 15px;
          border: 1px solid #e5eaf2;
          border-radius: 13px;
          background: #ffffff;
          transition: border-color .18s ease, background .18s ease, transform .18s ease;
        }

        .certificate-archive-card:hover {
          transform: translateY(-1px);
          border-color: #bfcef5;
        }

        .certificate-archive-card-selected {
          border-color: #a9c2ff;
          background: #f4f7ff;
        }

        .certificate-archive-select {
          display: flex;
          min-width: 0;
          flex: 1;
          flex-direction: column;
          align-items: flex-start;
          gap: 5px;
          padding: 0;
          border: 0;
          background: transparent;
          text-align: left;
          cursor: pointer;
        }

        .certificate-archive-card-title {
          display: flex;
          max-width: 100%;
          align-items: center;
          gap: 8px;
        }

        .certificate-archive-card-title strong {
          overflow: hidden;
          color: #172554;
          font-size: 13px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .certificate-current-label {
          flex-shrink: 0;
          padding: 3px 7px;
          border-radius: 20px;
          color: #1d4ed8;
          background: #e6eeff;
          font-size: 10px;
          font-weight: 700;
        }

        .certificate-archive-card-meta,
        .certificate-archive-card-date {
          color: #64748b;
          font-size: 11px;
        }

        .certificate-download-button {
          display: inline-flex;
          min-height: 38px;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 8px 12px;
          border: 1px solid #dbeafe;
          border-radius: 10px;
          color: #1d4ed8;
          background: #eff6ff;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          transition: background .18s ease, transform .18s ease;
        }

        .certificate-download-button:hover {
          transform: translateY(-1px);
          background: #dbeafe;
        }

        .official-certificate {
          width: 100%;
          max-width: 1100px;
          min-height: 760px;
          margin: 0 auto;
          padding: 13px;
          background: #fffdf6;
          border: 3px solid #a88736;
          box-shadow: 0 15px 45px rgba(15, 23, 42, .13);
          color: #102a43;
          position: relative;
        }

        .certificate-inner-border {
          min-height: 730px;
          height: 100%;
          border: 1px solid rgba(168, 135, 54, .65);
          padding: 25px 42px 17px;
          position: relative;
          display: flex;
          flex-direction: column;
        }

        .certificate-inner-border::before,
        .certificate-inner-border::after {
          content: "";
          position: absolute;
          width: 75px;
          height: 75px;
          border-color: #b49137;
          border-style: solid;
          pointer-events: none;
        }

        .certificate-inner-border::before {
          top: 9px;
          left: 9px;
          border-width: 2px 0 0 2px;
        }

        .certificate-inner-border::after {
          right: 9px;
          bottom: 9px;
          border-width: 0 2px 2px 0;
        }

        .certificate-header {
          text-align: center;
        }

        .university-logo {
          width: 85px;
          height: 85px;
          object-fit: contain;
          display: block;
          margin: 0 auto 8px;
        }

        .university-name {
          font-family: Georgia, serif;
          font-size: 25px;
          font-weight: 800;
          letter-spacing: 2px;
          color: #102a43;
          margin: 0;
        }

        .university-subtitle {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2.2px;
          color: #64748b;
          margin: 6px 0 0;
        }

        .header-divider {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin: 12px auto;
          color: #b49137;
        }

        .header-divider span {
          width: 100px;
          height: 1px;
          background: #b49137;
        }

        .certificate-title {
          font-family: Georgia, serif;
          font-size: 29px;
          font-weight: 500;
          letter-spacing: 4px;
          color: #997629;
          margin: 8px 0 4px;
        }

        .certificate-description {
          color: #64748b;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          margin: 0;
        }

        .certificate-presentation {
          text-align: center;
          margin-top: 17px;
        }

        .presented-text {
          color: #64748b;
          font-family: Georgia, serif;
          font-size: 15px;
          font-style: italic;
          margin: 0;
        }

        .student-name {
          font-family: Georgia, serif;
          font-size: 30px;
          font-weight: 700;
          color: #102a43;
          margin: 9px 0 5px;
        }

        .student-name-line {
          width: 350px;
          max-width: 80%;
          height: 1px;
          margin: 0 auto;
          background: linear-gradient(
            90deg,
            transparent,
            #b49137,
            transparent
          );
        }

        .completion-text {
          max-width: 650px;
          margin: 9px auto 0;
          color: #475569;
          font-size: 12px;
          line-height: 1.6;
        }

        .student-details {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 12px;
          margin: 20px 0 17px;
          padding: 13px 15px;
          border-top: 1px solid #e7d9b3;
          border-bottom: 1px solid #e7d9b3;
          background: rgba(250, 247, 237, .75);
        }

        .detail-item {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
          color: #997629;
        }

        .detail-item div {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .detail-label {
          color: #64748b;
          font-size: 8px;
          font-weight: 800;
          letter-spacing: .8px;
          margin-bottom: 4px;
        }

        .detail-item strong {
          color: #102a43;
          font-size: 10px;
          overflow-wrap: anywhere;
        }

        .certificate-courses {
          margin-top: 4px;
        }

        .courses-heading {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          color: #997629;
          margin-bottom: 9px;
        }

        .courses-heading h3 {
          margin: 0;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1.5px;
        }

        .certificate-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .certificate-table th {
          padding: 9px 10px;
          background: #102a43;
          color: #ffffff;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .8px;
          text-align: left;
          border: 1px solid #102a43;
        }

        .certificate-table td {
          padding: 7px 10px;
          border: 1px solid #e7dcc0;
          color: #334155;
          font-size: 10px;
          line-height: 1.3;
          overflow-wrap: anywhere;
        }

        .certificate-table tbody tr:nth-child(even) {
          background: #faf8f0;
        }

        .certificate-table tbody tr:nth-child(odd) {
          background: #ffffff;
        }

        .course-id-column {
          width: 14%;
          font-weight: 700;
        }

        .course-name-column {
          width: 30%;
          font-weight: 600;
          color: #102a43 !important;
        }

        .score-column {
          width: 18%;
          text-align: center !important;
          font-weight: 800;
        }

        .grade-column {
          width: 10%;
          text-align: center !important;
        }

        .gpa-column {
          width: 8%;
          text-align: center !important;
          font-weight: 800;
        }

        .course-grade {
          display: inline-block;
          min-width: 34px;
          padding: 4px 8px;
          border-radius: 4px;
          background: #f4ecd5;
          color: #87671e;
          font-weight: 800;
          text-align: center;
        }

        .certificate-summary {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 15px;
          margin-top: 12px;
        }

        .summary-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 9px 13px;
          border: 1px solid #e7d9b3;
          background: #faf8f0;
        }

        .summary-item span {
          color: #64748b;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: .8px;
        }

        .summary-item strong {
          color: #997629;
          font-size: 15px;
          font-weight: 900;
        }

        .certificate-footer {
          display: grid;
          grid-template-columns: 1fr 110px 1fr;
          align-items: end;
          gap: 20px;
          margin-top: auto;
          padding: 18px 25px 5px;
        }

        .footer-signature,
        .footer-date {
          text-align: center;
        }

        .signature-line {
          width: 150px;
          max-width: 100%;
          height: 1px;
          background: #a88736;
          margin: 0 auto 7px;
        }

        .footer-signature p,
        .footer-date p {
          font-family: Georgia, serif;
          font-size: 11px;
          font-weight: 700;
          color: #102a43;
          margin: 0 0 3px;
        }

        .footer-signature span,
        .footer-date span {
          color: #64748b;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .8px;
        }

        .certificate-seal {
          width: 76px;
          height: 76px;
          margin: 0 auto;
          border: 2px solid #b49137;
          outline: 1px solid #b49137;
          outline-offset: 4px;
          border-radius: 50%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          color: #997629;
          background: #fffdf6;
        }

        .certificate-seal span {
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 1px;
          margin-top: 2px;
        }

        .certificate-seal small {
          font-size: 5px;
          letter-spacing: .5px;
          margin-top: 2px;
        }

        .certificate-bottom-text {
          text-align: center;
          font-size: 7px;
          letter-spacing: 1.5px;
          color: #a88736;
          font-weight: 800;
          margin-top: 15px;
        }

        @media (max-width: 750px) {
          .certificate-page {
            padding: 12px;
          }

          .official-certificate {
            padding: 7px;
          }

          .certificate-inner-border {
            padding: 20px 14px;
          }

          .university-name {
            font-size: 19px;
          }

          .certificate-title {
            font-size: 21px;
            letter-spacing: 2px;
          }

          .student-details {
            grid-template-columns: repeat(2, 1fr);
          }

          .certificate-footer {
            gap: 8px;
            padding-left: 0;
            padding-right: 0;
          }

          .student-name {
            font-size: 23px;
          }

          .toolbar-button {
            padding: 9px 11px;
            font-size: 11px;
          }

          .certificate-archive-toggle {
            padding: 13px;
          }

          .certificate-archive-toggle-label {
            display: none;
          }

          .certificate-archive-card {
            align-items: flex-start;
            flex-direction: column;
          }

          .certificate-download-button {
            width: 100%;
          }
        }

        @page {
          size: A4 landscape;
          margin: 8mm;
        }

        @media print {
          html,
          body,
          #root {
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: #ffffff !important;
          }

          body * {
            visibility: hidden !important;
          }

          .certificate-page,
          .certificate-page * {
            visibility: visible !important;
          }

          .certificate-toolbar {
            display: none !important;
          }

          .certificate-archive {
            display: none !important;
          }

          .certificate-page {
            position: static !important;
            width: 100% !important;
            height: auto !important;
            max-width: none !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            overflow: visible !important;
          }

          .official-certificate {
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 2mm !important;
            border: 2px solid #a88736 !important;
            box-shadow: none !important;
            overflow: visible !important;
          }

          .certificate-inner-border {
            width: 100% !important;
            height: auto !important;
            min-height: 0 !important;
            padding: 4mm 10mm 3mm !important;
            overflow: visible !important;
            display: flex !important;
            flex-direction: column !important;
          }

          .certificate-table thead {
            display: table-header-group !important;
          }

          .certificate-table tr,
          .certificate-footer {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .university-logo {
            width: 19mm !important;
            height: 19mm !important;
            margin-bottom: 1mm !important;
          }

          .university-name {
            font-size: 19pt !important;
          }

          .university-subtitle {
            font-size: 7pt !important;
            margin-top: 1mm !important;
          }

          .header-divider {
            margin: 2mm auto !important;
          }

          .certificate-title {
            font-size: 21pt !important;
            margin: 1mm 0 !important;
          }

          .certificate-description {
            font-size: 7pt !important;
          }

          .certificate-presentation {
            margin-top: 3mm !important;
          }

          .presented-text {
            font-size: 10pt !important;
          }

          .student-name {
            font-size: 23pt !important;
            margin: 1mm 0 !important;
          }

          .completion-text {
            font-size: 8pt !important;
            margin-top: 2mm !important;
          }

          .student-details {
            margin: 3mm 0 !important;
            padding: 2mm 3mm !important;
            gap: 3mm !important;
          }

          .detail-label {
            font-size: 6pt !important;
          }

          .detail-item strong {
            font-size: 7pt !important;
          }

          .detail-item svg {
            width: 12px !important;
            height: 12px !important;
          }

          .courses-heading {
            margin-bottom: 2mm !important;
          }

          .courses-heading h3 {
            font-size: 8pt !important;
          }

          .certificate-table th {
            padding: 1.5mm 2mm !important;
            font-size: 7pt !important;
          }

          .certificate-table td {
            padding: 1.1mm 2mm !important;
            font-size: 7pt !important;
            line-height: 1.1 !important;
          }

          .course-grade {
            padding: 1mm 2mm !important;
            font-size: 7pt !important;
          }

          .certificate-summary {
            margin-top: 2mm !important;
            gap: 3mm !important;
          }

          .summary-item {
            padding: 1.5mm 3mm !important;
          }

          .summary-item span {
            font-size: 6pt !important;
          }

          .summary-item strong {
            font-size: 9pt !important;
          }

          .certificate-footer {
            margin-top: 6mm !important;
            padding: 3mm 10mm 1mm !important;
          }

          .certificate-seal {
            width: 17mm !important;
            height: 17mm !important;
          }

          .certificate-bottom-text {
            margin-top: 2mm !important;
            font-size: 6pt !important;
          }

          .footer-signature p,
          .footer-date p {
            font-size: 8pt !important;
          }

          .footer-signature span,
          .footer-date span {
            font-size: 6pt !important;
          }

          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </main>
  );
};

export default IssuedCertificates;
