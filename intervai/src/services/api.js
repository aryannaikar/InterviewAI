const BASE_URL = 'http://localhost:8000/interview';

export async function checkBackendHealth() {
  try {
    const res = await fetch('http://localhost:8000/', { method: 'GET' });
    if (res.ok) {
      return true;
    }
  } catch (err) {
    return false;
  }
  return false;
}

export async function uploadResumeApi(candidateId, file) {
  try {
    const formData = new FormData();
    formData.append('candidate_id', candidateId);
    formData.append('file', file);

    const res = await fetch(`${BASE_URL}/upload-resume`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || 'Resume upload failed');
    }

    return await res.json();
  } catch (err) {
    console.warn('Backend upload API unavailable, using simulated resume parsing:', err.message);
    // Fallback simulated success
    return {
      status: 'success',
      candidate_id: candidateId,
      total_chunks: Math.floor(Math.random() * 8) + 4,
      message: 'Resume indexed in vector database (Simulated Mode)',
    };
  }
}

export async function startInterviewApi(candidateId, targetRole) {
  try {
    const res = await fetch(`${BASE_URL}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidate_id: candidateId,
        target_role: targetRole,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || 'Failed to start interview');
    }

    return await res.json();
  } catch (err) {
    console.warn('Backend start API unavailable, generating simulated question:', err.message);
    // Fallback simulated initial question based on role
    const mockQuestions = {
      'Senior Full-Stack Engineer': `Can you explain your approach to architecting a scalable microservices backend using Node.js or FastAPI, and how you handle state management & API caching on the frontend?`,
      'AI / Machine Learning Engineer': `How do you handle feature engineering and model evaluation for high-dimensional tabular datasets, and what strategies do you deploy to mitigate overfitting?`,
      'Backend Systems Architect': `Describe how you would design a distributed caching layer with Redis to handle 100,000 requests/sec with minimal latency and high availability.`,
      'Frontend Lead (React/Vite)': `Explain how React's Fiber reconciler schedules updates, and how you optimize large-scale SPA performance using code-splitting and memoization.`,
    };

    const initialQ = mockQuestions[targetRole] || `Can you walk me through a complex technical challenge you recently solved for a ${targetRole} project, detailing your technical decisions and outcomes?`;

    return {
      candidate_id: candidateId,
      role: targetRole,
      question: initialQ,
      question_number: 1,
      difficulty: 'medium',
    };
  }
}

export async function submitAnswerApi(candidateId, answer) {
  try {
    const res = await fetch(`${BASE_URL}/answer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        candidate_id: candidateId,
        answer: answer,
      }),
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.detail || 'Failed to submit answer');
    }

    return await res.json();
  } catch (err) {
    console.warn('Backend answer API unavailable, generating simulated evaluation:', err.message);
    
    // Calculate realistic simulated score based on answer length & depth
    const wordCount = answer.trim().split(/\s+/).length;
    const baseScore = Math.min(9.2, Math.max(5.5, 5 + wordCount / 20));
    const techScore = Math.min(10, Math.round((baseScore + Math.random() * 1.5) * 10) / 10);
    const relScore = Math.min(10, Math.round((baseScore + Math.random() * 1.2) * 10) / 10);
    const depthScore = Math.min(10, Math.round((baseScore + (wordCount > 40 ? 1 : -1)) * 10) / 10);
    const commScore = Math.min(10, Math.round((baseScore + Math.random()) * 10) / 10);
    const overallScore = Math.round(((techScore + relScore + depthScore + commScore) / 4) * 10) / 10;

    let difficulty = 'medium';
    if (overallScore >= 8) difficulty = 'hard';
    else if (overallScore < 6) difficulty = 'easy';

    const followUps = [
      `That's a solid explanation. How would you monitor system bottlenecks under extreme spike traffic in that architecture?`,
      `How do you manage security, authentication tokens, and rate limiting when exposing those endpoints to external APIs?`,
      `Can you elaborate on your testing strategy (unit, integration, and load testing) for this specific scenario?`,
      `If budget and infrastructure constraints required reducing compute costs by 40%, what trade-offs would you make?`,
      `Great depth! Could you walk me through how you handle failover and database replication in high-availability environments?`
    ];

    const nextQ = followUps[Math.floor(Math.random() * followUps.length)];

    return {
      question_number: 2,
      previous_score: overallScore,
      technical_score: techScore,
      relevance_score: relScore,
      depth_score: depthScore,
      communication_score: commScore,
      feedback: `Strong technical breakdown. You clearly articulated key architecture principles and demonstrated solid industry experience.`,
      improvements: [
        `Consider incorporating specific numerical metrics or SLAs (e.g., latency under 50ms) to make your answer even more compelling.`,
        `Mention error recovery strategies and fallback mechanisms explicitly.`
      ],
      next_question: nextQ,
      difficulty: difficulty,
    };
  }
}
