from typing import Dict, Any

from app.llm.model import llm


def extract_candidate_profile(
    resume_text: str
) -> Dict[str, Any]:

    prompt = f"""
You are an expert resume analyzer.

Analyze the following resume and create a structured
candidate profile.

RESUME:
{resume_text}

Extract:

1. Candidate name
2. Education
3. Technical skills
4. Programming languages
5. Frameworks and libraries
6. AI/ML skills
7. Projects
8. Work experience
9. Certifications
10. Key strengths
11. Potential weak areas

Return the result as JSON.

Do not invent information that is not present
in the resume.
"""

    response = llm.invoke(prompt)

    return {
        "raw_profile": response.content
    }