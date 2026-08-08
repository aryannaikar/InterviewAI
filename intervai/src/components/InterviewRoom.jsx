import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Mic, MicOff, Volume2, VolumeX, Video, VideoOff, Play,
  Sparkles, Send, Award, Clock, ArrowRight, FileText, CameraOff, CheckCircle2,
} from 'lucide-react';
import { submitAnswerApi } from '../services/api';

// ---------------------------------------------------------------------------
// TTS helper
// ---------------------------------------------------------------------------
const VOICE_PRIORITY = [
  'Google UK English Female', 'Google US English',
  'Microsoft Aria Online (Natural) - English (United States)',
  'Microsoft Jenny Online (Natural) - English (United States)',
  'Microsoft Zira - English (United States)',
  'Samantha', 'Karen', 'Daniel', 'Natural', 'Premium',
];

function pickBestVoice(voices) {
  for (const name of VOICE_PRIORITY) {
    const v = voices.find(v => v.name.includes(name));
    if (v) return v;
  }
  return voices.find(v => v.lang.startsWith('en')) || null;
}

const INTROS = [
  "Alright, here's your next question.",
  "Great, moving on.",
  "Okay, think about this one.",
  "Here's what I'd like you to address.",
  "Let's dig a bit deeper.",
];

function speak(text, onEnd, greeting = null) {
  if (!('speechSynthesis' in window)) { onEnd?.(); return; }
  window.speechSynthesis.cancel();
  const prefix = greeting ? `Hello ${greeting}, let's begin. ` : `${INTROS[Math.floor(Math.random() * INTROS.length)]} `;
  const utterance = new SpeechSynthesisUtterance(prefix + text);
  utterance.rate = 0.93;
  utterance.pitch = 1.05;
  utterance.volume = 1.0;
  const trySpeak = () => {
    const voices = window.speechSynthesis.getVoices();
    const best = pickBestVoice(voices);
    if (best) utterance.voice = best;
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
    window.speechSynthesis.speak(utterance);
  };
  if (window.speechSynthesis.getVoices().length) trySpeak();
  else window.speechSynthesis.onvoiceschanged = () => { window.speechSynthesis.onvoiceschanged = null; trySpeak(); };
}

// ---------------------------------------------------------------------------
// Conversational phase machine
// PHASES: 'ai_speaking' | 'listening' | 'evaluating' | 'feedback' | 'done'
// ---------------------------------------------------------------------------
export default function InterviewRoom({ initialData, onFinishInterview }) {
  const [phase, setPhase] = useState('ai_speaking'); // start by speaking Q1
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState(initialData.question_number || 1);
  const [currentQuestion, setCurrentQuestion] = useState(initialData.question || 'Describe your software engineering experience.');
  const [difficulty, setDifficulty] = useState(initialData.difficulty || 'medium');
  const [answerText, setAnswerText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [lastEvaluation, setLastEvaluation] = useState(null);
  const [qaHistory, setQaHistory] = useState([]);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isSpeakingAI, setIsSpeakingAI] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [cameraError, setCameraError] = useState(null);

  const recognitionRef = useRef(null);
  const committedRef = useRef('');
  const silenceTimerRef = useRef(null);
  const isListeningRef = useRef(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Timer
  useEffect(() => {
    const t = setInterval(() => setSecondsElapsed(s => s + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // Camera
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraError(null);
    } catch (err) {
      setCameraError(err.name === 'NotAllowedError' ? 'Camera permission denied.' : 'Camera unavailable.');
    }
  }, []);
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach(t => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);
  useEffect(() => { if (videoEnabled) startCamera(); else stopCamera(); return stopCamera; }, [videoEnabled]);
  useEffect(() => { if (videoRef.current && streamRef.current) videoRef.current.srcObject = streamRef.current; });

  // ---------------------------------------------------------------------------
  // Submit answer to backend
  // ---------------------------------------------------------------------------
  const submitAnswer = useCallback(async (text) => {
    if (!text.trim()) return;
    setPhase('evaluating');
    stopListening();
    try {
      const res = await submitAnswerApi(initialData.candidateId, text.trim());
      const record = {
        questionNumber: currentQuestionNumber,
        question: currentQuestion,
        answer: text.trim(),
        overallScore: res.previous_score ?? res.overall_score ?? 7.5,
        technicalScore: res.technical_score ?? 7,
        relevanceScore: res.relevance_score ?? 8,
        depthScore: res.depth_score ?? 7,
        communicationScore: res.communication_score ?? 8,
        feedback: res.feedback || 'Good attempt.',
        improvements: res.improvements || [],
        nextQuestion: res.next_question || '',
        difficulty: res.difficulty || 'medium',
      };
      setLastEvaluation(record);
      setQaHistory(prev => [...prev, record]);
      setPhase('feedback');
      // Speak feedback, then auto-advance
      if (ttsEnabled) {
        setIsSpeakingAI(true);
        speak(
          `Your score is ${record.overallScore.toFixed(1)} out of 10. ${record.feedback}`,
          () => {
            setIsSpeakingAI(false);
            // Auto-advance after 1.5s
            setTimeout(() => advanceQuestion(record), 1500);
          }
        );
      } else {
        setTimeout(() => advanceQuestion(record), 2000);
      }
    } catch (err) {
      console.error(err);
      setPhase('listening');
      startListening();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestion, currentQuestionNumber, initialData.candidateId, ttsEnabled]);

  // ---------------------------------------------------------------------------
  // Advance to next question or finish
  // ---------------------------------------------------------------------------
  const advanceQuestion = useCallback((record) => {
    if (currentQuestionNumber >= initialData.totalQuestions) {
      setPhase('done');
      onFinishInterview({
        candidateId: initialData.candidateId,
        candidateName: initialData.candidateName,
        targetRole: initialData.targetRole,
        history: qaHistory,
      });
      return;
    }
    setCurrentQuestionNumber(n => n + 1);
    setCurrentQuestion(record.nextQuestion);
    setDifficulty(record.difficulty);
    setAnswerText('');
    committedRef.current = '';
    setInterimText('');
    setLastEvaluation(null);
    setPhase('ai_speaking');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentQuestionNumber, initialData, qaHistory]);

  // ---------------------------------------------------------------------------
  // STT — always-on listening
  // ---------------------------------------------------------------------------
  const stopListening = () => {
    isListeningRef.current = false;
    clearTimeout(silenceTimerRef.current);
    try { recognitionRef.current?.stop(); } catch (_) {}
  };

  const startListening = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return;
    isListeningRef.current = true;

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.maxAlternatives = 1;

    rec.onresult = (e) => {
      clearTimeout(silenceTimerRef.current);
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const seg = e.results[i][0].transcript;
        if (e.results[i].isFinal) {
          committedRef.current += (committedRef.current ? ' ' : '') + seg.trim();
          setAnswerText(committedRef.current);
          setInterimText('');
        } else {
          interim += seg;
        }
      }
      if (interim) setInterimText(interim);

      // Silence detection: auto-submit after 2.5s of no new speech
      silenceTimerRef.current = setTimeout(() => {
        const final = committedRef.current.trim();
        if (final.length > 5) submitAnswer(final);
      }, 2500);
    };

    rec.onerror = (e) => {
      if (e.error === 'no-speech' && isListeningRef.current) {
        try { rec.start(); } catch (_) {}
      }
    };

    rec.onend = () => {
      if (isListeningRef.current) {
        try { rec.start(); } catch (_) {}
      }
    };

    recognitionRef.current = rec;
    try { rec.start(); } catch (_) {}
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitAnswer]);

  // ---------------------------------------------------------------------------
  // Phase controller: speak question → start listening
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (phase !== 'ai_speaking') return;
    window.speechSynthesis?.cancel();
    stopListening();
    setAnswerText('');
    committedRef.current = '';
    setInterimText('');

    const isFirst = currentQuestionNumber === 1;
    setIsSpeakingAI(true);
    speak(
      currentQuestion,
      () => {
        setIsSpeakingAI(false);
        setPhase('listening');
        startListening();
      },
      isFirst ? initialData.candidateName : null
    );

    return () => { window.speechSynthesis?.cancel(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, currentQuestion]);

  // Stop listening when leaving listening phase
  useEffect(() => {
    if (phase !== 'listening') { stopListening(); }
  }, [phase]);

  // Cleanup on unmount
  useEffect(() => () => {
    stopListening();
    window.speechSynthesis?.cancel();
    clearTimeout(silenceTimerRef.current);
  }, []);

  // Manual submit (fallback)
  const handleManualSubmit = () => {
    clearTimeout(silenceTimerRef.current);
    const text = committedRef.current.trim() || answerText.trim();
    if (text) submitAnswer(text);
  };

  const formatTime = (s) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const phaseLabel = {
    ai_speaking: '🔊 AI is speaking…',
    listening: '🎙 Listening — speak your answer',
    evaluating: '⏳ Evaluating your answer…',
    feedback: '💬 AI feedback',
    done: '✅ Interview complete',
  }[phase] || '';

  const liveDisplay = answerText + (interimText ? (answerText ? ' ' : '') + interimText : '');

  return (
    <div className="main-container">

      {/* Top bar */}
      <div className="glass-panel" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>
            Question {currentQuestionNumber} <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>/ {initialData.totalQuestions}</span>
          </div>
          <div className={`mode-pill ${difficulty}`}>
            <Sparkles size={12} /> {difficulty} difficulty
          </div>
        </div>

        <div style={{ flex: 1, maxWidth: 300, margin: '0 1rem' }}>
          <div className="progress-container">
            <div className="progress-fill" style={{ width: `${(currentQuestionNumber / initialData.totalQuestions) * 100}%` }} />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Phase status pill */}
          <div style={{
            padding: '0.3rem 0.85rem', borderRadius: 999, fontSize: '0.78rem', fontWeight: 600,
            background: phase === 'listening' ? 'rgba(244,63,94,0.15)' : phase === 'evaluating' ? 'rgba(245,158,11,0.15)' : 'rgba(99,102,241,0.15)',
            border: `1px solid ${phase === 'listening' ? '#f43f5e' : phase === 'evaluating' ? '#f59e0b' : 'var(--accent-primary)'}`,
            color: phase === 'listening' ? '#f87171' : phase === 'evaluating' ? '#fcd34d' : '#a5b4fc',
            display: 'flex', alignItems: 'center', gap: '0.4rem',
          }}>
            {phase === 'listening' && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f43f5e', display: 'inline-block', animation: 'blink 1s infinite' }} />}
            {phase === 'evaluating' && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b', display: 'inline-block', animation: 'blink 0.6s infinite' }} />}
            {phaseLabel}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.9rem', fontFamily: 'var(--font-mono)' }}>
            <Clock size={16} color="var(--accent-cyan)" /> {formatTime(secondsElapsed)}
          </div>
          <button className="btn-secondary" style={{ padding: '0.4rem 0.85rem', fontSize: '0.8rem' }}
            onClick={() => confirm('Finish interview early?') && onFinishInterview({ candidateId: initialData.candidateId, candidateName: initialData.candidateName, targetRole: initialData.targetRole, history: qaHistory })}>
            Finish Early
          </button>
        </div>
      </div>

      <div className="grid-2">

        {/* LEFT: AI Agent + Webcam */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

          {/* AI panel */}
          <div className="glass-panel-glow" style={{ padding: '1.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: isSpeakingAI ? '0 0 28px var(--accent-secondary)' : '0 0 10px rgba(99,102,241,0.35)',
                  transition: 'box-shadow 0.3s ease',
                  animation: isSpeakingAI ? 'speakPulse 1.2s ease-in-out infinite' : 'none',
                }}>
                  <Sparkles size={22} color="white" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>IntervAI Agent</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{initialData.targetRole}</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isSpeakingAI && (
                  <div className="voice-wave-container" style={{ marginRight: '0.5rem' }}>
                    {[...Array(5)].map((_, i) => <div key={i} className="voice-bar" />)}
                  </div>
                )}
                <button className={`btn-icon ${ttsEnabled ? 'active' : ''}`} title="Toggle AI voice"
                  onClick={() => setTtsEnabled(v => !v)}>
                  {ttsEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <button className="btn-icon" title="Replay question"
                  onClick={() => speak(currentQuestion, () => {}, null)}>
                  <Play size={18} />
                </button>
              </div>
            </div>

            <div style={{
              background: 'rgba(15,23,42,0.75)', border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-md)', padding: '1.5rem',
              fontSize: '1.1rem', fontWeight: 500, lineHeight: 1.6, color: '#f8fafc',
            }}>
              "{currentQuestion}"
            </div>
          </div>

          {/* Webcam */}
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <div className="video-sim-container">
              <div className="video-sim-overlay">
                <div className="rec-badge">
                  <div className="rec-dot" /> PROCTORING LIVE
                </div>
                <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.75)', background: 'rgba(0,0,0,0.5)', padding: '2px 8px', borderRadius: 4 }}>
                  {initialData.candidateName}
                </div>
              </div>
              <video ref={videoRef} autoPlay playsInline muted
                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 'var(--radius-md)', display: videoEnabled && !cameraError ? 'block' : 'none', transform: 'scaleX(-1)' }}
              />
              {(!videoEnabled || cameraError) && (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  {cameraError
                    ? <><CameraOff size={40} style={{ margin: '0 auto 0.75rem', display: 'block', color: '#f87171' }} /><div style={{ fontSize: '0.82rem', color: '#f87171' }}>{cameraError}</div></>
                    : <><VideoOff size={40} style={{ margin: '0 auto 0.5rem', display: 'block' }} /><div style={{ fontSize: '0.85rem' }}>Camera off</div></>
                  }
                </div>
              )}
              <div style={{ position: 'absolute', bottom: 12, display: 'flex', gap: '0.75rem' }}>
                <button className={`btn-icon ${phase === 'listening' ? 'active' : ''}`} title="Mic status (auto-managed)" disabled>
                  {phase === 'listening' ? <Mic size={18} /> : <MicOff size={18} />}
                </button>
                <button className={`btn-icon ${videoEnabled ? 'active' : ''}`} title="Toggle camera"
                  onClick={() => setVideoEnabled(v => !v)}>
                  {videoEnabled ? <Video size={18} /> : <VideoOff size={18} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Answer + Evaluation */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {phase === 'evaluating' ? (
            /* ── Evaluating loading card ── */
            <div className="glass-panel" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.75rem', height: '100%' }}>
              {/* Thinking header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{
                  width: 44, height: 44, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  animation: 'speakPulse 1.2s ease-in-out infinite',
                  boxShadow: '0 0 20px rgba(245,158,11,0.45)',
                }}>
                  <Sparkles size={20} color="white" />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>IntervAI is evaluating…</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Analysing your response with AI</div>
                </div>
              </div>

              {/* Bouncing dots */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.6rem', padding: '1.5rem 0' }}>
                {[0, 1, 2, 3, 4].map(i => (
                  <div key={i} style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #f59e0b, #f97316)',
                    animation: `bounce 1.2s ease-in-out ${i * 0.15}s infinite`,
                  }} />
                ))}
              </div>

              {/* Steps being processed */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {[
                  { label: 'Transcribing your answer', done: true },
                  { label: 'Scoring technical accuracy', done: true },
                  { label: 'Measuring depth & relevance', done: false },
                  { label: 'Generating personalised feedback', done: false },
                  { label: 'Preparing next question', done: false },
                ].map(({ label, done }, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', opacity: done ? 1 : 0.5 }}>
                    <div style={{
                      width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: done ? 'rgba(52,211,153,0.2)' : 'rgba(255,255,255,0.05)',
                      border: `1px solid ${done ? '#34d399' : 'var(--border-subtle)'}`,
                    }}>
                      {done
                        ? <CheckCircle2 size={12} color="#34d399" />
                        : <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--text-dim)' }} />}
                    </div>
                    <span style={{ fontSize: '0.85rem', color: done ? 'var(--text-main)' : 'var(--text-dim)' }}>{label}</span>
                    {!done && <div style={{ marginLeft: 'auto', width: 14, height: 14, borderRadius: '50%', border: '2px solid rgba(245,158,11,0.4)', borderTopColor: '#f59e0b', animation: 'spin 0.8s linear infinite' }} />}
                  </div>
                ))}
              </div>

              {/* Answer preview */}
              <div style={{
                background: 'rgba(15,23,42,0.6)', border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)', padding: '0.9rem 1.1rem',
              }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-dim)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Your answer (submitted)</div>
                <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)', lineHeight: 1.6, maxHeight: 90, overflowY: 'auto' }}>
                  {answerText || '—'}
                </div>
              </div>
            </div>
          ) : phase !== 'feedback' ? (
            <div className="glass-panel" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', height: '100%' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={20} color="var(--accent-primary)" />
                  {phase === 'listening' ? 'Speaking — Your Answer' : 'Your Response'}
                </h3>
                {phase === 'listening' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#f87171', fontSize: '0.82rem', fontWeight: 600 }}>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f43f5e', display: 'inline-block', animation: 'blink 1s infinite' }} />
                    LIVE
                  </div>
                )}
              </div>

              {/* Live transcript */}
              <div style={{
                flex: 1, minHeight: 260, padding: '1rem 1.25rem',
                background: 'rgba(15,23,42,0.6)',
                border: `1px solid ${phase === 'listening' ? 'rgba(244,63,94,0.5)' : 'var(--border-subtle)'}`,
                borderRadius: 'var(--radius-md)',
                fontSize: '1rem', lineHeight: 1.7, color: '#f8fafc',
                boxShadow: phase === 'listening' ? '0 0 0 2px rgba(244,63,94,0.15)' : 'none',
                overflowY: 'auto',
                transition: 'border-color 0.3s, box-shadow 0.3s',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}>
                {liveDisplay
                  ? <>{answerText}<span style={{ color: 'rgba(248,250,252,0.45)' }}>{interimText ? (answerText ? ' ' : '') + interimText : ''}</span></>
                  : <span style={{ color: 'var(--text-dim)', fontStyle: 'italic' }}>
                      {phase === 'ai_speaking' ? 'Listening will start after AI finishes speaking…' : 'Speak your answer — it will appear here automatically…'}
                    </span>
                }
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '1.25rem' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                  {liveDisplay.trim().split(/\s+/).filter(Boolean).length} words
                  {phase === 'listening' && <span style={{ color: '#f87171', marginLeft: '0.5rem' }}>● pausing submits automatically</span>}
                </span>
                <button className="btn-primary" onClick={handleManualSubmit}
                  disabled={!liveDisplay.trim() || phase === 'ai_speaking'}>
                  <Send size={18} /> Submit Now
                </button>
              </div>
            </div>
          ) : (
            /* Evaluation card */
            <div className="glass-panel-glow" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Award size={22} color="var(--accent-amber)" /> Evaluation Scorecard
                </h3>
                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-primary)' }}>
                  {lastEvaluation.overallScore.toFixed(1)} <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>/ 10</span>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                {[
                  { label: 'Technical', val: lastEvaluation.technicalScore, grad: 'linear-gradient(90deg,#6366f1,#a855f7)' },
                  { label: 'Relevance', val: lastEvaluation.relevanceScore, grad: 'linear-gradient(90deg,#38bdf8,#818cf8)' },
                  { label: 'Depth', val: lastEvaluation.depthScore, grad: 'linear-gradient(90deg,#c084fc,#f43f5e)' },
                  { label: 'Communication', val: lastEvaluation.communicationScore, grad: 'linear-gradient(90deg,#34d399,#10b981)' },
                ].map(({ label, val, grad }) => (
                  <div key={label}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.25rem' }}>
                      <span>{label}</span><span style={{ fontWeight: 700 }}>{val}/10</span>
                    </div>
                    <div className="progress-container">
                      <div className="progress-fill" style={{ width: `${val * 10}%`, background: grad }} />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 'var(--radius-md)', padding: '1.25rem', marginBottom: '1.25rem' }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#a5b4fc', marginBottom: '0.4rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Sparkles size={16} /> AI Feedback
                </div>
                <div style={{ fontSize: '0.92rem', lineHeight: 1.5 }}>{lastEvaluation.feedback}</div>
              </div>

              {lastEvaluation.improvements?.length > 0 && (
                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-amber)', marginBottom: '0.5rem' }}>Improvement Suggestions:</div>
                  <ul style={{ paddingLeft: '1.25rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    {lastEvaluation.improvements.map((imp, i) => <li key={i} style={{ marginBottom: '0.3rem' }}>{imp}</li>)}
                  </ul>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                <CheckCircle2 size={16} color="var(--accent-cyan)" />
                {isSpeakingAI ? 'AI is reading feedback…' : 'Moving to next question shortly…'}
              </div>

              <button className="btn-primary" style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
                onClick={() => advanceQuestion(lastEvaluation)}>
                {currentQuestionNumber >= initialData.totalQuestions ? 'View Final Report' : 'Next Question Now'}
                <ArrowRight size={18} />
              </button>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes speakPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.08); } }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0.2; } }
        @keyframes bounce { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
