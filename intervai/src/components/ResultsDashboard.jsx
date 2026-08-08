import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, CheckCircle2, RefreshCw, Download, Sparkles, BarChart, User, Briefcase, FileText, ChevronRight, AlertCircle } from 'lucide-react';

export default function ResultsDashboard({ summaryData, onRestart }) {
  const { candidateName, candidateId, targetRole, history } = summaryData;

  useEffect(() => {
    // Launch celebratory confetti
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
    });
  }, []);

  const totalQuestions = history.length;
  const avgOverall = totalQuestions ? history.reduce((acc, cur) => acc + (cur.overallScore || 0), 0) / totalQuestions : 0;
  const avgTech = totalQuestions ? history.reduce((acc, cur) => acc + (cur.technicalScore || 0), 0) / totalQuestions : 0;
  const avgRel = totalQuestions ? history.reduce((acc, cur) => acc + (cur.relevanceScore || 0), 0) / totalQuestions : 0;
  const avgDepth = totalQuestions ? history.reduce((acc, cur) => acc + (cur.depthScore || 0), 0) / totalQuestions : 0;
  const avgComm = totalQuestions ? history.reduce((acc, cur) => acc + (cur.communicationScore || 0), 0) / totalQuestions : 0;

  const getVerdict = (score) => {
    if (score >= 8.5) return { text: 'Strong Hire — Exceptional Depth', color: '#10b981' };
    if (score >= 7.0) return { text: 'Recommended Hire — Solid Technicals', color: '#6366f1' };
    if (score >= 5.5) return { text: 'Potential Hire — Needs Technical Polish', color: '#f59e0b' };
    return { text: 'Not Recommended — Needs Skill Development', color: '#f43f5e' };
  };

  const verdict = getVerdict(avgOverall);

  const handleDownloadReport = () => {
    const reportData = {
      assessment: 'IntervAI Adaptive Assessment Report',
      candidateName,
      candidateId,
      targetRole,
      date: new Date().toISOString(),
      overallScore: avgOverall.toFixed(1),
      verdict: verdict.text,
      metrics: {
        technicalScore: avgTech.toFixed(1),
        relevanceScore: avgRel.toFixed(1),
        depthScore: avgDepth.toFixed(1),
        communicationScore: avgComm.toFixed(1),
      },
      questionHistory: history,
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `IntervAI_Report_${candidateName.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="main-container" style={{ maxWidth: '1100px' }}>
      {/* Header Banner */}
      <div className="glass-panel-glow" style={{ padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '2rem' }}>
        <div 
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 1rem',
            borderRadius: '999px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#34d399',
            fontSize: '0.85rem',
            fontWeight: 600,
            marginBottom: '1rem',
          }}
        >
          <CheckCircle2 size={16} /> Assessment Complete
        </div>

        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          Interview Assessment Report for <span className="text-gradient">{candidateName}</span>
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem' }}>
          Role Evaluated: <strong>{targetRole}</strong> | Candidate ID: {candidateId}
        </p>

        {/* Verdict Pill */}
        <div 
          style={{
            display: 'inline-block',
            marginTop: '1.25rem',
            padding: '0.6rem 1.5rem',
            borderRadius: 'var(--radius-md)',
            background: 'rgba(15, 23, 42, 0.8)',
            border: `1px solid ${verdict.color}`,
            color: verdict.color,
            fontWeight: 700,
            fontSize: '1.1rem',
            boxShadow: `0 0 20px ${verdict.color}33`,
          }}
        >
          {verdict.text}
        </div>
      </div>

      <div className="grid-2" style={{ marginBottom: '2rem' }}>
        {/* Overall Score Circle Card */}
        <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Overall Performance Index
          </h3>

          <div 
            className="score-circle" 
            style={{ 
              '--percentage': `${(avgOverall / 10) * 360}deg`, 
              width: 150, 
              height: 150,
              boxShadow: '0 0 30px rgba(99, 102, 241, 0.3)' 
            }}
          >
            <div className="score-circle-inner" style={{ width: 120, height: 120 }}>
              <span style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {avgOverall.toFixed(1)}
              </span>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>OUT OF 10</span>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
            <button className="btn-primary" onClick={handleDownloadReport}>
              <Download size={18} /> Download Assessment JSON
            </button>
            <button className="btn-secondary" onClick={onRestart}>
              <RefreshCw size={18} /> Start New Interview
            </button>
          </div>
        </div>

        {/* Detailed Criteria Scores */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BarChart size={20} color="var(--accent-primary)" />
            Competency Breakdown
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                <span>Technical Correctness</span>
                <span style={{ color: 'var(--accent-primary)' }}>{avgTech.toFixed(1)} / 10</span>
              </div>
              <div className="progress-container">
                <div className="progress-fill" style={{ width: `${avgTech * 10}%` }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                <span>Role Relevance & Alignment</span>
                <span style={{ color: 'var(--accent-cyan)' }}>{avgRel.toFixed(1)} / 10</span>
              </div>
              <div className="progress-container">
                <div className="progress-fill" style={{ width: `${avgRel * 10}%`, background: 'linear-gradient(90deg, #38bdf8, #818cf8)' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                <span>Technical Depth & Architecture</span>
                <span style={{ color: 'var(--accent-secondary)' }}>{avgDepth.toFixed(1)} / 10</span>
              </div>
              <div className="progress-container">
                <div className="progress-fill" style={{ width: `${avgDepth * 10}%`, background: 'linear-gradient(90deg, #c084fc, #f43f5e)' }}></div>
              </div>
            </div>

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', marginBottom: '0.4rem', fontWeight: 600 }}>
                <span>Communication & Structure</span>
                <span style={{ color: 'var(--accent-emerald)' }}>{avgComm.toFixed(1)} / 10</span>
              </div>
              <div className="progress-container">
                <div className="progress-fill" style={{ width: `${avgComm * 10}%`, background: 'linear-gradient(90deg, #34d399, #10b981)' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Question History & Answers Transcript */}
      <div className="glass-panel" style={{ padding: '2rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <FileText size={22} color="var(--accent-cyan)" />
          Question & Answer Transcript
        </h3>

        {history.length === 0 ? (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem' }}>
            No question history recorded for this session.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {history.map((item, idx) => (
              <div 
                key={idx}
                style={{ 
                  background: 'rgba(15, 23, 42, 0.6)', 
                  border: '1px solid var(--border-subtle)', 
                  borderRadius: 'var(--radius-md)', 
                  padding: '1.5rem' 
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-main)' }}>
                    Q{idx + 1}: {item.question}
                  </div>
                  <div 
                    style={{ 
                      padding: '0.25rem 0.75rem', 
                      borderRadius: '999px', 
                      background: 'rgba(99, 102, 241, 0.15)', 
                      color: 'var(--accent-primary)',
                      fontSize: '0.82rem',
                      fontWeight: 700
                    }}
                  >
                    Score: {item.overallScore}/10
                  </div>
                </div>

                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '1rem', background: 'rgba(0, 0, 0, 0.2)', padding: '0.85rem', borderRadius: '8px' }}>
                  <strong style={{ color: 'var(--text-main)' }}>Candidate Answer: </strong>
                  {item.answer}
                </div>

                <div style={{ fontSize: '0.85rem', color: '#a5b4fc' }}>
                  <Sparkles size={14} style={{ display: 'inline', marginRight: '4px' }} />
                  <strong>Feedback: </strong>{item.feedback}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
