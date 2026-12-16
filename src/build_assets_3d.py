import io
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from PIL import Image

from build_assets import STYLE, paracetamol

ASSETS = Path(__file__).resolve().parent.parent / "assets"
NIGHT, PALE, BLUE, ORANGE, GRID = "#0b1220", "#e8eef7", "#4ea3e0", "#f08a4b", "#22304a"


def frame(fig):
    buffer = io.BytesIO()
    fig.savefig(buffer, format="png", facecolor=NIGHT)
    buffer.seek(0)
    return Image.open(buffer).convert("RGB")


def animate(frames, name):
    frames[0].save(ASSETS / name, save_all=True, append_images=frames[1:], duration=70, loop=0, quality=88, method=4)


def molecule():
    elements, xyz, bonds = paracetamol()
    fig = plt.figure(figsize=(12, 4.6), dpi=110, facecolor=NIGHT)
    ax = fig.add_axes([0.42, -0.2, 0.56, 1.4], projection="3d", facecolor=NIGHT)
    fig.text(0.05, 0.68, "Paracetamol", color=PALE, fontsize=30, fontweight="bold")
    fig.text(0.05, 0.55, "1 g intravenously before spinal anesthesia", color=BLUE, fontsize=13)
    fig.text(0.05, 0.36, "Shivering during cesarean delivery\nA randomized trial in 300 women", color=PALE, fontsize=13, linespacing=1.7)
    for i, j in bonds:
        ax.plot(*zip(xyz[i], xyz[j]), color="#9fb3cf", lw=4.5, solid_capstyle="round")
    for element, point in zip(elements, xyz):
        radius, colour = STYLE[element]
        ax.scatter(*point, s=620 * radius ** 2, color=colour, edgecolors=NIGHT, linewidths=0.8, depthshade=True)
    span = np.abs(xyz).max()
    ax.set(xlim=(-span * 1.08, span * 1.08), ylim=(-span * 1.08, span * 1.08), zlim=(-span * 0.6, span * 0.6))
    ax.set_box_aspect((1, 1, 0.55))
    ax.set_axis_off()
    frames = []
    for k in range(60):
        ax.view_init(elev=62 + 16 * np.sin(2 * np.pi * k / 60), azim=6 * k)
        frames.append(frame(fig))
    plt.close(fig)
    animate(frames, "molecule3d.webp")


def outcome():
    counts = {"Paracetamol 1 g": ([139, 0, 1, 10, 0], 150, BLUE), "Pathway alone": ([92, 0, 16, 41, 0], 149, ORANGE)}
    fig = plt.figure(figsize=(12, 6), dpi=100, facecolor=NIGHT)
    ax = fig.add_axes([0.0, -0.04, 1.0, 1.1], projection="3d", facecolor=NIGHT, computed_zorder=False)
    for row, (label, (values, total, colour)) in reversed(list(enumerate(counts.items()))):
        share = 100 * np.array(values) / total
        ax.bar3d(np.arange(5) - 0.28, np.full(5, row * 1.3), np.zeros(5), 0.56, 0.56, np.maximum(share, 0.4), color=colour, shade=True)
        for x, value, height in zip(range(5), values, share):
            ax.text(x, row * 1.3 + 0.28, height + 9, str(value), color=colour, ha="center", fontsize=11, fontweight="bold", zorder=50)
    ax.set(xticks=range(5), yticks=[0.28, 1.58], zlim=(0, 100))
    ax.set_xticklabels([f"Grade {g}" for g in range(5)], color=PALE, fontsize=10)
    ax.set_yticklabels(["Paracetamol", "Control"], color=PALE, fontsize=10)
    ax.tick_params(axis="z", colors=PALE, labelsize=9)
    ax.set_zlabel("Women (%)", color=PALE)
    for axis in (ax.xaxis, ax.yaxis, ax.zaxis):
        axis.set_pane_color((0.043, 0.07, 0.125, 1))
        axis._axinfo["grid"]["color"] = GRID
    ax.set_box_aspect((2.3, 1.2, 1.0))
    fig.text(0.05, 0.9, "Highest recorded Wrench grade", color=PALE, fontsize=18, fontweight="bold")
    frames = []
    for k in range(48):
        ax.view_init(elev=22, azim=-62 + 24 * np.sin(2 * np.pi * k / 48))
        frames.append(frame(fig))
    plt.close(fig)
    animate(frames, "outcome3d.webp")


def divider():
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="18" viewBox="0 0 1200 18">'
           '<defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#4ea3e0" stop-opacity="0"/>'
           '<stop offset="0.5" stop-color="#4ea3e0"/><stop offset="1" stop-color="#f08a4b" stop-opacity="0"/></linearGradient></defs>'
           '<rect y="8" width="1200" height="2" fill="url(#g)"/><circle cy="9" r="5" fill="#f08a4b">'
           '<animate attributeName="cx" values="80;1120;80" dur="9s" repeatCount="indefinite"/></circle></svg>')
    (ASSETS / "divider.svg").write_text(svg, encoding="utf-8")


if __name__ == "__main__":
    molecule()
    outcome()
    divider()
    print("assets written")
