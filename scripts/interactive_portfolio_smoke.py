"""Browser smoke tests for the GitHub Pages interactive portfolio."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "docs"
assert (ROOT / "resume.pdf").read_bytes() == (ROOT.parent / "public" / "resume.pdf").read_bytes(), "Public résumé copies are out of sync"
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
Thread(target=server.serve_forever, daemon=True).start()
url = f"http://127.0.0.1:{server.server_port}/"
try:
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url, wait_until="domcontentloaded")
        page.get_by_role("link", name="Skip introduction").wait_for()
        assert page.locator('.architecture-flow > li').count() == 5
        page.get_by_text('04 / PREDICT').click()
        assert page.locator('.architecture-flow details').nth(3).evaluate('el => el.open')
        assert page.get_by_text('The current API candidate predicts congestion five minutes ahead.', exact=False).is_visible()
        assert "83.06%" in page.locator("#space-kpis").inner_text()
        assert "night fallback" in page.locator("#space-kpis").inner_text()
        page.get_by_role("tab", name="Model", exact=True).click()
        page.wait_for_function("document.querySelector('#sky-feature-desc').textContent.includes('Random Forest')")
        page.get_by_role("button", name="UrbanTwin", exact=True).click()
        assert "Random Forest" in page.locator("#answer").inner_text()
        assert "real-world traffic validation is pending" in page.locator("#answer").inner_text()
        page.locator("#space-showcase").scroll_into_view_if_needed()
        page.get_by_role("button", name="Show StockPredict AI").click()
        page.wait_for_function("document.querySelector('#space-title').textContent === 'STOCKPREDICT'")
        page.get_by_role("button", name="Take one step").click()
        assert page.locator("#loss").inner_text() == "Loss: 5.76"
        page.get_by_text("View credentials as a simple list").click()
        assert page.get_by_text("ROCm Certified Associate — AMD AI Academy, Nov 2026").is_visible()
        page.get_by_role("button", name="Select Google AI Essentials").click()
        page.get_by_role("button", name="View credential details").click()
        assert page.locator("#credential-detail").evaluate("el => el.open")
        assert page.locator("#cert-verification").is_visible()
        assert "coursera.org/verify/" in page.locator("#cert-verification").get_attribute("href")
        page.get_by_role("button", name="Close credential details").click()
        page.get_by_role("button", name="Select Introduction to Data Science").click()
        page.get_by_role("button", name="View credential details").click()
        assert page.locator("#cert-verification").is_hidden()
        page.get_by_role("button", name="Close credential details").click()
        assert page.locator("#archive-grid a[href='#contact']").count() == 1
        assert page.locator("#repo-list a[href='#contact']").count() == 0
        inamigos = page.locator("#about .timeline article").filter(has=page.get_by_role("heading", name="InAmigos Foundation — AI Intern"))
        toggle = inamigos.get_by_role("button", name="What I contributed at InAmigos Foundation")
        toggle.focus()
        toggle.press("Enter")
        assert inamigos.locator("details").evaluate("el => el.open")
        assert inamigos.get_by_text("Created an AI fact-checking awareness poster", exact=False).is_visible()
        toggle.press("Enter")
        assert not inamigos.locator("details").evaluate("el => el.open")
        bootcoding = page.locator("#about .timeline article").filter(has=page.get_by_role("heading", name="Bootcoding — Web Development Intern"))
        bootcoding.get_by_role("button", name="What I contributed at Bootcoding").click()
        assert bootcoding.get_by_text("Implemented page layouts", exact=False).is_visible()
        assert not errors, errors
        mobile = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
        mobile.goto(url + "#profile-intro", wait_until="domcontentloaded")
        mobile.get_by_role("button", name="Open menu").click()
        mobile.get_by_role("link", name="Résumé", exact=True).last.wait_for(state="visible")
        assert mobile.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        mobile.get_by_role('button', name='Close menu').click()
        mobile.get_by_text('01 / INPUT').click()
        assert mobile.locator('.architecture-flow details').first.evaluate('el => el.open')
        assert mobile.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        mobile.get_by_role("button", name="What I contributed at InAmigos Foundation").click()
        assert mobile.get_by_text("Created an AI fact-checking awareness poster", exact=False).is_visible()
        assert mobile.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        # Exercise the normal-motion sticky track; the reduced-motion smoke
        # above intentionally cannot detect overlap during scroll transitions.
        for width, height in [(1440, 900), (390, 844)]:
            motion = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="no-preference")
            motion_errors = []
            motion.on("pageerror", lambda error: motion_errors.append(str(error)))
            motion.goto(url, wait_until="domcontentloaded")
            motion.wait_for_function("document.querySelector('main > .bits-expand-host') !== null")
            def scroll_track(progress):
                motion.evaluate("""p => {
                  const work = document.querySelector('#work');
                  const y = work.getBoundingClientRect().top + window.scrollY;
                  window.scrollTo({top: y + (work.offsetHeight - innerHeight) * p, behavior: 'instant'});
                }""", progress)
            for progress, title in [(0.05, 'URBANTWIN AI'), (0.5, 'STOCKPREDICT'), (0.95, 'HAQBOL'), (0.5, 'STOCKPREDICT'), (0.05, 'URBANTWIN AI')]:
                scroll_track(progress)
                motion.wait_for_function("expected => document.querySelector('#space-title').textContent === expected", arg=title)
                geometry = motion.evaluate("""() => {
                  const w = document.querySelector('#work').getBoundingClientRect();
                  const p = document.querySelector('.bits-expand-host').getBoundingClientRect();
                  const point = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
                  return {workBottom: w.bottom, previewTop: p.top,
                          obstructed: !!point?.closest('.bits-expand-host')};
                }""")
                assert geometry['previewTop'] >= geometry['workBottom'] - 1, geometry
                assert not geometry['obstructed'], geometry
            # Clicking a destination should not be overwritten by intermediate
            # scroll events while the browser animates to the selected planet.
            motion.locator('#space-showcase [data-step="2"]').click()
            motion.wait_for_function("document.querySelector('#space-title').textContent === 'HAQBOL'")
            motion.wait_for_timeout(2300)
            assert motion.locator('#space-title').inner_text() == 'HAQBOL'
            assert 'left' in motion.locator('.space-planet-node').first.evaluate("el => getComputedStyle(el).transitionProperty")
            assert not motion_errors, motion_errors
            motion.close()
        browser.close()
    print("Interactive portfolio desktop and mobile smoke checks passed")
finally:
    server.shutdown()

