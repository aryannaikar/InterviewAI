import os
import tempfile
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

from app.services.interview_service import (
    start_interview,
    submit_answer,
    sessions,
)
from app.resume.service import process_resume


router = APIRouter(
    prefix="/interview",
    tags=["Interview"],
)


class StartInterviewRequest(BaseModel):

    candidate_id: str
    target_role: str


class AnswerRequest(BaseModel):

    candidate_id: str
    answer: str


@router.post("/upload-resume")
async def upload_resume(
    candidate_id: str = Form(...),
    file: UploadFile = File(...),
):
    try:
        suffix = os.path.splitext(file.filename)[1] or ".pdf"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            content = await file.read()
            tmp.write(content)
            tmp_path = tmp.name

        res = process_resume(tmp_path, candidate_id)
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

        return {
            "status": "success",
            "candidate_id": candidate_id,
            "candidate_name": res.get("candidate_name", "Candidate"),
            "total_chunks": res.get("total_chunks", 0),
            "message": "Resume uploaded and indexed successfully",
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.post("/start")
async def start(
    request: StartInterviewRequest
):

    try:

        result = start_interview(
            candidate_id=request.candidate_id,
            target_role=request.target_role,
        )

        return {
            "candidate_id": request.candidate_id,
            "role": request.target_role,
            "question": result.get("current_question", ""),
            "question_number": result.get("question_number", 1),
            "difficulty": result.get("difficulty", "medium"),
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.post("/answer")
async def answer(
    request: AnswerRequest
):

    try:

        result = submit_answer(
            candidate_id=request.candidate_id,
            answer=request.answer,
        )

        return {
            "question_number": result.get("question_number", 1),
            "previous_score": result.get("overall_score", 0),
            "technical_score": result.get("technical_score", 0),
            "relevance_score": result.get("relevance_score", 0),
            "depth_score": result.get("depth_score", 0),
            "communication_score": result.get("communication_score", 0),
            "feedback": result.get("feedback", ""),
            "improvements": result.get("improvement_suggestions", []),
            "next_question": result.get("current_question", ""),
            "difficulty": result.get("difficulty", "medium"),
            "question_history": result.get("question_history", []),
            "answer_history": result.get("answer_history", []),
        }

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=str(e),
        )


@router.get("/session/{candidate_id}")
async def get_session(candidate_id: str):
    session = sessions.get(candidate_id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session