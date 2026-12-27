window.FACTS=[{"id":"urban","title":"UrbanTwin AI","url":"/urbantwin.html","names":["urbantwin ai","urbantwinai","urbantwin"],"terms":"urban traffic city nagpur sumo random forest lightgbm congestion maplibre geospatial simulation","answer":"UrbanTwin AI combines OpenStreetMap geometry, SUMO traffic replay and lagged traffic features. The repository’s current API candidate is a Random Forest model forecasting congestion five minutes ahead, with a persistence fallback for low-score night predictions. Its seed-2027 simulation evaluation reports 83.06% accuracy and 67.09% macro F1; that seed was inspected before the fallback policy was selected. The model has 56 features. The central Nagpur pilot dataset documents 2,789 buildings. Real-world forecasting accuracy is not established, and real-world traffic validation is pending.","kind":"featured"},{"id":"stock","title":"StockPredictAI","url":"/stockpredict.html","names":["stockpredict ai","stockpredictai","stockpredict"],"terms":"stock finance market lstm sentiment forecast streamlit stocks forecasting","answer":"StockPredictAI is a Streamlit financial research dashboard with historical charts, experimental LSTM forecasts, sentiment and portfolio tracking. The portfolio documents 15 modules, six trained LSTM models and 12 supported stocks. These forecasts do not guarantee returns.","kind":"featured"},{"id":"haqbol","title":"HaqBol","url":"/haqbol.html","names":["haqbol","haq bol"],"terms":"wage wages worker workers voice hindi marathi accessibility sqlite","answer":"HaqBol is a voice-first wage tracking prototype for daily-wage workers, with Hindi, Marathi and English language options, balance enquiries and PDF reports. Browser speech recognition or text fallback, user confirmation, FastAPI and SQLite support the workflow. The user must verify extracted amounts. Authentication is needed before handling real personal records publicly.","kind":"featured"},{"id":"filesure","title":"filesure-cin-checker","url":"#archive","names":["filesure","cin checker","filesure-cin-checker","llpin"],"terms":"cin llpin validation typescript client side corporate identification","answer":"filesure-cin-checker is a TypeScript web app for client-side CIN and LLPIN structural validation, built as an independent recruitment submission.","kind":"archive"},{"id":"employee-portal","title":"Employee Management Portal","url":"#archive","names":["employee management portal","employee-management-portal","employee portal"],"terms":"employee management java spring mvc hibernate jsp mysql backend","answer":"Employee Management Portal is a private Java full-stack project built with Spring MVC, Hibernate, JSP, and MySQL.","kind":"archive"},{"id":"weather","title":"Random Weather Forecast","url":"#archive","names":["random weather","random weather forecast","weather forecast random weather","weatherforecastrandomweather"],"terms":"random weather weatherforecast weatherforecasts","answer":"Random Weather Forecast is a beginner web development project built with HTML, CSS and JavaScript. It displays randomized, dynamically updated weather conditions without an external weather API. It is not a source of actual weather forecasts.","kind":"archive"},{"id":"bmi","title":"BMI Calculator","url":"#archive","names":["bmi calculator","bmi-calculator"],"terms":"bmi mass index calculator metric imperial","answer":"The BMI Calculator repository describes a responsive calculator that accepts metric and imperial units, computes body mass index and displays a BMI category. This is a project demonstration, not personalized medical advice.","kind":"archive"},{"id":"counter","title":"Counter App","url":"#archive","names":["counter app","counter-app"],"terms":"counter increment decrement reset","answer":"Counter App is an HTML, CSS and JavaScript browser utility with increment, decrement and reset controls, number-change animations and a responsive interface.","kind":"archive"},{"id":"skills","title":"Technical skills","url":"/recruiter.html#skills","names":["technical skills","skills","skill","tech stack"],"terms":"skills skill python java javascript sql react fastapi numpy pandas programming languages technology technologies nlp generative prompting prompt engineering sqlite mongodb excel","answer":"Python, Java, JavaScript, SQL, HTML, CSS, machine learning, NLP, generative AI, prompt engineering, NumPy, Pandas, data analysis, React, FastAPI, SQLite, MongoDB, Git, Power BI and Excel.","kind":"profile"},{"id":"education","title":"Education","url":"/recruiter.html#education","names":["education","kits","gbmm","bansilal katariya","high school","junior college","class x","class xii"],"terms":"education degree college school university btech student graduation graduate graduating schooling kits gbmm bansilal secondary","answer":"B.Tech in Information Technology, Kavi Kulguru Institute of Technology and Science (KITS), Ramtek, 2023–2027 (expected); Higher Secondary Education (Classes XI–XII), GBMM Junior College, 2021–2023; Secondary Education (Class X), Bansilal Katariya High School, 2020.","kind":"profile"},{"id":"experience","title":"Internship","url":"/recruiter.html#experience","names":["internship","internships","intern","experience","bootcoding","inamigos","in amigos","artificial intelligence intern"],"terms":"experience internship internships intern bootcoding inamigos employment ngo","answer":"Artificial Intelligence Intern, InAmigos Foundation (6–19 Dec 2026, remote): researched five AI tools and their practical uses, proposed AI solutions for education, traffic management and food waste, and explored responsible AI applications for NGO services. Created an AI-awareness poster on fact-checking before sharing AI answers. The proposed AI solutions were research concepts, not deployed systems. Web Development Intern, Bootcoding (Jan–Mar 2025): built an Amazon-inspired website using HTML, CSS and JavaScript.","kind":"profile"},{"id":"credentials","title":"Certifications","url":"/#credentials","names":["certifications","certification","certificates","certificate","google ai essentials","rocm certified associate","oci ai foundations"],"terms":"certificate certificates certifications certification certified credentials credential courses","answer":"The public résumé lists AMD ROCm Certified Associate (AMD AI Academy), Oracle Cloud Infrastructure AI Foundations Associate, Google AI Essentials, Google Prompting Essentials, Python Foundation (Infosys), and Introduction to Data Science (Cisco).","kind":"profile"},{"id":"leadership","title":"Leadership and achievements","url":"/#about","names":["leadership","achievements","school leader","best student award"],"terms":"leadership leader achievement achievements award awards","answer":"The public portfolio lists Vice School Leader and Best Student Award at Bansilal Katariya High School.","kind":"profile"},{"id":"resume","title":"Résumé","url":"/resume.pdf","names":["resume","résumé","cv"],"terms":"resume résumé cv download","answer":"The public résumé is available from the source link.","kind":"resource"},{"id":"contact","title":"Contact","url":"/#contact","names":["contact"],"terms":"contact email hire hiring interview reach","answer":"Use the portfolio contact section to contact Samyak directly.","kind":"resource"},{"id":"overview","title":"Project overview","url":"#work","names":["project overview","portfolio projects"],"terms":"projects project portfolio compare comparison","answer":"The featured projects address different problems: UrbanTwin AI focuses on simulated urban traffic, StockPredictAI on financial research, and HaqBol on accessible wage tracking. The project archive also links smaller public web applications. See individual case studies and public repository links for details.","kind":"resource"}];
/* Portfolio inventory audited against public GitHub README files and the
   existing public portfolio on 2026-12-16. Private source was not inspected.
   A README demo link is not a guarantee of availability. */
window.projectInventory = [
  {
    name: "UrbanTwinAI",
    description: "A Nagpur urban digital twin that combines geospatial visualization, SUMO simulation and five-minute road congestion forecasting. Forecasts are simulation-trained; real-world accuracy has not been established.",
    tags: ["React", "TypeScript", "FastAPI", "MapLibre", "SUMO", "scikit-learn"],
    repository: "https://github.com/samyak1hub/UrbanTwinAI",
    demo: "https://urbantwinai.samyakdhawale.me",
    category: "AI / ML",
    status: "Research prototype",
    relationship: "Owned project",
    featured: true,
    caseStudy: "/urbantwin.html",
    screenshot: "/urbantwin.webp",
    source: "https://github.com/samyak1hub/UrbanTwinAI/blob/main/README.md"
  },
  {
    name: "StockPredictAI",
    description: "A financial research application combining historical charts, experimental LSTM forecasts, news sentiment and portfolio tracking. Forecasts are experimental and are not financial advice.",
    tags: ["Python", "Streamlit", "LSTM", "NLP", "SQLite"],
    repository: "https://github.com/samyak1hub/StockPredictAI",
    category: "AI / ML",
    status: "Public case study; private source",
    relationship: "Owned project",
    featured: true,
    caseStudy: "/stockpredict.html",
    screenshot: "/stockpredict.webp",
    source: "https://github.com/samyak1hub/Samyak-Portfolio/blob/main/README.md"
  },
  {
    name: "HaqBol",
    description: "A voice-first wage-tracking prototype for daily-wage workers. Workers can capture or edit a draft wage entry, confirm it, review balances and generate a PDF summary. It supports Hindi, Marathi and English and uses deterministic parsing.",
    tags: ["FastAPI", "SQLite", "Web Speech API", "Docker"],
    repository: "https://github.com/samyak1hub/HaqBol",
    category: "Social impact",
    status: "Hackathon prototype",
    relationship: "Owned project",
    featured: true,
    caseStudy: "/haqbol.html",
    screenshot: "/haqbol.webp",
    source: "https://github.com/samyak1hub/HaqBol/blob/main/README.md"
  },
  {
    name: "filesure-cin-checker",
    description: "Client-side CIN and LLPIN structural validation tool built in TypeScript as an independent recruitment submission.",
    tags: ["TypeScript", "Frontend", "Validation"],
    repository: "https://github.com/samyak1hub/filesure-cin-checker",
    category: "Software engineering",
    status: "Public repository",
    relationship: "Owned project",
    featured: false,
    source: "https://github.com/samyak1hub/filesure-cin-checker"
  },
  {
    name: "Employee Management Portal",
    description: "Employee management portal built with Java, Spring MVC, Hibernate, JSP, and MySQL. Source is private; contact me for details.",
    tags: ["Java", "Spring MVC", "Hibernate", "JSP", "MySQL"],
    repository: "#contact",
    category: "Software engineering",
    status: "Private repository",
    relationship: "Owned project",
    featured: false,
    source: "#contact"
  },
  {
    name: "Random Weather",
    description: "A browser exercise that displays randomized weather conditions with dynamic updates. It uses no weather API and does not provide real forecasts.",
    tags: ["HTML", "CSS", "JavaScript"],
    repository: "https://github.com/samyak1hub/weatherforecastrandomweather",
    category: "Experiments",
    status: "Frontend exercise",
    relationship: "Owned repository",
    featured: false,
    source: "https://github.com/samyak1hub/weatherforecastrandomweather/blob/main/README.md"
  },
  {
    name: "Counter App",
    description: "A small browser app with increment, decrement and reset controls, responsive styling and animated number changes.",
    tags: ["HTML", "CSS", "JavaScript"],
    repository: "https://github.com/samyak1hub/counter-app",
    category: "Experiments",
    status: "Frontend exercise",
    relationship: "Owned repository",
    featured: false,
    source: "https://github.com/samyak1hub/counter-app/blob/main/README.md"
  },
  {
    name: "BMI Calculator",
    description: "A frontend practice repository for a body mass index calculator with metric and imperial inputs. The original page credits Abinandh MJ, so this is not presented as original work.",
    tags: ["HTML", "CSS", "JavaScript"],
    repository: "https://github.com/samyak1hub/BMI-calculator",
    category: "Experiments",
    status: "Adapted practice repository",
    relationship: "Source page credits Abinandh MJ",
    featured: false,
    source: "https://github.com/samyak1hub/BMI-calculator/blob/main/index.html"
  }
];


