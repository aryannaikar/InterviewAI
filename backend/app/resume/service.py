from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.llm.model import llm
from app.resume.loader import extract_text_from_pdf
from app.resume.vectorstore import create_vectorstore


def _extract_name_from_text(resume_text: str) -> str:
    """
    Ask the LLM to find the candidate's full name at the top of the resume.
    Returns 'Candidate' as a safe fallback if extraction fails.
    """
    snippet = resume_text[:3000]  # top of resume is sufficient

    prompt = f"""You are a resume parser.
Read the text below and return ONLY the candidate's full name, nothing else.
Do not include any explanation, punctuation, or extra words.

RESUME (first section):
{snippet}

Full name:"""

    try:
        response = llm.invoke(prompt)
        name = response.content.strip().split("\n")[0].strip()
        # Sanity check: reject if too long or contains forbidden chars
        if name and len(name) <= 60 and all(c.isalpha() or c in (" ", "-", ".") for c in name):
            return name
    except Exception:
        pass

    return "Candidate"


def process_resume(
    file_path: str,
    candidate_id: str
):

    # 1. Extract text
    text = extract_text_from_pdf(file_path)

    # 2. Extract candidate name via LLM
    candidate_name = _extract_name_from_text(text)

    # 3. Split into chunks
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150,
    )

    chunks = splitter.split_text(text)

    # 4. Convert chunks into Documents
    documents = []

    for index, chunk in enumerate(chunks):

        documents.append(
            Document(
                page_content=chunk,
                metadata={
                    "candidate_id": candidate_id,
                    "source": "resume",
                    "chunk_id": index,
                }
            )
        )

    # 5. Store embeddings in Chroma
    vectorstore = create_vectorstore(
        documents,
        collection_name=f"resume_{candidate_id}"
    )

    return {
        "candidate_id": candidate_id,
        "candidate_name": candidate_name,
        "total_characters": len(text),
        "total_chunks": len(chunks),
        "vectorstore": vectorstore,
    }