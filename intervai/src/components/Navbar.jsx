import React from 'react';
import { Brain, Cpu, RefreshCw, CheckCircle2, AlertCircle, Sparkles, UserCheck } from 'lucide-react';

export default function Navbar({ isBackendOnline, currentCandidate, currentRole, onReset }) {
  return (
    <header className="app-header">
      <div className="brand-logo">
        <div className="logo-icon">
          <Brain size={24} />
        </div>
        <div>
          <span className="text-gradient">IntervAI</span>
          <span style={{ fontSize: '0.7rem', display: 'block', color: 'var(--text-muted)', fontWeight: 500, letterSpacing: '0.05em' }}>
            MULTIMODAL AI ASSESSMENT
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
        {/* Server status pill */}
        <div 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.35rem 0.85rem',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: 600,
            background: isBackendOnline ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
            border: `1px solid ${isBackendOnline ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
            color: isBackendOnline ? '#34d399' : '#fbbf24'
          }}
          title={isBackendOnline ? 'FastAPI Backend Live on port 8000' : 'Backend offline - operating in smart simulation mode'}
        >
          {isBackendOnline ? (
            <>
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#10b981', boxShadow: '0 0 8px #10b981' }}></span>
              FastAPI API Connected
            </>
          ) : (
            <>
              <AlertCircle size={13} />
              Demo AI Mode Active
            </>
          )}
        </div>

        {/* Candidate Active Info */}
        {currentCandidate && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255, 255, 255, 0.05)', padding: '0.35rem 0.85rem', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
            <UserCheck size={16} color="var(--accent-secondary)" />
            <div style={{ fontSize: '0.82rem', lineHeight: 1.2 }}>
              <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{currentCandidate}</div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{currentRole}</div>
            </div>
          </div>
        )}

        {/* Reset / New Session */}
        {currentCandidate && (
          <button className="btn-secondary" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem' }} onClick={onReset}>
            <RefreshCw size={14} /> New Interview
          </button>
        )}
      </div>
    </header>
  );
}
