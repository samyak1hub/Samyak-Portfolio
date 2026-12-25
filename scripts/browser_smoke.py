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
    page.on("pageerror", lambda error: errors.append(str(error)))

    def console(message):
        if message.type == "error" and ("Content Security Policy" in message.text or "Refused to execute" in message.text):
            errors.append(message.text)

    def github(route):
        route.fulfill(status=200, json=json.loads((PUBLIC / "github-snapshot.json").read_text()))

    page.on("console", console)
    page.route("**/api/github", github)
    try:
        page.goto(base_url, wait_until="load")
        expect(page.locator("#profile-heading")).to_contain_text("Samyak")
        expect(page.locator("#dragon-frame")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "homepage horizontal overflow"

        page.locator("#open-source").scroll_into_view_if_needed()
        expect(page.locator("#open-source")).to_contain_text("UrbanTwinAI")

        page.locator("#search").scroll_into_view_if_needed()
        page.locator("#search").fill("UrbanTwinAI")
        expect(page.locator("#archive-grid")).to_contain_text("UrbanTwinAI")
        page.locator("#search").fill("")

        page.locator("#question").scroll_into_view_if_needed()
        page.locator("#question").fill("InAmigos")
        page.locator("#ask button[type='submit'], #ask button:not([type])").first.click()
        expect(page.locator("#answer")).to_contain_text("InAmigos", ignore_case=True)

        page.goto(base_url + "/assistant.html", wait_until="load")
        page.locator("#question").fill("What is HaqBol?")
        page.locator("#send").click()
        expect(page.locator("#chat .assistant")).to_contain_text("wage", ignore_case=True)
        expect(page.locator("#chat .assistant a")).to_have_count(1)
        page.locator("#clear").click()
        expect(page.locator("#chat article")).to_have_count(0)
        assert not errors, "; ".join(errors)
        print(f"PASS {width}x{height} DPR {dpr}: dragon frame, open-source, archive search, assistant, CSP", flush=True)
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
