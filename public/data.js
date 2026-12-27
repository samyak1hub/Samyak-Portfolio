/*
 * Portfolio-only, deterministic retrieval. This is intentionally a small,
 * inspectable set of public facts, not a generative AI assistant.
 */
(() => {
  'use strict';

  // BEGIN GENERATED PORTFOLIO FACTS
  const documents = [
    {
      "id": "urban",
      "title": "UrbanTwin AI",
      "url": "/urbantwin.html",
      "names": [
        "urbantwin ai",
        "urbantwinai",
        "urbantwin"
      ],
      "terms": "urban traffic city nagpur sumo random forest lightgbm congestion maplibre geospatial simulation",
      "answer": "UrbanTwin AI combines OpenStreetMap geometry, SUMO traffic replay and lagged traffic features. The repository’s current API candidate is a Random Forest model forecasting congestion five minutes ahead, with a persistence fallback for low-score night predictions. Its seed-2027 simulation evaluation reports 83.06% accuracy and 67.09% macro F1; that seed was inspected before the fallback policy was selected. The model has 56 features. The central Nagpur pilot dataset documents 2,789 buildings. Real-world forecasting accuracy is not established, and real-world traffic validation is pending.",
      "kind": "featured"
    },
    {
      "id": "stock",
      "title": "StockPredictAI",
      "url": "/stockpredict.html",
      "names": [
        "stockpredict ai",
        "stockpredictai",
        "stockpredict"
      ],
      "terms": "stock finance market lstm sentiment forecast streamlit stocks forecasting",
      "answer": "StockPredictAI is a Streamlit financial research dashboard with historical charts, experimental LSTM forecasts, sentiment and portfolio tracking. The portfolio documents 15 modules, six trained LSTM models and 12 supported stocks. These forecasts do not guarantee returns.",
      "kind": "featured"
    },
    {
      "id": "haqbol",
      "title": "HaqBol",
      "url": "/haqbol.html",
      "names": [
        "haqbol",
        "haq bol"
      ],
      "terms": "wage wages worker workers voice hindi marathi accessibility sqlite",
      "answer": "HaqBol is a voice-first wage tracking prototype for daily-wage workers, with Hindi, Marathi and English language options, balance enquiries and PDF reports. Browser speech recognition or text fallback, user confirmation, FastAPI and SQLite support the workflow. The user must verify extracted amounts. Authentication is needed before handling real personal records publicly.",
      "kind": "featured"
    },
    {
      "id": "weather",
      "title": "Random Weather Forecast",
      "url": "/#project-archive",
      "names": [
        "random weather",
        "random weather forecast",
        "weather forecast random weather",
        "weatherforecastrandomweather"
      ],
      "terms": "random weather weatherforecast weatherforecasts",
      "answer": "Random Weather Forecast is a beginner web development project built with HTML, CSS and JavaScript. It displays randomized, dynamically updated weather conditions without an external weather API. It is not a source of actual weather forecasts.",
      "kind": "archive"
    },
    {
      "id": "bmi",
      "title": "BMI Calculator",
      "url": "/#project-archive",
      "names": [
        "bmi calculator",
        "bmi-calculator"
      ],
      "terms": "bmi mass index calculator metric imperial",
      "answer": "The BMI Calculator repository describes a responsive calculator that accepts metric and imperial units, computes body mass index and displays a BMI category. This is a project demonstration, not personalized medical advice.",
      "kind": "archive"
    },
    {
      "id": "counter",
      "title": "Counter App",
      "url": "/#project-archive",
      "names": [
        "counter app",
        "counter-app"
      ],
      "terms": "counter increment decrement reset",
      "answer": "Counter App is an HTML, CSS and JavaScript browser utility with increment, decrement and reset controls, number-change animations and a responsive interface.",
      "kind": "archive"
    },
    {
      "id": "codeguard",
      "title": "CodeGuardAI",
      "url": "/#project-archive",
      "names": [
        "codeguardai",
        "codeguard ai",
        "codeguard"
      ],
      "terms": "codeguard codeguardai developer intelligence security",
      "answer": "CodeGuardAI is a collaborative developer intelligence project using React, TypeScript and FastAPI. The repository is owned by Bhumika Rupwani; Samyak is a contributor.",
      "kind": "archive"
    },
    {
      "id": "samportfolio",
      "title": "Samyak Portfolio",
      "url": "/#project-archive",
      "names": [
        "samyak portfolio",
        "samyak-portfolio"
      ],
      "terms": "website portfolio redesign",
      "answer": "Samyak Portfolio is an engineering website built with HTML, CSS, JavaScript, FastAPI and SQLite. It includes project case studies, recruiter resources, technical writing and a deterministic FAQ assistant.",
      "kind": "archive"
    },
    {
      "id": "skills",
      "title": "Technical skills",
      "url": "/recruiter.html#skills",
      "names": [
        "technical skills"
      ],
      "terms": "skills skill python java javascript sql react fastapi numpy pandas programming languages technology technologies nlp generative prompting prompt engineering sqlite mongodb excel",
      "answer": "Python, Java, JavaScript, SQL, HTML, CSS, machine learning, NLP, generative AI, prompt engineering, NumPy, Pandas, data analysis, React, FastAPI, SQLite, MongoDB, Git, Power BI and Excel.",
      "kind": "profile"
    },
    {
      "id": "education",
      "title": "Education",
      "url": "/recruiter.html#education",
      "names": [
        "education",
        "kits",
        "gbmm",
        "bansilal katariya",
        "high school",
        "junior college",
        "class x",
        "class xii"
      ],
      "terms": "education degree college school university btech student graduation graduate graduating schooling kits gbmm bansilal secondary",
      "answer": "B.Tech in Information Technology, Kavi Kulguru Institute of Technology and Science (KITS), Ramtek, 2023–2027 (expected); Higher Secondary Education (Classes XI–XII), GBMM Junior College, 2021–2023; Secondary Education (Class X), Bansilal Katariya High School, 2020.",
      "kind": "profile"
    },
    {
      "id": "experience",
      "title": "Internship",
      "url": "/recruiter.html#experience",
      "names": [
        "internship",
        "internships",
        "intern",
        "experience",
        "bootcoding",
        "inamigos",
        "in amigos",
        "artificial intelligence intern"
      ],
      "terms": "experience internship internships intern bootcoding inamigos employment ngo",
      "answer": "Artificial Intelligence Intern, InAmigos Foundation (6–19 Dec 2026, remote): researched five AI tools and their practical uses, proposed AI solutions for education, traffic management and food waste, and explored responsible AI applications for NGO services. Created an AI-awareness poster on fact-checking before sharing AI answers. The proposed AI solutions were research concepts, not deployed systems. Web Development Intern, Bootcoding (Jan–Mar 2025): built an Amazon-inspired website using HTML, CSS and JavaScript.",
      "kind": "profile"
    },
    {
      "id": "credentials",
      "title": "Certifications",
      "url": "/#credentials",
      "names": [
        "certifications",
        "certification",
        "certificates",
        "certificate",
        "google ai essentials",
        "rocm certified associate",
        "oci ai foundations"
      ],
      "terms": "certificate certificates certifications certification certified credentials credential courses",
      "answer": "The public résumé lists AMD ROCm Certified Associate (AMD AI Academy), Oracle Cloud Infrastructure AI Foundations Associate, Google AI Essentials, Google Prompting Essentials, Python Foundation (Infosys), and Introduction to Data Science (Cisco).",
      "kind": "profile"
    },
    {
      "id": "leadership",
      "title": "Leadership and achievements",
      "url": "/#about",
      "names": [
        "leadership",
        "achievements",
        "school leader",
        "best student award"
      ],
      "terms": "leadership leader achievement achievements award awards",
      "answer": "The public portfolio lists Vice School Leader and Best Student Award at Bansilal Katariya High School.",
      "kind": "profile"
    },
    {
      "id": "resume",
      "title": "Résumé",
      "url": "/resume.pdf",
      "names": [
        "resume",
        "résumé",
        "cv"
      ],
      "terms": "resume résumé cv download",
      "answer": "The public résumé is available from the source link.",
      "kind": "resource"
    },
    {
      "id": "contact",
      "title": "Contact",
      "url": "/#contact",
      "names": [
        "contact"
      ],
      "terms": "contact email hire hiring interview reach",
      "answer": "Use the portfolio contact section to contact Samyak directly.",
      "kind": "resource"
    },
    {
      "id": "overview",
      "title": "Project overview",
      "url": "/#projects",
      "names": [
        "project overview",
        "portfolio projects"
      ],
      "terms": "projects project portfolio compare comparison",
      "answer": "The featured projects address different problems: UrbanTwin AI focuses on simulated urban traffic, StockPredictAI on financial research, and HaqBol on accessible wage tracking. The project archive also links smaller public web applications. See individual case studies and public repository links for details.",
      "kind": "resource"
    }
  ];
  // END GENERATED PORTFOLIO FACTS

  const featured = documents.filter(doc => doc.kind === "featured");
  const projects = documents.filter(doc => doc.kind === "featured" || doc.kind === "archive");
  const fallback = 'I could not find a supported answer in the public portfolio. Try naming a project, or contact Samyak directly.';
  const tokenize = value => (value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []);
  const containsPhrase = (normalized, phrase) => normalized.includes(' ' + tokenize(phrase).join(' ') + ' ');
  const sourceFor = ({ title, url }) => ({ title, url });
  function result(selected) {
    return {
      answer: selected.length ? selected.map(doc => doc.answer).join('\n\n') : fallback,
      sources: selected.map(sourceFor),
      mode: 'local_retrieval'
    };
  }

  window.answerPortfolio = function answerPortfolio(question) {
    if (typeof question !== 'string' || !question.trim() || question.length > 500) {
      return result([]);
    }
    const tokens = new Set(tokenize(question));
    const normalized = ' ' + tokenize(question).join(' ') + ' ';
    const named = documents.filter(doc => doc.names.some(phrase => containsPhrase(normalized, phrase)));
    const ranked = documents
      .map((doc, index) => ({
        doc, index,
        score: [...new Set(doc.terms.split(' '))].filter(term => tokens.has(term)).length
      }))
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score || a.index - b.index)
      .map(item => item.doc);
    const compare = ['compare', 'comparison', 'versus', 'vs'].some(term => tokens.has(term));
    const multiple = ['and', 'both', 'all'].some(term => tokens.has(term));

    if (compare) {
      const profile = named.filter(doc => doc.kind === 'profile');
      if (profile.length && !named.some(doc => projects.includes(doc))) return result(profile);
      const explicit = named.filter(doc => projects.includes(doc));
      if (explicit.length >= 2) return result(explicit);
      const projectComparison = tokens.has('project') || tokens.has('projects') || tokens.has('portfolio');
      if (projectComparison) return result(featured);
      if (explicit.length === 1) return result(explicit);
      return result([]);
    }
    if (named.length) return result(named.slice(0, multiple ? 4 : 2));
    if (tokens.has('weather') && !['project','projects','app','portfolio','random','exercise'].some(term => tokens.has(term))) return result([]);
    return result(ranked.slice(0, multiple ? 2 : 1));
  };
})();

