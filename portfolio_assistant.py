"""Local, deterministic retrieval over public portfolio facts; no external model."""
import re
DOCUMENTS = [["UrbanTwin AI","/urbantwin.html","urbantwin urban traffic city nagpur sumo lightgbm congestion maplibre geospatial","UrbanTwin AI combines OpenStreetMap building footprints, SUMO traffic replay and lagged traffic features with LightGBM to predict congestion five minutes ahead. FastAPI and React serve the interactive city interface. The portfolio documents 2,789 building footprints and 56 model features. Real-world traffic validation is pending."],["StockPredictAI","/stockpredict.html","stockpredictai stock finance market lstm sentiment forecast streamlit","StockPredictAI is a Streamlit financial research dashboard with historical charts, experimental LSTM forecasts, sentiment and portfolio tracking. The portfolio documents 15 modules, six trained LSTM models and 12 supported stocks. Predictions do not guarantee returns."],["HaqBol","/haqbol.html","haqbol haq wage worker voice hindi accessibility sqlite","HaqBol is a voice-first wage tracking prototype for daily-wage workers, with Hindi support, balance enquiries and reports. The architecture includes voice or text input, confirmation, FastAPI and SQLite. Authentication is needed before handling real personal records publicly."],["Technical skills","/recruiter.html","skills skill python java javascript sql react fastapi numpy pandas programming languages technology","The recruiter overview lists Python, Java, JavaScript, SQL, React, FastAPI, NumPy, Pandas and machine learning."],["Education","/recruiter.html","education degree college university btech student graduation kits","The recruiter overview lists B.Tech Information Technology at KITS, Ramtek, 2023–2027."],["Internship","/recruiter.html","experience internship intern bootcoding employment","The recruiter overview lists a web development internship at Bootcoding, January–March 2025."],["Résumé","/resume.pdf","resume résumé cv download","The public résumé is available using the source link."],["Contact","/#contact","contact email hire hiring interview reach","Use the portfolio contact section to contact Samyak directly."],["Project overview","/recruiter.html","projects project portfolio work compare comparison","The three featured projects address different problems: UrbanTwin AI focuses on simulated urban traffic, StockPredictAI on financial research, and HaqBol on accessible wage tracking. See the individual case studies for implementation details."]]
PROJECTS = DOCUMENTS[:3]
def answer_question(question):
    tokens = set(re.findall(r"[\w]+", question.lower()))
    ranked = sorted(((len(tokens & set(doc[2].split())), i, doc) for i, doc in enumerate(DOCUMENTS)), key=lambda x: (-x[0], x[1]))
    selected = [doc for score, _, doc in ranked if score > 0]
    if tokens & {"compare", "comparison", "versus", "vs"}:
        matches = [doc for doc in selected if doc in PROJECTS]
        selected = matches if len(matches) >= 2 else PROJECTS
    elif not selected and tokens & {"architecture", "model", "limitations"}:
        selected = []
    elif selected:
        selected = selected[:2] if tokens & {"and", "both"} else selected[:1]
    if not selected:
        return {"answer": "I could not find a supported answer in the public portfolio. Try naming a project, or contact Samyak directly.", "sources": [], "mode": "local_retrieval"}
    return {"answer": "\\n\\n".join(doc[3] for doc in selected).replace("\\n", "\n"), "sources": [{"title": doc[0], "url": doc[1]} for doc in selected], "mode": "local_retrieval"}
