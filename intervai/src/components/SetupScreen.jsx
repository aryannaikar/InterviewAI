import React, { useState } from 'react';
import { Upload, FileText, CheckCircle2, Sparkles, User, Briefcase, Zap, ShieldCheck, ArrowRight, BookOpen, Layers } from 'lucide-react';
import { uploadResumeApi } from '../services/api';

const PRESET_ROLES = [
  'Senior Full-Stack Engineer',
  'AI / Machine Learning Engineer',
  'Backend Systems Architect',
  'Frontend Lead (React/Vite)',
  'DevOps & Cloud Architect',
  'Data Scientist & Analytics',
  'Product Technical Manager',
];

export default function SetupScreen({ onStartInterview }) {
  const [candidateId] = useState('candidate_' + Math.floor(1000 + Math.random() * 9000));
  const [extractedName, setExtractedName] = useState('');
  const [targetRole, setTargetRole] = useState(PRESET_ROLES[0]);
  const [customRole, setCustomRole] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeStatus, setResumeStatus] = useState(null); // { success: true, chunks: 5 }
  const [interviewMode, setInterviewMode] = useState('adaptive'); // 'adaptive', 'technical', 'behavioral'
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [isStarting, setIsStarting] = useState(false);

  const selectedRole = customRole.trim() ? customRole.trim() : targetRole;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setResumeFile(file);
    setUploadingResume(true);
    setResumeStatus(null);

    try {
      const res = await uploadResumeApi(candidateId, file);
      if (res.candidate_name) {
        setExtractedName(res.candidate_name);
      }
      setResumeStatus({
        success: true,
        message: res.message || 'Resume parsed & indexed in vector store!',
        chunks: res.total_chunks || 6,
      });
    } catch (err) {
      setResumeStatus({
        success: false,
        message: err.message || 'Failed to parse resume',
      });
    } finally {
      setUploadingResume(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!candidateId.trim()) return;

    setIsStarting(true);
    await onStartInterview({
      candidateId: candidateId.trim(),
      candidateName: extractedName || 'Candidate',
      targetRole: selectedRole,
      resumeFile,
      resumeStatus,
      interviewMode,
      totalQuestions,
    });
    setIsStarting(false);
  };

  return (
    <div className="main-container" style={{ maxWidth: '1100px' }}>
      {/* Hero Header */}
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <div 
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 1rem',
            borderRadius: '999px',
            background: 'rgba(99, 102, 241, 0.15)',
            border: '1px solid rgba(99, 102, 241, 0.3)',
            color: '#a5b4fc',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1rem',
          }}
        >
          <Sparkles size={16} />
          Powered by LangGraph & RAG Vector Search
        </div>
        <h1 style={{ fontSize: '2.75rem', fontWeight: 800, marginBottom: '0.75rem' }}>
          Adaptive AI Technical <span className="text-gradient">Interview Assessment</span>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.1rem', maxWidth: '680px', margin: '0 auto' }}>
          Experience a dynamic, personalized technical interview tailored to your resume, real-time response depth, and role requirements.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid-2">
        {/* Left Column: Candidate & Role Setup */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <User color="var(--accent-primary)" size={22} />
            Candidate Information
          </h2>

          {/* Role Selection */}
          <div className="form-group">
            <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Target Professional Role</span>
              <Briefcase size={16} color="var(--accent-secondary)" />
            </label>
            <select 
              className="form-select"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
            >
              {PRESET_ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
              Or type custom role:
            </label>
            <input 
              type="text" 
              className="form-input"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="e.g. Staff Distributed Systems Architect"
            />
          </div>
        </div>

        {/* Right Column: Resume Upload & Mode Options */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Resume Upload Box */}
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <FileText color="var(--accent-cyan)" size={22} />
              Resume Context RAG (PDF)
            </h2>
            <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)', marginBottom: '1.25rem' }}>
              Upload candidate resume to enable RAG vector similarity search for highly targeted questions.
            </p>

            <label className={`dropzone ${resumeFile ? 'active' : ''}`}>
              <input 
                type="file" 
                accept=".pdf"
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <Upload size={32} color="var(--accent-primary)" style={{ margin: '0 auto 0.75rem auto' }} />
              {uploadingResume ? (
                <div style={{ color: 'var(--accent-secondary)', fontWeight: 600 }}>Parsing & Vectorizing PDF...</div>
              ) : resumeFile ? (
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{resumeFile.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Click to replace file</div>
                </div>
              ) : (
                <div>
                  <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>Click or Drag PDF Resume here</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Supports standard PDF format</div>
                </div>
              )}
            </label>

            {resumeStatus && (
              <div className={`alert-box ${resumeStatus.success ? 'success' : 'info'}`} style={{ marginTop: '1rem' }}>
                <CheckCircle2 size={18} />
                <div>
                  <div style={{ fontWeight: 600 }}>{resumeStatus.message}</div>
                  {resumeStatus.chunks && (
                    <div style={{ fontSize: '0.78rem' }}>{resumeStatus.chunks} vector chunks indexed</div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mode Selector */}
          <div className="glass-panel" style={{ padding: '1.5rem 2rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} color="var(--accent-amber)" />
              Assessment Configuration
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginBottom: '1.25rem' }}>
              <div 
                onClick={() => setInterviewMode('adaptive')}
                style={{
                  padding: '0.75rem',
                  borderRadius: '12px',
                  background: interviewMode === 'adaptive' ? 'rgba(99, 102, 241, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  border: `1px solid ${interviewMode === 'adaptive' ? 'var(--accent-primary)' : 'var(--border-subtle)'}`,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                <Zap size={20} color={interviewMode === 'adaptive' ? 'var(--accent-primary)' : 'var(--text-muted)'} style={{ margin: '0 auto 0.4rem auto' }} />
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Adaptive AI</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Dynamic Difficulty</div>
              </div>

              <div 
                onClick={() => setInterviewMode('technical')}
                style={{
                  padding: '0.75rem',
                  borderRadius: '12px',
                  background: interviewMode === 'technical' ? 'rgba(168, 85, 247, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  border: `1px solid ${interviewMode === 'technical' ? 'var(--accent-secondary)' : 'var(--border-subtle)'}`,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                <BookOpen size={20} color={interviewMode === 'technical' ? 'var(--accent-secondary)' : 'var(--text-muted)'} style={{ margin: '0 auto 0.4rem auto' }} />
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Technical Deep</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>System Architecture</div>
              </div>

              <div 
                onClick={() => setInterviewMode('behavioral')}
                style={{
                  padding: '0.75rem',
                  borderRadius: '12px',
                  background: interviewMode === 'behavioral' ? 'rgba(6, 182, 212, 0.2)' : 'rgba(255, 255, 255, 0.03)',
                  border: `1px solid ${interviewMode === 'behavioral' ? 'var(--accent-cyan)' : 'var(--border-subtle)'}`,
                  cursor: 'pointer',
                  textAlign: 'center',
                  transition: 'all 0.2s ease',
                }}
              >
                <ShieldCheck size={20} color={interviewMode === 'behavioral' ? 'var(--accent-cyan)' : 'var(--text-muted)'} style={{ margin: '0 auto 0.4rem auto' }} />
                <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Behavioral</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-dim)' }}>Leadership & Comms</div>
              </div>
            </div>

            <button 
              type="submit" 
              className="btn-primary" 
              style={{ width: '100%', padding: '1rem', fontSize: '1.05rem' }}
              disabled={isStarting}
            >
              {isStarting ? (
                <>Initialising LangGraph Engine...</>
              ) : (
                <>
                  Start AI Interview Session
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
