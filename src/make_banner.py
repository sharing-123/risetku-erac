"""Composes the animated banner from canvas frames recorded by capture_webgl.py banner."""
import base64
import io
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT.parent / "work2" / "banner"
FRAMES = 56
PANELS = [("body", 883), ("synapse", 883), ("trpv1", 397)]

PAGE = """<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;1,9..144,300&family=Instrument+Sans:wght@400;500&display=swap">
<style>
html,body{margin:0;width:1600px;height:600px;overflow:hidden;background:#04100d;color:#f5eedf;font-family:'Instrument Sans',sans-serif}
i{position:absolute;top:-70px;width:640px;height:720px;background-size:1280px 720px;mix-blend-mode:lighten;-webkit-mask:radial-gradient(closest-side,#000 62%,transparent)}
.shade{position:absolute;inset:0;background:linear-gradient(transparent 40%,rgb(4 16 13/.92) 84%)}
h1{position:absolute;left:0;right:0;bottom:66px;margin:0;text-align:center;font:300 92px/1 Fraunces,serif;letter-spacing:-.015em;text-shadow:0 4px 30px #000}
h1 em{color:#e6bf74}
p{position:absolute;left:0;right:0;bottom:30px;margin:0;text-align:center;font-size:19px;letter-spacing:.04em;color:#cfc7b8}
.frame{position:absolute;inset:14px;border:1px solid rgb(230 191 116/.35)}
.frame:before,.frame:after{content:'';position:absolute;width:64px;height:64px;border:2px solid #e6bf74}
.frame:before{left:-2px;top:-2px;border-width:2px 0 0 2px}.frame:after{right:-2px;bottom:-2px;border-width:0 2px 2px 0}
.mark{position:absolute;left:44px;top:36px;font:400 28px Fraunces,serif}
</style>
<i id="a" style="left:-40px"></i><i id="b" style="left:480px"></i><i id="c" style="left:1000px"></i>
<div class="shade"></div><div class="frame"></div><span class="mark">Risetku</span>
<h1>Paracetamol and <em>Shivering</em></h1>
<p>From the whole body to a single carbon atom · a randomized trial of 300 women, taken apart</p>
"""


def uri(path, centre):
    image = Image.open(path).convert("RGB")
    buffer = io.BytesIO()
    image.save(buffer, "JPEG", quality=92)
    return "data:image/jpeg;base64," + base64.b64encode(buffer.getvalue()).decode(), f"{320 - centre}px 0"


def main():
    frames = []
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chrome")
        page = browser.new_page(viewport={"width": 1600, "height": 600})
        page.set_content(PAGE)
        page.evaluate("document.fonts.ready")
        page.wait_for_timeout(2000)
        for i in range(FRAMES):
            for element, (scene, centre) in zip("abc", PANELS):
                source, offset = uri(RAW / f"{scene}_{i:03d}.jpg", centre)
                page.evaluate("([id, src, pos]) => { const el = document.getElementById(id); el.style.backgroundImage = `url(${src})`; el.style.backgroundPosition = pos; return new Image().decode ? Object.assign(new Image(), {src}).decode() : 0; }", [element, source, offset])
            frames.append(Image.open(io.BytesIO(page.screenshot(type="jpeg", quality=94))).convert("RGB").resize((1280, 480), Image.LANCZOS))
        browser.close()
    loop = frames + frames[-2:0:-1]
    out = ROOT / "assets" / "site" / "banner.webp"
    loop[0].save(out, save_all=True, append_images=loop[1:], duration=71, loop=0, quality=74, method=4)
    frames[20].save(ROOT / "assets" / "site" / "banner.jpg", quality=90)
    print(f"{out.name}: {len(loop)} frames, {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    main()
