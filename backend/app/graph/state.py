from typing import TypedDict, List, Dict, Any


class InterviewState(TypedDict, total=False):

    # Candidate
    candidate_id: str
    candidate_name: str
    resume_text: str
    candidate_profile: Dict[str, Any]

    # Target role
    target_role: str

    # Resume RAG
    retrieved_context: str

    # Current interview
    current_question: str
    candidate_answer: str
    question_number: int

    # History
    question_history: List[str]
    answer_history: List[str]

    # Evaluation
    technical_score: float
    relevance_score: float
    depth_score: float
    communication_score: float
    overall_score: float

    # Feedback
    feedback: str
    improvement_suggestions: List[str]

    # Adaptive interview
    difficulty: str
    next_action: str

    # Status
    interview_status: str