import io, functools, threading, http.server
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
docs = root / "docs"
assets = root / "assets"


class Quiet(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, ".js": "text/javascript"}

    def log_message(self, *args):
        pass


server = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(Quiet, directory=str(docs)))
threading.Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"])
    errors = []

    def open_page(url, w, h):
        page = browser.new_page(viewport={"width": w, "height": h})
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_function("window.ready === true", timeout=90000)
        return page

    for scene, name, frames in [(0, "hero", 72), (1, "cohort", 48), (2, "grades", 48), (3, "vitals", 48)]:
        page = open_page(f"http://127.0.0.1:8765/index.html?scene={scene}", 1100, 560)
        images = []
        for k in range(frames):
            page.evaluate(f"window.renderFrame({k / frames})")
            images.append(Image.open(io.BytesIO(page.screenshot(type="png"))).convert("RGB"))
        images[0].save(assets / f"webgl_{name}.webp", save_all=True, append_images=images[1:], duration=75, loop=0, quality=80, method=4)
        images[5].save(root / "work2" / f"cap_{name}.png")
        page.close()
        print(name, (assets / f"webgl_{name}.webp").stat().st_size // 1024, "kB")
    print("errors", errors[:5])
    browser.close()
server.shutdown()
