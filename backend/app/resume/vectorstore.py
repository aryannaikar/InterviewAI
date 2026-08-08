from pathlib import Path

from langchain_chroma import Chroma
from langchain_core.documents import Document

from app.resume.embeddings import embeddings


BASE_DIR = Path(__file__).resolve().parents[2]

CHROMA_DIR = BASE_DIR / "data" / "chroma"

CHROMA_DIR.mkdir(
    parents=True,
    exist_ok=True
)


def delete_vectorstore(
    collection_name: str = "resume"
):
    """
    Delete all documents in the given Chroma collection.
    Called automatically before a new resume is indexed so
    stale data from a previous upload never bleeds through.
    """
    try:
        vs = Chroma(
            collection_name=collection_name,
            embedding_function=embeddings,
            persist_directory=str(CHROMA_DIR),
        )
        vs.delete_collection()
    except Exception:
        # Collection may not exist yet on first upload — that's fine.
        pass


def create_vectorstore(
    documents: list[Document],
    collection_name: str = "resume"
):
    # Wipe any previously stored resume chunks for this candidate.
    delete_vectorstore(collection_name)

    vectorstore = Chroma(
        collection_name=collection_name,
        embedding_function=embeddings,
        persist_directory=str(CHROMA_DIR),
    )

    vectorstore.add_documents(documents)

    return vectorstore


def get_vectorstore(
    collection_name: str = "resume"
):

    return Chroma(
        collection_name=collection_name,
        embedding_function=embeddings,
        persist_directory=str(CHROMA_DIR),
    )