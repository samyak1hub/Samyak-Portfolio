"""Headless Chromium release checks for real public-page interactions."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

PUBLIC = Path(__file__).resolve().parents[1] / "public"


def check_viewport(browser, base_url, width, height, dpr):
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=dpr,
                                  reduced_motion="reduce", extra_http_headers={"DNT": "1", "Sec-GPC": "1"})
    page = context.new_page()
    page.set_default_timeout(10000)
    errors = []
    github_requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def console(message):
        if message.type == "error" and ("Content Security Policy" in message.text or "Refused to execute" in message.text):
            errors.append(message.text)

    def github(route):
        github_requests.append(route.request.url)
        route.fulfill(status=200, json=json.loads((PUBLIC / "github-snapshot.json").read_text()))

    page.on("console", console)
    page.route("**/api/github", github)
    try:
        page.goto(base_url, wait_until="load")
        expect(page.locator("h1")).to_contain_text("Samyak Dhawale")
        expect(page.locator("#theme")).to_have_attribute("aria-pressed", "true")
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "homepage horizontal overflow"
        assert page.locator(".portrait").evaluate("(img) => img.complete && img.naturalWidth > 0"), "portrait failed to load"
        assert not github_requests, "GitHub fetched before its section approached viewport"

        page.locator("#theme").click()
        expect(page.locator("#theme")).to_have_attribute("aria-pressed", "false")
        page.reload(wait_until="load")
        expect(page.locator("#theme")).to_have_attribute("aria-pressed", "false")

        page.locator("#search-open").click()
        expect(page.locator("#search-dialog")).to_be_visible()
        page.locator("#search-query").fill("InAmigos")
        result = page.locator("#search-results a").filter(has_text="InAmigos Foundation")
        expect(result).to_have_count(1)
        result.click()
        expect(page.locator("#search-dialog")).not_to_be_visible()

        page.locator('[data-filter="gis"]').click()
        expect(page.locator(".project[hidden]")).to_have_count(2)
        expect(page.locator(".project[hidden]").first).not_to_be_visible()
        page.locator('[data-filter="all"]').click()
        expect(page.locator(".project[hidden]")).to_have_count(0)
        page.locator('.project[data-category*="gis"] .case-media').click()
        expect(page.locator("#viewer")).to_be_visible()
        assert page.locator("#viewer img").get_attribute("src").endswith("/urbantwin.webp")
        page.locator("#close-viewer").click()
        expect(page.locator("#viewer")).not_to_be_visible()

        page.locator("#repos").scroll_into_view_if_needed()
        expect(page.locator("#repos")).to_contain_text("verified repository links")
        assert len(github_requests) == 1, f"unexpected GitHub refresh count: {len(github_requests)}"

        page.locator("#prompts button").filter(has_text="InAmigos").click()
        expect(page.locator("#answer")).to_contain_text("InAmigos", ignore_case=True)
        expect(page.locator("#answer a")).to_have_count(1)

        page.goto(base_url + "/assistant.html", wait_until="load")
        page.locator("#question").fill("What is HaqBol?")
        page.locator("#send").click()
        expect(page.locator("#chat .assistant")).to_contain_text("wage", ignore_case=True)
        expect(page.locator("#chat .assistant a")).to_have_count(1)
        page.locator("#clear").click()
        expect(page.locator("#chat article")).to_have_count(0)
        assert not errors, "; ".join(errors)
        print(f"PASS {width}x{height} DPR {dpr}: theme, search, filter, image viewer, lazy GitHub, assistant, CSP", flush=True)
    finally:
        context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        try:
            check_viewport(browser, args.base_url.rstrip("/"), 1280, 900, 1)
            check_viewport(browser, args.base_url.rstrip("/"), 390, 844, 2)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
