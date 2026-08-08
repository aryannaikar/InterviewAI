from app.llm.model import llm
from app.resume.vectorstore import get_vectorstore


def ask_resume(
    candidate_id: str,
    question: str
):

    vectorstore = get_vectorstore(
        collection_name=f"resume_{candidate_id}"
    )

    documents = vectorstore.similarity_search(
        question,
        k=4,
    )

    context = "\n\n".join(
        document.page_content
        for document in documents
    )

    prompt = f"""
You are analyzing a candidate's resume.

Use ONLY the provided resume context.

RESUME CONTEXT:
{context}

QUESTION:
{question}

Answer based on the resume.
If the information is not present,
say that it is not mentioned in the resume.
"""

    response = llm.invoke(prompt)

    return response.content