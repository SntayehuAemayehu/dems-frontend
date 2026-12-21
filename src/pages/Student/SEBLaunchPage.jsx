import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle,
  Clock,
  ExternalLink,
  FileText,
  Loader,
  Shield,
} from 'lucide-react';
import api, { launchExamInSEB } from '../../api/api';
import './SEBLaunchPage.css';

const SEBLaunchPage = () => {
  const { examId } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchRequested, setLaunchRequested] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    api.get(`/exams/${examId}/`)
      .then(({ data }) => {
        if (active) setExam(data);
      })
      .catch((requestError) => {
        console.error('Could not load exam for SEB launch:', requestError);
        if (active) {
          setError(
            requestError.response?.data?.detail
            || requestError.response?.data?.error
            || 'Could not load this exam. Return to Exams and try again.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [examId]);

  const handleOpenSEB = async () => {
    if (!exam || isLaunching) return;
    setIsLaunching(true);
    setError('');

    try {
      await launchExamInSEB(exam.id);
      setLaunchRequested(true);
    } catch (requestError) {
      console.error('Could not open Safe Exam Browser:', requestError);
      setError(
        requestError.response?.data?.error
        || requestError.message
        || 'Could not open Safe Exam Browser. Please try again.',
      );
    } finally {
      setIsLaunching(false);
    }
  };

  return (
    <main className="seb-launch-page">
      <div className="seb-launch-wrap">
        <button type="button" className="seb-back-button" onClick={() => navigate('/exams')}>
          <ArrowLeft size={17} /> Back to Exams
        </button>

        <section className="seb-launch-card">
          <div className="seb-launch-brand">
            <div className="seb-shield-icon"><Shield size={25} /></div>
            <span>Secure exam launch</span>
          </div>

          {loading ? (
            <div className="seb-launch-loading">
              <Loader className="seb-spinner" size={34} />
              <p>Preparing your exam...</p>
            </div>
          ) : error && !exam ? (
            <div className="seb-launch-error">
              <AlertTriangle size={34} />
              <h1>Exam unavailable</h1>
              <p>{error}</p>
            </div>
          ) : (
            <>
              <div className="seb-launch-heading">
                <p className="seb-eyebrow">Safe Exam Browser</p>
                <h1>Ready to open your exam?</h1>
                <p className="seb-intro">
                  Your exam will open in a secure browser window. Keep this tab open while you launch it.
                </p>
              </div>

              <div className="seb-exam-summary">
                <div className="seb-exam-icon"><FileText size={22} /></div>
                <div className="seb-exam-info">
                  <strong>{exam?.title || 'Exam'}</strong>
                  <span>{exam?.course_code} {exam?.course_title ? `· ${exam.course_title}` : ''}</span>
                </div>
                <div className="seb-exam-duration">
                  <Clock size={15} /> {exam?.duration_minutes || '—'} min
                </div>
              </div>

              {error && <div className="seb-inline-error" role="alert">{error}</div>}

              {exam?.can_take_exam === false ? (
                <div className="seb-inline-error" role="alert">
                  {exam.exam_access_reason || 'You must be enrolled in this course to take the exam.'}
                </div>
              ) : exam?.is_taken ? (
                <div className="seb-launch-success" role="status">
                  <CheckCircle size={19} /> This exam has already been started or submitted.
                </div>
              ) : (
                <>
                  <div className="seb-launch-steps">
                    <div><span>1</span><p>Click <strong>Open Safe Exam Browser</strong>.</p></div>
                    <div><span>2</span><p>When prompted, choose <strong>Open Safe Exam Browser</strong>.</p></div>
                    <div><span>3</span><p>Return here if your browser asks you to confirm the launch.</p></div>
                  </div>

                  {launchRequested && (
                    <div className="seb-launch-success" role="status">
                      <CheckCircle size={19} />
                      Launch requested. If SEB did not open, click the button again and allow the browser prompt.
                    </div>
                  )}

                  <button
                    type="button"
                    className="seb-open-button"
                    onClick={handleOpenSEB}
                    disabled={isLaunching}
                  >
                    {isLaunching ? (
                      <><Loader className="seb-spinner" size={19} /> Preparing secure launch...</>
                    ) : (
                      <><Shield size={19} /> Open Safe Exam Browser</>
                    )}
                  </button>
                </>
              )}

              <div className="seb-launch-footer">
                <span>Safe Exam Browser must be installed on this device.</span>
                <a href="https://safeexambrowser.org/download_en.html" target="_blank" rel="noreferrer">
                  Get SEB <ExternalLink size={14} />
                </a>
              </div>
            </>
          )}
        </section>

        <p className="seb-launch-note">
          Camera monitoring and exam security checks begin when the exam starts.
        </p>
      </div>
    </main>
  );
};

export default SEBLaunchPage;
