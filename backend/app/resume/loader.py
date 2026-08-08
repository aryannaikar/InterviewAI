from pathlib import Path

from pypdf import PdfReader


def extract_text_from_pdf(file_path: str) -> str:
    """
    Extract text from a PDF resume.
    """

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(
            f"Resume not found: {file_path}"
        )

    if path.suffix.lower() != ".pdf":
        raise ValueError(
            "Only PDF resumes are currently supported."
        )

    reader = PdfReader(str(path))

    pages = []

    for page in reader.pages:
        text = page.extract_text() or ""
        pages.append(text)

    full_text = "\n".join(pages).strip()

    if not full_text:
        raise ValueError(
            "Could not extract text from the resume."
        )

    return full_text