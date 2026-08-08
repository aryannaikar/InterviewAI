import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import SetupScreen from './components/SetupScreen';
import InterviewRoom from './components/InterviewRoom';
import ResultsDashboard from './components/ResultsDashboard';
import { checkBackendHealth, startInterviewApi } from './services/api';

export default function App() {
  const [screen, setScreen] = useState('setup'); // 'setup', 'interview', 'results'
  const [isBackendOnline, setIsBackendOnline] = useState(false);

  // Active Session State
  const [interviewData, setInterviewData] = useState(null);
  const [summaryData, setSummaryData] = useState(null);

  useEffect(() => {
    async function checkHealth() {
      const online = await checkBackendHealth();
      setIsBackendOnline(online);
    }
    checkHealth();
    const interval = setInterval(checkHealth, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleStartInterview = async (setupParams) => {
    try {
      const startRes = await startInterviewApi(
        setupParams.candidateId,
        setupParams.targetRole
      );

      setInterviewData({
        ...setupParams,
        question: startRes.question,
        question_number: startRes.question_number || 1,
        difficulty: startRes.difficulty || 'medium',
      });

      setScreen('interview');
    } catch (err) {
      console.error('Error starting interview session:', err);
    }
  };

  const handleFinishInterview = (finalSummary) => {
    setSummaryData(finalSummary);
    setScreen('results');
  };

  const handleResetSession = () => {
    setInterviewData(null);
    setSummaryData(null);
    setScreen('setup');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar 
        isBackendOnline={isBackendOnline}
        currentCandidate={interviewData?.candidateName}
        currentRole={interviewData?.targetRole}
        onReset={handleResetSession}
      />

      <main style={{ flex: 1 }}>
        {screen === 'setup' && (
          <SetupScreen onStartInterview={handleStartInterview} />
        )}

        {screen === 'interview' && interviewData && (
          <InterviewRoom 
            initialData={interviewData}
            onFinishInterview={handleFinishInterview}
          />
        )}

        {screen === 'results' && summaryData && (
          <ResultsDashboard 
            summaryData={summaryData}
            onRestart={handleResetSession}
          />
        )}
      </main>

      <footer 
        style={{
          borderTop: '1px solid var(--glass-border)',
          padding: '1.25rem 2rem',
          textAlign: 'center',
          fontSize: '0.8rem',
          color: 'var(--text-dim)',
          background: 'rgba(9, 13, 22, 0.8)',
          marginTop: 'auto',
        }}
      >
        IntervAI Assessment Platform &copy; 2026 • Powered by LangGraph, FastAPI & React Vite
      </footer>
    </div>
  );
}
