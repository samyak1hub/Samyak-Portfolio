"""Deterministic retrieval from the same public corpus as the offline browser."""
import json
from pathlib import Path
import re

DOCUMENTS = json.loads((Path(__file__).resolve().parent / "public" / "assistant-facts.json").read_text(encoding="utf-8"))
FEATURED = [doc for doc in DOCUMENTS if doc["kind"] == "featured"]
PROJECTS = [doc for doc in DOCUMENTS if doc["kind"] in {"featured", "archive"}]
FALLBACK = "I could not find a supported answer in the public portfolio. Try naming a project, or contact Samyak directly."

def tokenize(value):
    """Match the browser's Unicode letter/number tokenization (without underscore)."""
    return re.findall(r"[^\W_]+", value.lower())

def result(selected):
    return {
        "answer": "\n\n".join(doc["answer"] for doc in selected) if selected else FALLBACK,
        "sources": [{"title": doc["title"], "url": doc["url"]} for doc in selected],
        "mode": "local_retrieval",
    }

def answer_question(question):
    # The browser counts UTF-16 code units for its 500-character input limit.
    if (not isinstance(question, str) or not question.strip()
            or len(question.encode("utf-16-le", errors="surrogatepass")) // 2 > 500):
        return result([])
    words = tokenize(question)
    tokens = set(words)
    normalized = " " + " ".join(words) + " "
    named = [
        doc for doc in DOCUMENTS
        if any(" " + " ".join(tokenize(phrase)) + " " in normalized for phrase in doc["names"])
    ]
    scored = [
        (len(tokens.intersection(doc["terms"].split())), index, doc)
        for index, doc in enumerate(DOCUMENTS)
    ]
    ranked = [doc for score, _, doc in sorted(scored, key=lambda item: (-item[0], item[1])) if score > 0]
    compare = bool(tokens & {"compare", "comparison", "versus", "vs"})
    multiple = bool(tokens & {"and", "both", "all"})

    if compare:
        profile = [doc for doc in named if doc["kind"] == "profile"]
        explicit = [doc for doc in named if doc in PROJECTS]
        if profile and not explicit:
            return result(profile)
        if len(explicit) >= 2:
            return result(explicit)
        if tokens & {"project", "projects", "portfolio"}:
            return result(FEATURED)
        if len(explicit) == 1:
            return result(explicit)
        return result([])
    if named:
        return result(named[:4 if multiple else 2])
    if "weather" in tokens and not tokens & {"project", "projects", "app", "portfolio", "random", "exercise"}:
        return result([])
    return result(ranked[:2 if multiple else 1])
