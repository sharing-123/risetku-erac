"""Records every hands-on feature of the site with a real pointer, then the report sections.

Usage: python src/capture_interactions.py [clip ...]
"""
import subprocess
import sys

from playwright.sync_api import sync_playwright

from capture_webgl import FPS, OUT, PORT, ROOT, open_page, position, save, shot, step


class Take:
    def __init__(self, page):
        self.page, self.frames, self.y = page, [], 0

    def go(self, chapter, share, settle=80):
        self.y = position(self.page, chapter, share)
        for _ in range(settle):
            step(self.page, self.y, 1)

    def run(self, seconds, record=True):
        for _ in range(int(seconds * FPS)):
            step(self.page, self.page.evaluate("scrollY"))
            if record:
                self.frames.append(shot(self.page))

    def move(self, x0, y0, x1, y1, seconds):
        count = max(int(seconds * FPS), 1)
        for i in range(1, count + 1):
            u = i / count
            u = u * u * (3 - 2 * u)
            self.page.mouse.move(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)
            step(self.page, self.page.evaluate("scrollY"))
            self.frames.append(shot(self.page))

    def find(self, box, test, pace=24):
        """Sweeps the pointer until the tooltip reports something that passes the test."""
        left, top, right, bottom = box
        cx, cy = (left + right) / 2, (top + bottom) / 2
        points = sorted(((x, y) for x in range(left, right, pace) for y in range(top, bottom, pace)), key=lambda p: (p[0] - cx) ** 2 + (p[1] - cy) ** 2)
        for x, y in points:
            self.page.mouse.move(x, y)
            step(self.page, self.page.evaluate("scrollY"), 1)
            step(self.page, self.page.evaluate("scrollY"), 1)
            step(self.page, self.page.evaluate("scrollY"), 1)
            text = self.page.evaluate("document.querySelector('#tip').hidden ? '' : document.querySelector('#tip').textContent")
            if text and test(text):
                return x, y
        raise RuntimeError(f"nothing found in {box}")

    def centre(self, selector):
        box = self.page.locator(selector).bounding_box()
        return box["x"] + box["width"] / 2, box["y"] + box["height"] / 2

    def click(self, selector, start):
        x, y = self.centre(selector)
        self.move(*start, x, y, 0.6)
        self.page.mouse.click(x, y)
        return x, y


def atoms(take):
    take.go("apap", 0.5)
    x, y = take.find((110, 130, 620, 620), lambda t: "Bonded" in t)
    take.move(x + 160, y + 120, x, y, 0.8)
    take.run(1.2)
    take.page.mouse.down()
    take.page.mouse.up()
    take.run(1.8)
    take.page.mouse.down()
    take.move(x, y, x + 190, y + 110, 1.2)
    take.run(0.5)
    take.move(x + 190, y + 110, x - 60, y - 130, 1.2)
    take.page.mouse.up()
    take.run(2.0)


def protein(take):
    take.go("trpv1", 0.5, 120)
    x, y = take.find((120, 130, 620, 620), lambda t: "Chain" in t)
    take.move(x + 180, y + 100, x, y, 0.8)
    take.run(1.0)
    take.page.mouse.down()
    take.page.mouse.up()
    take.run(3.0)
    take.page.mouse.down()
    take.page.mouse.up()
    take.run(2.2)


def turn(take):
    take.go("body", 0.5)
    take.move(900, 620, 780, 300, 0.6)
    take.page.mouse.down()
    take.move(780, 300, 1180, 300, 1.8)
    take.move(1180, 300, 760, 420, 1.8)
    take.page.mouse.up()
    take.run(1.2)
    x, y = take.centre('#lang [data-l="id"]')
    take.click('#lang [data-l="id"]', (760, 420))
    take.run(2.2)
    take.click('#lang [data-l="en"]', (x, y))
    take.run(1.2)


def steps(take):
    take.go("meet", 0.4, 160)
    last = (640, 600)
    for index in (0, 1, 2, 3):
        last = take.click(f'#meet [data-s="{index}"]', last)
        take.run(2.6)


def bench(take):
    take.y = take.page.evaluate("document.getElementById('lab').offsetTop + innerHeight * 0.05")
    for _ in range(100):
        step(take.page, take.y, 1)
    take.click("#run", (900, 560))
    take.run(4.0)
    x, y = take.find((560, 220, 1200, 560), lambda t: "Woman" in t, 14)
    take.move(x + 90, y + 90, x, y, 0.6)
    take.run(1.2)
    take.page.mouse.down()
    take.page.mouse.up()
    take.run(2.0)
    take.page.mouse.move(40, 700)
    take.page.select_option("#outcome", "severe")
    take.run(4.0)
    take.page.evaluate("const i = document.querySelector('#size'); i.value = 400; i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change'))")
    take.run(4.0)


def report(take):
    page = take.page
    top = "id => document.getElementById(id).getBoundingClientRect().top + scrollY"
    lab = page.evaluate(top, "lab")
    marks = [lab + 80, page.evaluate(top, "results") - 60, page.evaluate(top, "vitals") - 120, page.evaluate(top, "vitals") + 420,
             page.evaluate(top, "method") - 260, page.evaluate(top, "sources") - 60, page.evaluate("document.body.scrollHeight - innerHeight")]
    for _ in range(60):
        step(page, marks[0], 1)
    for i, y in enumerate(marks):
        for _ in range(int(FPS * 0.9)):
            step(page, y)
            take.frames.append(shot(page))
        if i + 1 < len(marks):
            for f in range(int(FPS * 1.1)):
                u = (f + 1) / int(FPS * 1.1)
                step(page, y + (marks[i + 1] - y) * u * u * (3 - 2 * u))
                take.frames.append(shot(page))


CLIPS = {"touch_atom": atoms, "touch_protein": protein, "touch_turn": turn, "touch_steps": steps, "touch_trial": bench, "report": report}


def main():
    wanted = sys.argv[1:] or list(CLIPS)
    server = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", str(ROOT / "docs")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    failed = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"])
            page = open_page(browser, 1280, 720)
            page.add_style_tag(content="#cursor, #tip:not([hidden]) { display: block !important; }")
            for name in wanted:
                page.mouse.up()
                page.mouse.move(640, 700)
                take = Take(page)
                try:
                    CLIPS[name](take)
                    OUT.mkdir(parents=True, exist_ok=True)
                    save(take.frames, name, 960)
                except Exception as error:
                    failed.append(f"{name}: {error}")
            browser.close()
    finally:
        server.terminate()
    print("failed:", failed or "none")


if __name__ == "__main__":
    main()
