from typing import Dict

from app.graph.interview_graph import interview_graph
from app.graph.state import InterviewState


# Temporary in-memory session storage.
# Later we will replace this with PostgreSQL.
sessions: Dict[str, InterviewState] = {}


def start_interview(
    candidate_id: str,
    target_role: str
):

    state: InterviewState = {

        "candidate_id": candidate_id,

        "target_role": target_role,

        "question_number": 1,

        "question_history": [],

        "answer_history": [],

        "difficulty": "medium",

        "interview_status": "starting",
    }

    result = interview_graph.invoke(state)

    sessions[candidate_id] = result

    return result


def submit_answer(
    candidate_id: str,
    answer: str
):

    state = sessions.get(candidate_id)

    if not state:

        raise ValueError(
            "Interview session not found."
        )

    state["candidate_answer"] = answer

    # Evaluate answer
    from app.graph.interview_graph import evaluate_answer

    evaluation = evaluate_answer(state)

    state.update(evaluation)

    # Update difficulty
    from app.graph.interview_graph import decide_next_question

    decision = decide_next_question(state)

    state.update(decision)

    state["question_number"] = (
        state.get("question_number", 1) + 1
    )

    # Generate next question
    result = interview_graph.invoke(state)

    sessions[candidate_id] = result

    return result