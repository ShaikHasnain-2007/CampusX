"""
CampusX - Engineering Copilot with 3-AI Consensus Engine
HackSRM Vibecraft Hackathon - Vercel Deployment
"""

import os
from pathlib import Path

# Load .env from root for local development (Vercel uses env vars from Dashboard in production)
try:
    from dotenv import load_dotenv
    root_env = Path(__file__).resolve().parent.parent / ".env"
    load_dotenv(dotenv_path=root_env)
except ImportError:
    pass

import json
import re
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import google.generativeai as genai
from groq import Groq
from mistralai import Mistral

app = FastAPI(title="CampusX API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    query: str


class QueryResponse(BaseModel):
    researcher: str
    skeptic_audit: str
    verified_answer: str
    mermaid_diagram: Optional[str] = None
    error: Optional[str] = None


# SRM AP Engineering keywords for context
SRM_ENGINEERING_CONTEXT = """
SRM AP (SRM Institute of Science and Technology, Andhra Pradesh) engineering context:
- Curriculum aligned with AICTE/UGC guidelines
- Focus on practical, industry-relevant skills
- Integration of emerging technologies (AI, IoT, Cloud)
- Project-based learning and hackathons
- Research-oriented approach
"""


def get_gemini_response(query: str) -> str:
    """Agent 1 - Researcher: Initial technical response using Gemini 1.5 Flash."""
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise ValueError("GEMINI_API_KEY not set")
    
    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    
    prompt = f"""{SRM_ENGINEERING_CONTEXT}

You are a technical researcher. Provide a comprehensive, accurate technical response to this engineering/development query.
Be thorough and cite best practices.

Query: {query}"""
    
    response = model.generate_content(prompt)
    return response.text


def get_groq_skeptic_audit(researcher_response: str, query: str) -> str:
    """Agent 2 - Skeptic: Find 3 logic flaws or missing SRM AP engineering keywords using Groq Llama 3.3 70B."""
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise ValueError("GROQ_API_KEY not set")
    
    client = Groq(api_key=api_key)
    
    prompt = f"""{SRM_ENGINEERING_CONTEXT}

You are a critical skeptic and technical auditor. Review the following researcher response and identify exactly 3 issues:
- Logic flaws, inaccuracies, or gaps in reasoning
- Missing SRM AP engineering context or industry-relevant considerations
- Best practices or edge cases not addressed

Original query: {query}

Researcher's response:
{researcher_response}

Format your audit as a numbered list of exactly 3 specific issues with brief explanations. Be constructive."""

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3,
        max_tokens=1024,
    )
    return response.choices[0].message.content


def get_mistral_judge(
    researcher_response: str,
    skeptic_audit: str,
    query: str
) -> tuple[str, Optional[str]]:
    """Agent 3 - Judge: Resolve debate, merge into 10/10 response, generate Mermaid diagram."""
    api_key = os.getenv("MISTRAL_API_KEY")
    if not api_key:
        raise ValueError("MISTRAL_API_KEY not set")
    
    client = Mistral(api_key=api_key)
    
    prompt = f"""{SRM_ENGINEERING_CONTEXT}

You are the Judge. Synthesize the Researcher's response and the Skeptic's audit into a single, polished, production-ready answer.

Original query: {query}

RESEARCHER'S RESPONSE:
{researcher_response}

SKEPTIC'S AUDIT (3 issues found):
{skeptic_audit}

Your tasks:
1. Resolve each issue raised by the Skeptic by improving the content
2. Merge everything into a final "10/10" quality response - comprehensive, accurate, SRM AP engineering-aligned
3. Generate a Mermaid.js diagram that visualizes the key concepts, flow, or architecture. Use a code block:

```mermaid
flowchart TD
    A[Start] --> B[Process]
    ...
```

Respond in this exact JSON format (no other text):
{{"verified_answer": "Your full final answer as markdown...", "mermaid_diagram": "The mermaid code only (flowchart/graph/sequenceDiagram etc)"}}"""

    response = client.chat.complete(
        model="mistral-small-latest",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.2,
        max_tokens=4096,
    )
    content = response.choices[0].message.content
    
    # Extract JSON from response (handle markdown code blocks)
    try:
        json_match = re.search(r"\{[\s\S]*\}", content)
        if json_match:
            data = json.loads(json_match.group())
            verified = data.get("verified_answer", content)
            mermaid = data.get("mermaid_diagram")
            # Clean mermaid code (remove ```mermaid wrapper if present)
            if mermaid:
                mermaid = re.sub(r"^```(?:mermaid)?\s*", "", mermaid)
                mermaid = re.sub(r"\s*```\s*$", "", mermaid).strip()
            return verified, mermaid
    except json.JSONDecodeError:
        pass
    
    return content, None


@app.post("/api/query", response_model=QueryResponse)
def handle_query(req: QueryRequest) -> QueryResponse:
    """Process query through 3-AI consensus engine."""
    try:
        # Agent 1: Researcher
        researcher_response = get_gemini_response(req.query)
        
        # Agent 2: Skeptic
        skeptic_audit = get_groq_skeptic_audit(researcher_response, req.query)
        
        # Agent 3: Judge
        verified_answer, mermaid_diagram = get_mistral_judge(
            researcher_response, skeptic_audit, req.query
        )
        
        return QueryResponse(
            researcher=researcher_response,
            skeptic_audit=skeptic_audit,
            verified_answer=verified_answer,
            mermaid_diagram=mermaid_diagram,
        )
    except Exception as e:
        return QueryResponse(
            researcher="",
            skeptic_audit="",
            verified_answer="",
            mermaid_diagram=None,
            error=str(e),
        )
