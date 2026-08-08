from langgraph.graph import StateGraph, END

from app.graph.state import InterviewState
from app.llm.model import llm
from app.resume.vectorstore import get_vectorstore


# --------------------------------------------------
# 1. Retrieve relevant resume information
# --------------------------------------------------

def retrieve_resume_context(state: InterviewState):

    candidate_id = state.get("candidate_id", "default")
    role = state.get("target_role", "Software Engineer")

    try:
        vectorstore = get_vectorstore(
            collection_name=f"resume_{candidate_id}"
        )

        query = f"""
        Candidate skills, projects, experience and knowledge
        relevant to the role of {role}.
        """

        documents = vectorstore.similarity_search(
            query,
            k=5,
        )

        context = "\n\n".join(
            document.page_content
            for document in documents
        )
    except Exception as err:
        context = ""

    return {
        "retrieved_context": context
    }



# --------------------------------------------------
# 2. Generate personalized question
# --------------------------------------------------

def generate_question(state: InterviewState):

    role = state["target_role"]
    context = state.get("retrieved_context", "")
    difficulty = state.get("difficulty", "medium")

    previous_questions = state.get(
        "question_history",
        []
    )

    previous = "\n".join(previous_questions)

    prompt = f"""
You are a professional technical interviewer.

Target role:
{role}

Interview difficulty:
{difficulty}

Relevant candidate resume information:
{context}

Previous questions:
{previous}

Generate ONE interview question.

Rules:
- Make the question relevant to the target role.
- Prefer questions related to technologies/projects
  actually present in the candidate's resume.
- Do not repeat previous questions.
- Adjust difficulty based on the candidate's level.
- Ask only ONE question.
- Do not provide the answer.

Return only the interview question.
"""

    response = llm.invoke(prompt)

    question = response.content.strip()

    history = state.get(
        "question_history",
        []
    )

    return {
        "current_question": question,
        "question_history": history + [question],
        "interview_status": "waiting_for_answer",
    }


# --------------------------------------------------
# 3. Evaluate candidate answer
# --------------------------------------------------

def evaluate_answer(state: InterviewState):

    question = state["current_question"]
    answer = state["candidate_answer"]

    prompt = f"""
You are an expert technical interviewer.

Evaluate the candidate's answer.

QUESTION:
{question}

CANDIDATE ANSWER:
{answer}

Evaluate:

1. Technical correctness: 0-10
2. Relevance: 0-10
3. Depth: 0-10
4. Communication: 0-10

Then provide:

- Overall score: 0-10
- Short feedback
- Specific improvement suggestion

Return ONLY valid JSON:

{{
    "technical_score": 0,
    "relevance_score": 0,
    "depth_score": 0,
    "communication_score": 0,
    "overall_score": 0,
    "feedback": "",
    "improvement": ""
}}
"""

    response = llm.invoke(prompt)

    import json

    try:
        evaluation = json.loads(
            response.content
        )
    except json.JSONDecodeError:

        evaluation = {
            "technical_score": 5,
            "relevance_score": 5,
            "depth_score": 5,
            "communication_score": 5,
            "overall_score": 5,
            "feedback": response.content,
            "improvement": "Provide a more structured answer.",
        }

    answers = state.get(
        "answer_history",
        []
    )

    return {
        "technical_score": evaluation["technical_score"],
        "relevance_score": evaluation["relevance_score"],
        "depth_score": evaluation["depth_score"],
        "communication_score": evaluation["communication_score"],
        "overall_score": evaluation["overall_score"],
        "feedback": evaluation["feedback"],
        "improvement_suggestions": [
            evaluation["improvement"]
        ],
        "answer_history": answers + [answer],
        "interview_status": "answer_evaluated",
    }


# --------------------------------------------------
# 4. Decide next difficulty
# --------------------------------------------------

def decide_next_question(state: InterviewState):

    score = state.get(
        "overall_score",
        5
    )

    if score >= 8:

        difficulty = "hard"

    elif score >= 6:

        difficulty = "medium"

    else:

        difficulty = "easy"

    return {
        "difficulty": difficulty,
        "next_action": "next_question",
    }


# --------------------------------------------------
# Build graph
# --------------------------------------------------

def build_interview_graph():

    graph = StateGraph(InterviewState)

    graph.add_node(
        "retrieve_resume_context",
        retrieve_resume_context
    )

    graph.add_node(
        "generate_question",
        generate_question
    )

    graph.add_node(
        "evaluate_answer",
        evaluate_answer
    )

    graph.add_node(
        "decide_next_question",
        decide_next_question
    )

    # Flow

    graph.set_entry_point(
        "retrieve_resume_context"
    )

    graph.add_edge(
        "retrieve_resume_context",
        "generate_question"
    )

    graph.add_edge(
        "generate_question",
        END
    )

    return graph.compile()


interview_graph = build_interview_graph()