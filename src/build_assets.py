import struct
from pathlib import Path
import numpy as np

ASSETS = Path(__file__).resolve().parent.parent / "assets"
ASSETS.mkdir(exist_ok=True)
STYLE = {"C": (0.68, "#5b6b86"), "N": (0.66, "#3b76ee"), "O": (0.64, "#ee5546"), "H": (0.42, "#dfe7f2")}
def polar(origin, length, degrees, z=0.0):
    angle = np.radians(degrees)
    return np.array([origin[0] + length * np.cos(angle), origin[1] + length * np.sin(angle), z])


def paracetamol():
    centre = np.zeros(3)
    atoms = [("C", polar(centre, 1.39, a)) for a in range(0, 360, 60)]
    bonds = [(i, (i + 1) % 6) for i in range(6)]

    def attach(parent, element, position):
        atoms.append((element, position))
        bonds.append((parent, len(atoms) - 1))
        return len(atoms) - 1

    hydroxyl = attach(3, "O", polar(atoms[3][1], 1.36, 180))
    attach(hydroxyl, "H", polar(atoms[hydroxyl][1], 0.96, 109))
    nitrogen = attach(0, "N", polar(atoms[0][1], 1.41, 0))
    attach(nitrogen, "H", polar(atoms[nitrogen][1], 1.01, -60))
    carbonyl = attach(nitrogen, "C", polar(atoms[nitrogen][1], 1.36, 55))
    attach(carbonyl, "O", polar(atoms[carbonyl][1], 1.23, 115))
    methyl = attach(carbonyl, "C", polar(atoms[carbonyl][1], 1.50, -5))
    attach(methyl, "H", polar(atoms[methyl][1], 1.09, 65))
    for z in (0.89, -0.89):
        attach(methyl, "H", polar(atoms[methyl][1], 0.63, -55, z))
    for ring, angle in [(1, 60), (2, 120), (4, 240), (5, 300)]:
        attach(ring, "H", polar(atoms[ring][1], 1.08, angle))
    elements = [a[0] for a in atoms]
    xyz = np.array([a[1] for a in atoms])
    return elements, xyz - (xyz.max(0) + xyz.min(0)) / 2, bonds


def icosphere(level=3):
    t = (1 + 5 ** 0.5) / 2
    vertices = [np.array(v, float) / np.linalg.norm(v) for v in [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t),
                (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]]
    faces = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
             (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    triangles = [[vertices[i] for i in f] for f in faces]
    unit = lambda v: v / np.linalg.norm(v)
    for _ in range(level):
        finer = []
        for a, b, c in triangles:
            ab, bc, ca = unit(a + b), unit(b + c), unit(c + a)
            finer += [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]
        triangles = finer
    return np.array(triangles)


def cylinder(start, end, radius, sides=24):
    axis = (end - start) / np.linalg.norm(end - start)
    helper = np.array([0.0, 0.0, 1.0]) if abs(axis[2]) < 0.9 else np.array([1.0, 0.0, 0.0])
    u = np.cross(axis, helper)
    u /= np.linalg.norm(u)
    v = np.cross(axis, u)
    ring = [radius * (np.cos(a) * u + np.sin(a) * v) for a in np.linspace(0, 2 * np.pi, sides + 1)]
    triangles = []
    for p, q in zip(ring[:-1], ring[1:]):
        triangles += [[start + p, start + q, end + p], [start + q, end + q, end + p]]
    return np.array(triangles)


def write_stl(path, elements, xyz, bonds):
    sphere = icosphere()
    mesh = [sphere * STYLE[e][0] * 0.62 + p for e, p in zip(elements, xyz)]
    mesh += [cylinder(xyz[i], xyz[j], 0.13) for i, j in bonds]
    triangles = np.concatenate(mesh)
    with open(path, "wb") as handle:
        handle.write(b"paracetamol".ljust(80, b" ") + struct.pack("<I", len(triangles)))
        for t in triangles:
            normal = np.cross(t[1] - t[0], t[2] - t[0])
            normal = normal / (np.linalg.norm(normal) or 1)
            handle.write(struct.pack("<12fH", *normal, *t.ravel(), 0))


if __name__ == "__main__":
    molecule = paracetamol()
    write_stl(ASSETS / "paracetamol.stl", *molecule)
    print("atoms", len(molecule[0]), "bonds", len(molecule[2]))
