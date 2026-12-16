"""Records the site scene by scene with a virtual clock, so every animation is smooth.

Usage: python src/capture_webgl.py [scene ...]
"""
import io
import subprocess
import sys
import time
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "site"
PORT = 8799
URL = f"http://localhost:{PORT}/?capture"
FPS = 14

CLOCK = """
(() => {
  let now = 0; const queue = []; const base = Date.now();
  performance.now = () => now; Date.now = () => base + now;
  window.requestAnimationFrame = cb => queue.push(cb);
  window.cancelAnimationFrame = () => {};
  window.__step = ms => { now += ms; queue.splice(0).forEach(f => f(now)); };
})();
"""

SCENES = {
    "journey": (24, [("hero", 0.5, 1.2), ("body", 0.5, 0.6), ("liver", 0.5, 0.5), ("brain", 0.5, 0.5), ("neuron", 0.5, 0.5),
                     ("synapse", 0.5, 0.6), ("trpv1", 0.5, 0.5), ("faah", 0.5, 0.3), ("cb1", 0.5, 0.3), ("am404", 0.5, 0.4), ("aa", 0.5, 0.3), ("others", 0.5, 0.3),
                     ("apap", 0.5, 0.4), ("pap", 0.5, 0.3), ("atoms", 0.55, 0.4), ("carbon", 0.5, 0.6), ("meet", 0.42, 0.4), ("meet", 0.88, 0.6)]),
    "anatomy": (9, [("body", 0.35, 1.6), ("body", 0.65, 0.2), ("liver", 0.5, 1.2), ("brain", 0.55, 1.4)]),
    "cells": (8, [("brain", 0.55, 0.4), ("neuron", 0.55, 2.0), ("synapse", 0.55, 2.4)]),
    "proteins": (8, [("trpv1", 0.45, 1.8), ("faah", 0.5, 1.2), ("cb1", 0.55, 1.2)]),
    "molecules": (9, [("am404", 0.4, 0.8), ("am404", 0.75, 0.8), ("aa", 0.5, 0.8), ("others", 0.5, 1.0), ("apap", 0.7, 1.4)]),
    "atoms": (8, [("pap", 0.5, 1.0), ("atoms", 0.7, 1.8), ("carbon", 0.55, 2.4)]),
    "reaction": (12, [("meet", 0.32, 1.2), ("meet", 0.45, 1.0), ("meet", 0.57, 1.4), ("meet", 0.90, 2.0)]),
}


def position(page, chapter, share):
    return page.evaluate("([id, t]) => { const el = document.getElementById(id); return id === 'hero' ? 0 : Math.max(0, el.offsetTop + el.offsetHeight * t - innerHeight * 0.5); }", [chapter, share])


def step(page, y, frames=2):
    page.evaluate("([y, ms, n]) => { scrollTo(0, y); for (let i = 0; i < n; i++) __step(ms); }", [y, 1000 / FPS / frames, frames])


def shot(page):
    return Image.open(io.BytesIO(page.screenshot(type="jpeg", quality=92))).convert("RGB")


def timeline(page, seconds, keys):
    """Scroll positions per frame: hold at each key, ease between keys."""
    ys = [position(page, c, t) for c, t, _ in keys]
    holds = [h for *_, h in keys]
    travel = max(seconds - sum(holds), 1) / max(len(keys) - 1, 1)
    path = []
    for i, y in enumerate(ys):
        path += [y] * int(holds[i] * FPS)
        if i + 1 < len(ys):
            for f in range(int(travel * FPS)):
                u = (f + 1) / (travel * FPS)
                path.append(y + (ys[i + 1] - y) * (u * u * (3 - 2 * u)))
    return path


def save(frames, name, width, quality=68):
    height = round(frames[0].height * width / frames[0].width)
    small = [f.resize((width, height), Image.LANCZOS) for f in frames]
    path = OUT / f"{name}.webp"
    small[0].save(path, save_all=True, append_images=small[1:], duration=round(1000 / FPS), loop=0, quality=quality, method=4)
    print(f"{path.name}: {len(frames)} frames, {path.stat().st_size / 1e6:.1f} MB", flush=True)


def open_page(browser, width, height, scale=1):
    page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=scale, locale="en-US")
    page.add_init_script(CLOCK)
    page.goto(URL)
    page.wait_for_function("document.querySelectorAll('.chapter dl').length > 0 && !document.querySelector('.chapter dl .wait') && document.querySelector('#body dl').children.length > 0", timeout=240000, polling=500)
    time.sleep(20)
    page.add_style_tag(content="#hint, #cursor, #tip { display: none !important; }")
    meet = position(page, "meet", 0.4)
    for _ in range(240):
        step(page, meet, 1)
        if page.evaluate("[...document.querySelectorAll('#tags span:not([hidden])')].length > 1"):
            break
        time.sleep(0.5)
    else:
        raise RuntimeError("reaction scene did not load")
    return page


def scene(page, name, width):
    seconds, keys = SCENES[name]
    path = timeline(page, seconds, keys)
    for _ in range(90):
        step(page, path[0], 1)
    frames = []
    for i, y in enumerate(path):
        step(page, y)
        frames.append(shot(page))
    save(frames, name, width)


def lab(page):
    y = page.evaluate("document.getElementById('lab').offsetTop + innerHeight * 0.05")
    for _ in range(90):
        step(page, y, 1)
    page.evaluate("document.getElementById('run').click()")
    frames = []
    for _ in range(FPS * 7):
        step(page, y)
        frames.append(shot(page))
    save(frames, "trial", 960)


def stills(page):
    folder = OUT / "stills"
    folder.mkdir(parents=True, exist_ok=True)
    for chapter in page.evaluate("[...document.querySelectorAll('.chapter')].map(e => e.id)"):
        y = position(page, chapter, 0.55 if chapter != "meet" else 0.57)
        for _ in range(70):
            step(page, y, 1)
        shot(page).resize((800, 450), Image.LANCZOS).save(folder / f"{chapter}.jpg", quality=86)
    for name in ("results", "vitals", "sources"):
        page.evaluate("id => { const el = document.getElementById(id); scrollTo(0, el.getBoundingClientRect().top + scrollY - 90); }", name)
        for _ in range(30):
            page.evaluate("__step(50)")
        page.evaluate("document.querySelectorAll('.draw').forEach(p => p.style.strokeDashoffset = 0)")
        shot(page).resize((1280, 720), Image.LANCZOS).save(folder / f"{name}.jpg", quality=86)
    print("stills saved", flush=True)


def mobile(browser):
    page = open_page(browser, 390, 780, 1)
    keys = [("hero", 0.5, 0.8), ("body", 0.5, 1.0), ("neuron", 0.5, 0.8), ("trpv1", 0.5, 0.8), ("apap", 0.5, 0.8), ("meet", 0.57, 1.0)]
    path = timeline(page, 11, keys)
    for _ in range(90):
        step(page, path[0], 1)
    frames = []
    for y in path:
        step(page, y)
        frames.append(shot(page))
    save(frames, "mobile", 360)
    page.close()


def banner_frames(page):
    """Canvas-only frames of three scenes for the animated banner."""
    hide = page.add_style_tag(content="#top, main, #tags, #scale, #ghost, #frame, #ladder { visibility: hidden !important; }")
    raw = ROOT.parent / "work2" / "banner"
    raw.mkdir(parents=True, exist_ok=True)
    for chapter, share in (("body", 0.5), ("synapse", 0.5), ("trpv1", 0.5)):
        y = position(page, chapter, share)
        for _ in range(90):
            step(page, y, 1)
        for i in range(FPS * 4):
            step(page, y)
            shot(page).save(raw / f"{chapter}_{i:03d}.jpg", quality=94)
    hide.evaluate("e => e.remove()")
    print("banner frames saved", flush=True)


def main():
    wanted = sys.argv[1:] or [*SCENES, "trial", "stills", "mobile", "banner"]
    OUT.mkdir(parents=True, exist_ok=True)
    server = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", str(ROOT / "docs")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome", args=["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--hide-scrollbars"])
            page = open_page(browser, 1280, 720)
            print(page.evaluate("(() => { const gl = document.createElement('canvas').getContext('webgl2'); return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL); })()"), flush=True)
            for name in wanted:
                if name in SCENES:
                    scene(page, name, 880 if name == "journey" else 960)
                elif name == "trial":
                    lab(page)
                elif name == "stills":
                    stills(page)
                elif name == "banner":
                    banner_frames(page)
                elif name == "mobile":
                    mobile(browser)
            browser.close()
    finally:
        server.terminate()


if __name__ == "__main__":
    main()
