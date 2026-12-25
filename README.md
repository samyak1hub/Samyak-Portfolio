# Samyak Dhawale — Engineering Portfolio

A personal engineering website featuring three real-world project case studies: **UrbanTwin AI**, **StockPredictAI**, and **HaqBol**. Built with FastAPI, lightweight HTML/CSS/JavaScript, and SQLite for contact enquiries.

## Quick start

```bash
python -m pip install -r requirements.txt
uvicorn app:app --reload
```

Visit [http://localhost:8000](http://localhost:8000). The API health endpoint is `/api/health`.

## Test

```bash
python -m pip install -r requirements.txt -r requirements-dev.txt
python -m unittest discover -s tests -v
```

## Production deployment

This repository includes a Dockerfile. Create a Render **Web Service** connected to this repository, choose Docker as the runtime, then deploy. The application listens on the `PORT` environment variable when provided by the hosting service.

For a production enquiry form, configure:

- `ADMIN_PASSWORD`: a long, randomly generated secret in your hosting environment. Never commit it.
- `PORTFOLIO_DB`: location of a persistent SQLite database, such as `/data/messages.db`. The current Docker image defaults to `/data/messages.db`.
- A **persistent disk** mounted at `/data` with a hosting plan that supports disks. Without this, stored enquiries can be lost across redeployments or restarts.

On hosting tiers that do not support persistent disks, **disable the contact form or use the visible email link** instead of relying on temporary SQLite storage. The app does **not** email messages.

The private `/api/admin/messages` endpoint requires HTTP Basic username `admin` and the configured `ADMIN_PASSWORD`; use it over HTTPS only. The app has in-process rate limiting and basic request validation, but it is not a substitute for production-grade spam controls, a trusted reverse-proxy configuration, monitoring, and security review.

Before publishing any revision, review `public/resume.pdf` for personal information and verify public career claims. The public copy uses the existing professional contact email and LinkedIn; do not include personal phone numbers, private offer letters, donor information or raw internship submissions.

## Architecture

- `public/index.html` — accessible single-page portfolio, project gallery and case studies.
- `public/*.webp` — actual project screenshots and the portfolio portrait.
- `app.py` — FastAPI app serving the site and contact, FAQ, health, GitHub and protected admin APIs.
- `tests/` — endpoint and asset regression tests.
- `.github/workflows/` — automated checks on pull requests and main branch pushes.

The project FAQ assistant is deterministic, **not generative AI**. Traffic model results are simulation-based, not real-world validated. Project screenshots reflect captured application states.

## Links

- [GitHub profile](https://github.com/samyak1hub)
- [LinkedIn](https://www.linkedin.com/in/samyak-dhawale-187523297/)
- [UrbanTwin AI](https://github.com/samyak1hub/UrbanTwinAI)
- [StockPredictAI](https://github.com/samyak1hub/StockPredictAI)
- [HaqBol](https://github.com/samyak1hub/HaqBol)


## Private administration
Set a strong unique ADMIN_PASSWORD environment variable in Render. Visit /admin over HTTPS and authenticate with username admin. Without the secret, access is disabled. The dashboard shows aggregate UTC page counts for the last 30 days, recent enquiries and on-demand health checks. Counts include bots and refreshes, honor DNT/GPC, and store no IP addresses or cookies in the analytics table. Free Render storage is ephemeral; this is not durable analytics or enquiry storage. Public contact form remains disabled. Do not commit secrets.


## V3.0 release candidate
Health endpoint reports version 3.0.0. Contact API is disabled unless ENABLE_CONTACT_STORAGE=1 is explicitly configured after durable storage is provisioned. Admin access requires a strong ADMIN_PASSWORD. CI validates local HTML links, assets and API regressions. CI also runs browser interaction smoke checks; full accessibility audits and measured real-device performance remain separate verification tasks. Free hosting can cold-start and does not guarantee persistent storage.


## Editorial portfolio redesign

The home page retains the three detailed case studies and adds an audited archive of other public work, including collaborative and adapted practice projects. Private source code is not exposed. The original FastAPI service, contact-storage safeguards, administration and analytics remain unchanged. `public/projects-data.js` contains curated public project descriptions; `public/data.js` provides deterministic answers in the browser with no API key or LLM. GitHub data continues to use `/api/github` with a public repository snapshot fallback. The redesigned pages use the existing portrait and real project screenshots, with responsive layouts and reduced-motion support. Run the existing unittest suite before merging.

## Recruiter assistant facts

The deterministic assistant uses `public/assistant-facts.json` as the canonical, public-only knowledge base. The server reads this file directly; the browser embeds a generated copy so it can answer without network or API access. After reviewing any fact changes against public evidence, regenerate the browser block:

```bash
python scripts/sync_assistant_facts.py
python scripts/sync_assistant_facts.py --check
python -m unittest discover -s tests -v
```

The test suite checks browser/server answer parity, approved public source links, and stale generated facts. Do not add private personal details or unverified claims.

## Homepage transfer performance

The homepage uses responsive WebP previews with explicit intrinsic dimensions, browser-selected `srcset` sizes and lazy loading below the fold. Full-resolution project screenshots remain available in the case studies and image viewer. The original portrait and résumé are unchanged. The GitHub repository request starts only as its section approaches the viewport (or immediately on browsers without IntersectionObserver); the existing verified snapshot fallback remains. The homepage assistant script is deferred.

Only content-hashed preview images are fresh-cacheable for one day. Other public profile assets must revalidate, and the downloadable résumé is served with `no-store`. Administrative routes retain their existing protections.

To regenerate preview variants when an original changes, install Pillow in a development environment and run `python scripts/generate_image_previews.py`. Commit the generated preview files and updated homepage references together; old unreferenced variants may be removed. No image-processing dependency is needed in production. Run the regression suite before release.

## Security controls

- The administration HTML template is outside the publicly mounted asset tree. Its two supported URLs and private data APIs still require HTTP Basic authentication and carry `no-store` and `noindex`. The template contains no private data.
- Registered POST actions and administration have bounded, independent, process-local rate limits. Unknown API paths cannot allocate limiter buckets; a saturated limiter rejects new buckets until expiry. Origin and declared-size checks return the same security headers as other responses.
- Public page Content Security Policies authorize only same-origin scripts plus hashes of the page's authored inline scripts; event-handler attributes are disallowed. The hashes are calculated once from local templates at startup and kept on conditional page responses. Inline styles remain allowed for compatibility with the existing layout.
- The GitHub repository refresh uses at most one upstream request at a time per process and backs off 60 seconds after an upstream failure, serving its reviewed fallback.

These are application-level mitigations, not distributed denial-of-service protection or a comprehensive security audit. Use a strong, unique administration secret, HTTPS, correctly configured trusted proxy headers, and durable storage before enabling contact messages. No credentials or contact-form settings are changed by these controls.

## Release and reliability checks

The GitHub Actions workflow runs on pull requests and branch pushes. Its three stages are:

1. Python and JavaScript regression suite, generated-fact consistency, and compilation checks.
2. Build the actual Dockerfile, start the image locally with an expected commit SHA, and run the HTTP release checks plus desktop/mobile Chromium interaction smoke checks. Browser installation is CI-only.
3. On main pushes, wait up to five minutes for Render's commit to match the checked-out SHA, then run the same HTTP checks against the public deployment. Render supplies the public `RENDER_GIT_COMMIT`; local/CI runs use `PORTFOLIO_RELEASE_SHA`. The health endpoint exposes only the validated 40-character commit or null, never other environment values, and is not cacheable.

The HTTP checker compares all public asset bytes (including the privacy-reviewed résumé), verifies cache and security policies, checks unauthenticated admin denial, checks assistant responses, and rechecks the deployed revision. Synthetic requests opt out of analytics. It rejects an older release rather than accepting an unrelated healthy deployment.

Manual usage after starting the actual app with `PORTFOLIO_RELEASE_SHA` equal to the expected commit:

```bash
python scripts/smoke_release.py --base-url http://127.0.0.1:8000 --commit "$PORTFOLIO_RELEASE_SHA"
python -m pip install playwright==1.62.0
python -m playwright install chromium
python scripts/browser_smoke.py
```

CI reports failures but does not alter Render settings, trigger a deploy, publish artifacts, roll back a release, or configure branch protection. Render's existing auto-deploy remains independent; make the pre-merge checks required through repository branch protection if stronger release enforcement is desired. The smoke tests do not establish full accessibility compliance, security certification, or guaranteed uptime.

### Beyond the Code hero (review branch)

The existing cinematic sunset scene is carried forward from the
`beyond-the-code-theme` branch onto current main, without replacing the
updated portfolio content, recruiter assistant, résumé, or security controls.
The [Charles Hero Effects skill](https://github.com/LemonFace0309/charles-skills/tree/main/skills/drops/charles-hero-effects)
provides the inspiration for the cumulative reveal (clouds, depth, god rays).
Its repository is MIT licensed. This implementation is original CSS and
vanilla JavaScript for the existing illustration: no third-party shaders,
Canvas UI code, depth model, external images, package installs, or remote
requests. Layer parallax is not a per-pixel photographic depth-map warp.
The source skill notes that Canvas UI has a Commons Clause restriction and
Depth Anything V2 Base/Large are non-commercial; neither is used here.

The three reveals complete in 3.6 seconds, then stop. Pointer movement on a
fine pointer moves only the mountain layers; touch uses the one-time reveal.
Reduced-motion users see the static final scene. The existing light/dark
switch continues to control the surrounding interface.

Preview locally with `python -m uvicorn app:app --port 8000`, then visit
`http://127.0.0.1:8000/`. The full unit suite and `scripts/browser_smoke.py`
are the regression checks; the latter includes desktop and mobile hero
checks. No deployment is required for review.
## Interactive portfolio on GitHub Pages

The `docs/` directory contains the full interactive portfolio, including local animation assets, the HD caravan footer, and the cinematic journal interlude. GitHub Pages can publish it directly from `main` / `/docs` without a build step. The original FastAPI application and its case-study pages remain in `public/` and are still deployed separately on Render.
