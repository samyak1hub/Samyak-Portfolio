"""Headless Chromium release checks for real public-page interactions."""
import argparse
import json
import os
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


def check_cinematic_hero(browser, base_url, width, height, mobile):
    """Verify finite stacked reveals, pointer depth and accessible static fallback."""
    context = browser.new_context(
        viewport={"width": width, "height": height}, device_scale_factor=1,
        is_mobile=mobile, has_touch=mobile, reduced_motion="no-preference",
        extra_http_headers={"DNT": "1", "Sec-GPC": "1"},
    )
    page = context.new_page()
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base_url, wait_until="load")
        scene = page.locator(".journey-scene")
        expect(scene).to_be_visible()
        expect(page.locator(".journey-cta")).to_have_attribute("href", "#projects")
        expect(page.locator(".journey-secondary")).to_have_attribute("href", "/recruiter.html")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert page.locator(".journey-cta").bounding_box()["height"] >= 44
        # No external dependencies or infinite animation. CSS runs once on touch and mouse.
        page.wait_for_function("""() => {
            const opacity = selector => Number(getComputedStyle(document.querySelector(selector)).opacity);
            return opacity('.scene-clouds') >= .57 && opacity('.scene-rays') >= .51 &&
                !document.querySelector('.journey-scene').getAnimations({subtree:true})
                    .some(animation => animation.playState === 'running');
        }""")
        preview_dir = os.getenv("PORTFOLIO_PREVIEW_DIR")
        if preview_dir:
            path = Path(preview_dir)
            path.mkdir(parents=True, exist_ok=True)
            page.locator(".journey-hero").screenshot(path=str(path / f"hero-{width}.png"), animations="disabled")
        if not mobile:
            bounds = scene.bounding_box()
            page.mouse.move(bounds["x"] + bounds["width"] * .8, bounds["y"] + bounds["height"] * .5)
            page.wait_for_function("""() => parseFloat(document.querySelector('.journey-scene').style.getPropertyValue('--near-x')) > 0""")
            assert scene.evaluate("el => parseFloat(el.style.getPropertyValue('--far-x')) < 0")
            page.mouse.move(1, 1)
            page.wait_for_function("() => !document.querySelector('.journey-scene').style.getPropertyValue('--near-x')")
        page.emulate_media(reduced_motion="reduce")
        assert scene.evaluate("el => !el.getAnimations({subtree:true}).some(a => a.playState === 'running')")
        assert page.locator(".scene-rays").evaluate("el => Number(getComputedStyle(el).opacity) >= .51")
        assert page.locator(".ridge-front").evaluate("el => getComputedStyle(el).translate.split(' ').every(v => parseFloat(v) === 0)")
        assert not errors, "; ".join(errors)
        print(f"PASS cinematic hero {width}x{height}: layout, finite reveals, motion fallback, depth", flush=True)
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
            check_cinematic_hero(browser, args.base_url.rstrip("/"), 1280, 900, False)
            check_cinematic_hero(browser, args.base_url.rstrip("/"), 390, 844, True)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
