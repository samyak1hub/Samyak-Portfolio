from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser = p.chromium.launch()
    for width,height in [(1440,900),(390,844)]:
        page = browser.new_page(viewport={"width":width,"height":height})
        page.goto("http://127.0.0.1:8000/",wait_until="domcontentloaded")
        assert page.locator("h1").is_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 2"), "Homepage horizontal overflow"
        page.locator("#search-open").click()
        page.locator("#search-query").fill("UrbanTwin")
        assert page.locator("#search-results a").first.is_visible()
        page.locator("#search-close").click()
        page.locator("#theme").click()
        for path in ("urbantwin","stockpredict","haqbol"):
            page.goto("http://127.0.0.1:8000/"+path+".html")
            node=page.locator("[data-node]").nth(1)
            node.click()
            assert node.get_attribute("aria-pressed")=="true"
            assert page.locator("#explanation").inner_text().strip()
        page.close()
    browser.close()
