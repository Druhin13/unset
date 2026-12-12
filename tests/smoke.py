"""Optional browser smoke test. Run from any directory with Playwright installed."""
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
REPOSITORY = "https://github.com/Druhin13/unset"


def studio_document():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "src/styles.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="src/styles.css">', f"<style>{css}</style>")
    for name in ("engine", "runtime", "metadata", "studio"):
        js = (ROOT / f"src/{name}.js").read_text(encoding="utf-8")
        html = html.replace(f'<script src="src/{name}.js"></script>', f"<script>{js}</script>")
    return html


def main():
    with sync_playwright() as playwright:
        binary = os.getenv("CHROMIUM_EXECUTABLE")
        browser = playwright.chromium.launch(**({"executable_path": binary} if binary else {}))
        page = browser.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_content(studio_document())
        assert page.title() == "Unset — Typography studio"
        assert page.evaluate("typeCut.engine.timeline.length") == 23
        endpoints = page.evaluate("""() => {
            typeCut.seek(0); const first = document.querySelector('#art').toDataURL();
            typeCut.seek(typeCut.engine.config.duration);
            return first === document.querySelector('#art').toDataURL();
        }""")
        assert endpoints, "Loop endpoints differ"
        for theme in ("light", "dark"):
            page.emulate_media(color_scheme=theme)
            for width, height in ((390, 844), (1440, 900)):
                page.set_viewport_size({"width": width, "height": height})
                for tab in ("motion", "export", "design"):
                    page.locator(f"#tab-{tab}").click()
                    assert page.locator(f"#panel-{tab}").is_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator("#tab-export").click()
        page.evaluate("""() => {
            window.testExports = {};
            HTMLAnchorElement.prototype.click = function () {
                const name = this.download;
                fetch(this.href).then(r => r.arrayBuffer()).then(bytes => {
                    testExports[name] = Array.from(new Uint8Array(bytes));
                });
            };
        }""")
        page.evaluate("typeCut.seek(2.5)")

        def exported(control, filename):
            page.locator(f"#{control}").click()
            page.wait_for_function("name => !!testExports[name]", arg=filename, timeout=15000)
            data = bytes(page.evaluate("name => testExports[name]", filename))
            assert REPOSITORY.encode() in data, f"Missing provenance: {filename}"
            return data

        setup = json.loads(exported("save", "unset.json"))
        assert setup["_unset"]["repository"] == REPOSITORY
        assert exported("png", "unset.png").startswith(b"\x89PNG\r\n\x1a\n")
        assert b"<meta" in exported("html", "unset-animation.html")
        page.locator("#ready").select_option("manual")
        loading = exported("loader", "unset-loader-embed.html").decode()
        page.locator("#webMode").select_option("loop")
        looping = exported("loader", "unset-inline-loop.html").decode()
        page.evaluate("typeCut.update({duration: 1})")
        assert exported("webm", "unset.webm").startswith(b"\x1a\x45\xdf\xa3")
        runtime = browser.new_page()
        runtime.on("pageerror", lambda error: errors.append(str(error)))
        runtime.set_content(loading)
        runtime.wait_for_function("!!window.TypeCutLoader")
        runtime.evaluate("window.TypeCutLoader.done()")
        runtime.wait_for_function("document.querySelector('[data-type-cut]').dataset.tcState === 'complete'")
        runtime.set_content(looping)
        runtime.wait_for_function("document.querySelector('[data-type-cut]').dataset.tcState === 'running'")
        runtime.evaluate("document.querySelector('[data-type-cut]').typeCut.destroy()")
        assert not errors, errors
        browser.close()
    print("Unset browser smoke checks passed.")


if __name__ == "__main__":
    main()
