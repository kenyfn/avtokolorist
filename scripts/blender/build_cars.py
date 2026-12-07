"""
Генератор демонстрационных 3D-моделей автомобилей для АвтоКолориста (Blender 4.2+ / 5.x).

Запуск в Blender: Scripting → открыть файл → Run Script,
или из консоли:  blender --background --python scripts/blender/build_cars.py

Каждый автомобиль строится из параметров кузова: сечения вдоль машины → сетка →
Subdivision Surface → вырез колёсных арок. Детали разделены материалами с именами
Paint_Body, Paint_Hood, Paint_Roof, Paint_Trunk, Paint_Bumpers, Paint_Mirrors,
Paint_Rims, Paint_Spoiler — по ним конфигуратор понимает, что можно красить (partMap).
Результат: public/models/<id>.glb. Логотипов и надписей нет, формы вымышленные.
"""

import math
import os

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__)) if "__file__" in globals() else os.getcwd()
OUT_DIR = os.path.normpath(os.path.join(HERE, "..", "..", "public", "models"))

# ---------------------------------------------------------------- параметры кузовов
# x — вдоль машины (нос в +x), y — ширина, z — вверх; метры.
BASE_SEDAN = dict(
    L=4.80, W=1.86, R=0.34, ww=0.235, axleF=1.42, axleR=-1.40, clear=0.15,
    hoodFrontZ=0.80, cowlX=0.85, cowlZ=0.99, roofFrontX=0.02, roofZ=1.46,
    roofBackX=-1.0, rgbX=-1.62, deckZ=1.03, tailZ=1.00, beltF=0.90, beltR=0.97,
    inset=0.13, hasTrunk=True, spoiler=False, rails=False, tailbar=False, doors=4,
)
# Необязательные параметры: Rrear (радиус задних колёс), headZ (высота фар),
# spoilerW/spoilerH (ширина как доля W / высота антикрыла), sideblade (x-диапазон боковой
# вставки), boxy (меньше скруглений в плане).

CARS = {
    "demo-aurora-sedan": dict(BASE_SEDAN),
    "demo-aurora-wagon": dict(
        BASE_SEDAN, roofZ=1.47, roofBackX=-1.95, rgbX=-2.25, deckZ=1.05, tailZ=1.02,
        hasTrunk=False, rails=True,
    ),
    "demo-city-hatchback": dict(
        L=4.05, W=1.78, R=0.32, ww=0.21, axleF=1.30, axleR=-1.25, clear=0.14,
        hoodFrontZ=0.82, cowlX=0.55, cowlZ=1.00, roofFrontX=-0.20, roofZ=1.48,
        roofBackX=-1.55, rgbX=-1.90, deckZ=1.05, tailZ=1.00, beltF=0.94, beltR=1.02,
        inset=0.15, hasTrunk=False, spoiler=False, rails=False, tailbar=False, doors=4,
    ),
    "demo-trail-suv": dict(
        L=4.70, W=1.92, R=0.39, ww=0.26, axleF=1.42, axleR=-1.38, clear=0.24,
        hoodFrontZ=1.02, cowlX=0.62, cowlZ=1.20, roofFrontX=-0.18, roofZ=1.72,
        roofBackX=-1.95, rgbX=-2.20, deckZ=1.26, tailZ=1.20, beltF=1.12, beltR=1.18,
        inset=0.15, hasTrunk=False, spoiler=False, rails=True, tailbar=True, doors=4,
    ),
    "orient-strela-coupe": dict(
        L=4.55, W=1.90, R=0.35, ww=0.27, axleF=1.38, axleR=-1.30, clear=0.12,
        hoodFrontZ=0.70, cowlX=0.40, cowlZ=0.92, roofFrontX=-0.35, roofZ=1.32,
        roofBackX=-0.85, rgbX=-1.75, deckZ=0.98, tailZ=0.96, beltF=0.84, beltR=0.94,
        inset=0.20, hasTrunk=True, spoiler=True, rails=False, tailbar=True, doors=2,
    ),
    "orient-voyage-wagon": dict(
        BASE_SEDAN, L=4.85, W=1.84, R=0.33, cowlX=0.70, hoodFrontZ=0.82, roofFrontX=-0.05,
        roofZ=1.50, roofBackX=-2.00, rgbX=-2.30, deckZ=1.07, tailZ=1.03, axleR=-1.45,
        hasTrunk=False, rails=True,
    ),
    "orient-voyage-sedan": dict(
        BASE_SEDAN, L=4.78, W=1.84, R=0.33, cowlX=0.80, hoodFrontZ=0.82, roofFrontX=-0.02,
        roofZ=1.47, roofBackX=-0.95, rgbX=-1.55, axleR=-1.42,
    ),
    # --- Модели по чертежам пользователя. Габариты — открытые паспортные данные,
    # форма упрощённая; логотипов, эмблем и надписей нет.
    "ferrari-f40": dict(
        L=4.36, W=1.97, R=0.31, Rrear=0.34, ww=0.25, axleF=1.30, axleR=-1.15, clear=0.11,
        hoodFrontZ=0.56, cowlX=0.30, cowlZ=0.86, roofFrontX=-0.32, roofZ=1.12,
        roofBackX=-0.72, rgbX=-1.70, deckZ=0.97, tailZ=0.97, beltF=0.72, beltR=0.95,
        inset=0.32, hasTrunk=True, spoiler=True, spoilerW=0.98, spoilerH=0.2, rails=False,
        tailbar=False, doors=2, headZ=0.47,
    ),
    "audi-r8": dict(
        L=4.43, W=1.90, R=0.33, Rrear=0.34, ww=0.26, axleF=1.35, axleR=-1.30, clear=0.12,
        hoodFrontZ=0.68, cowlX=0.45, cowlZ=0.92, roofFrontX=-0.25, roofZ=1.24,
        roofBackX=-0.68, rgbX=-1.78, deckZ=1.0, tailZ=0.98, beltF=0.80, beltR=0.98,
        inset=0.25, hasTrunk=True, spoiler=False, rails=False, tailbar=False, doors=2,
        headZ=0.62, sideblade=(-0.86, -0.5),
    ),
    "toyota-lc200": dict(
        L=4.95, W=1.97, R=0.40, ww=0.28, axleF=1.50, axleR=-1.35, clear=0.23,
        hoodFrontZ=1.12, cowlX=0.85, cowlZ=1.30, roofFrontX=0.12, roofZ=1.87,
        roofBackX=-2.22, rgbX=-2.40, deckZ=1.32, tailZ=1.28, beltF=1.22, beltR=1.26,
        inset=0.11, hasTrunk=False, spoiler=False, rails=True, tailbar=False, doors=4,
        boxy=True, headZ=0.98, headSize=(0.36, 0.13), grille=(0.95, 0.3), grilleZ=0.84,
    ),
    # Land Cruiser Prado 150 (по рендеру пользователя): запаска на двери, расширители арок,
    # подножки, вертикальные ламели решётки.
    "toyota-prado-150": dict(
        L=4.84, W=1.885, R=0.39, ww=0.265, axleF=1.45, axleR=-1.34, clear=0.22,
        hoodFrontZ=1.08, cowlX=0.80, cowlZ=1.27, roofFrontX=0.08, roofZ=1.80,
        roofBackX=-2.10, rgbX=-2.30, deckZ=1.30, tailZ=1.26, beltF=1.18, beltR=1.24,
        inset=0.12, hasTrunk=False, spoiler=False, rails=True, tailbar=False, doors=4,
        boxy=True, headZ=0.96, headSize=(0.38, 0.12), grille=(0.78, 0.28), grilleZ=0.84,
        grilleSlats=7, spareWheel=True, flares=True, sideSteps=True,
    ),
}


def axle_r(s, x):
    """Радиус колеса на оси x (у суперкаров задние колёса больше)."""
    return s.get("Rrear", s["R"]) if x == s["axleR"] else s["R"]

# ---------------------------------------------------------------- утилиты


def smooth(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def material(name, color, rough=0.4, metal=0.0, emit=None, strength=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if emit:
        bsdf.inputs["Emission Color"].default_value = (*emit, 1.0)
        bsdf.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = (*color, 1.0)
    return m


def materials():
    paint = (0.55, 0.57, 0.6)
    return {
        "body": material("Paint_Body", paint, 0.25, 0.4),
        "hood": material("Paint_Hood", paint, 0.25, 0.4),
        "roof": material("Paint_Roof", paint, 0.25, 0.4),
        "trunk": material("Paint_Trunk", paint, 0.25, 0.4),
        "bumpers": material("Paint_Bumpers", paint, 0.25, 0.4),
        "mirrors": material("Paint_Mirrors", paint, 0.25, 0.4),
        "rims": material("Paint_Rims", (0.75, 0.76, 0.78), 0.25, 0.9),
        "spoiler": material("Paint_Spoiler", paint, 0.25, 0.4),
        "glass": material("Glass", (0.015, 0.02, 0.028), 0.04, 0.3),
        "tire": material("Tire", (0.025, 0.025, 0.027), 0.85, 0.0),
        "trim": material("Trim", (0.03, 0.032, 0.035), 0.55, 0.1),
        "chrome": material("Chrome", (0.85, 0.86, 0.88), 0.08, 1.0),
        "head": material("Light_Head", (0.9, 0.93, 1.0), 0.1, 0.0, (0.85, 0.92, 1.0), 6.0),
        "tail": material("Light_Tail", (0.35, 0.0, 0.01), 0.2, 0.0, (1.0, 0.05, 0.08), 5.0),
    }


def apply_modifiers(obj):
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj]):
        for mod in list(obj.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)


def new_object(name, mesh, collection, parent):
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = parent
    return obj


def shade_smooth(obj, angle=35):
    for p in obj.data.polygons:
        p.use_smooth = True
    with bpy.context.temp_override(object=obj, active_object=obj, selected_objects=[obj], selected_editable_objects=[obj]):
        try:
            bpy.ops.object.shade_auto_smooth(angle=math.radians(angle))
        except Exception:
            pass


def primitive(kind, collection, parent, name, mat, **kw):
    """Создаёт примитив через bmesh (без bpy.ops), чтобы не зависеть от контекста вьюпорта."""
    bm = bmesh.new()
    if kind == "cube":
        bmesh.ops.create_cube(bm, size=1.0)
    elif kind == "cyl":
        bmesh.ops.create_cone(bm, cap_ends=True, segments=kw.get("seg", 48), radius1=1.0, radius2=1.0, depth=1.0)
    elif kind == "torus":
        major, minor = kw["major"], kw["minor"]
        seg, rseg = 48, 12
        rings = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            ring = []
            for j in range(rseg):
                b = 2 * math.pi * j / rseg
                r = major + minor * math.cos(b)
                ring.append(bm.verts.new((r * math.cos(a), r * math.sin(a), minor * math.sin(b))))
            rings.append(ring)
        for i in range(seg):
            for j in range(rseg):
                bm.faces.new((rings[i][j], rings[(i + 1) % seg][j], rings[(i + 1) % seg][(j + 1) % rseg], rings[i][(j + 1) % rseg]))
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    obj = new_object(name, mesh, collection, parent)
    return obj


def bevel(obj, width, segments=3):
    m = obj.modifiers.new("Bevel", "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    apply_modifiers(obj)


# ---------------------------------------------------------------- кузов


def build_body(s, mats, collection, parent):
    F, Rr = s["L"] / 2, -s["L"] / 2
    wh = s["W"] / 2

    def zone(x):
        if x >= s["cowlX"]:
            return "hood"
        if x >= s["roofFrontX"]:
            return "ws"
        if x >= s["roofBackX"]:
            return "roof"
        if x >= s["rgbX"]:
            return "rg"
        return "trunk"

    def z_top(x):
        z = zone(x)
        if z == "hood":
            t = (F - x) / (F - s["cowlX"])
            return lerp(s["hoodFrontZ"], s["cowlZ"], t * (1.25 - 0.25 * t))
        if z == "ws":
            t = (s["cowlX"] - x) / (s["cowlX"] - s["roofFrontX"])
            return lerp(s["cowlZ"], s["roofZ"], math.sin(t * math.pi / 2) ** 0.9)
        if z == "roof":
            t = (s["roofFrontX"] - x) / (s["roofFrontX"] - s["roofBackX"])
            return s["roofZ"] + 0.025 * math.sin(math.pi * t)
        if z == "rg":
            t = (s["roofBackX"] - x) / (s["roofBackX"] - s["rgbX"])
            return lerp(s["roofZ"], s["deckZ"], 1 - math.cos(t * math.pi / 2) ** 1.4)
        t = (s["rgbX"] - x) / (s["rgbX"] - Rr)
        return lerp(s["deckZ"], s["tailZ"], t)

    def w_top(x):
        z = zone(x)
        cabin = wh - s["inset"]
        if z == "hood":
            return wh - 0.07
        if z == "ws":
            t = (s["cowlX"] - x) / (s["cowlX"] - s["roofFrontX"])
            return lerp(wh - 0.07, cabin, smooth(t))
        if z == "roof":
            return cabin
        if z == "rg":
            t = (s["roofBackX"] - x) / (s["roofBackX"] - s["rgbX"])
            return lerp(cabin, wh - 0.09, smooth(t))
        return wh - 0.09

    def plan_k(x):
        """Сужение кузова к носу и корме (вид сверху)."""
        k = 1.0
        f = 0.5 if s.get("boxy") else 1.0
        if x > F - 0.5:
            k -= 0.12 * f * ((x - (F - 0.5)) / 0.5) ** 2
        if x < Rr + 0.4:
            k -= 0.07 * f * (((Rr + 0.4) - x) / 0.4) ** 2
        return k

    def z_bottom(x):
        z = s["clear"]
        f = 0.5 if s.get("boxy") else 1.0
        if x > F - 0.55:
            z += 0.13 * f * ((x - (F - 0.55)) / 0.55) ** 2
        if x < Rr + 0.45:
            z += 0.12 * f * (((Rr + 0.45) - x) / 0.45) ** 2
        return z

    xs = {round(Rr + i * s["L"] / 72, 5) for i in range(73)}
    xs |= {s["cowlX"], s["roofFrontX"], s["roofBackX"], s["rgbX"]}
    # «поддерживающие» сечения у торцов — нос и корма получаются чётче, а не «обмылком»
    xs |= {round(F - d, 5) for d in (0.012, 0.04)} | {round(Rr + d, 5) for d in (0.012, 0.04)}
    xs = sorted(xs)

    def ring_points(x):
        k = plan_k(x)
        w = wh * k
        zt = z_top(x)
        # задние кромки носа/кормы чуть ниже — мягкое скругление торцов
        if x > F - 0.12:
            zt -= 0.03 * ((x - (F - 0.12)) / 0.12)
        if x < Rr + 0.1:
            zt -= 0.03 * (((Rr + 0.1) - x) / 0.1)
        wt = min(w_top(x) * k, w - 0.03)
        zb_ = lerp(s["beltF"], s["beltR"], (F - x) / s["L"])
        zb = min(zb_, zt - 0.05)
        z0 = z_bottom(x)
        half = [
            (0.0, z0),
            (w * 0.72, z0),
            (w * 0.97, z0 + 0.05),
            (w, z0 + 0.5 * (zb - z0)),
            (w, zb - 0.07),
            (w * 0.995, zb),
            (lerp(w * 0.99, wt, 0.55), lerp(zb, zt - 0.06, 0.6)),
            (wt, zt - 0.05),
            (wt * 0.5, zt - 0.004),
            (0.0, zt),
        ]
        full = half + [(-y, z) for (y, z) in reversed(half[1:-1])]
        return [Vector((x, y, z)) for (y, z) in full]

    bm = bmesh.new()
    crease = bm.edges.layers.float.new("crease_edge")
    rings = [[bm.verts.new(p) for p in ring_points(x)] for x in xs]
    n = len(rings[0])  # 18

    order = ["body", "hood", "roof", "trunk", "bumpers", "glass", "trim"]
    mesh = bpy.data.meshes.new("Body")
    for key in order:
        mesh.materials.append(mats[key])
    idx = {k: i for i, k in enumerate(order)}

    b_pillar = lerp(s["roofFrontX"], s["roofBackX"], 0.42) if s["doors"] == 4 else None

    def face_material(xc, seg):
        z = zone(xc)
        if seg <= 4:
            if seg <= 2 and (xc > F - 0.42 or xc < Rr + 0.34):
                return "bumpers"
            if seg <= 1:
                return "trim"  # пороги и днище
            blade = s.get("sideblade")
            if blade and seg >= 2 and blade[0] <= xc <= blade[1]:
                return "trim"
            return "body"
        if seg <= 6:  # боковая часть «оранжереи»
            if z == "roof":
                if b_pillar is not None and abs(xc - b_pillar) < 0.045:
                    return "trim"
                return "glass"
            if z == "ws" and xc < s["cowlX"] - 0.14:
                return "glass"  # боковое стекло доходит до стойки лобового
            if z == "hood":
                return "hood"
            if z == "trunk" and s["hasTrunk"]:
                return "trunk"
            return "body"
        if z == "hood":
            return "hood"
        if z in ("ws", "rg"):
            return "glass"
        if z == "roof":
            return "roof"
        return "trunk" if s["hasTrunk"] else "body"

    for i in range(len(rings) - 1):
        xc = (xs[i] + xs[i + 1]) / 2
        for j in range(n):
            seg = j if j <= 8 else 17 - j
            f = bm.faces.new((rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]))
            f.material_index = idx[face_material(xc, seg)]

    # торцы: веер к центральной точке
    for ring, sign in ((rings[-1], 1), (rings[0], -1)):
        c = sum((v.co for v in ring), Vector()) / n
        c.x += 0.005 * sign
        cv = bm.verts.new(c)
        for j in range(n):
            f = bm.faces.new((ring[j], ring[(j + 1) % n], cv))
            zc = (ring[j].co.z + ring[(j + 1) % n].co.z) / 2
            f.material_index = idx["bumpers"] if zc < lerp(s["clear"], s["hoodFrontZ"], 0.55) else idx["body"]

    # складки: линия плеча и стыки капот/лобовое, крыша/заднее стекло
    bm.edges.ensure_lookup_table()
    for i in range(len(rings) - 1):
        for j in (5, 12):
            e = bm.edges.get((rings[i][j], rings[i + 1][j]))
            if e:
                e[crease] = 0.55
    # кромка торцов: у угловатых машин почти острая
    end_crease = 0.95 if s.get("boxy") else 0.6
    for ring in (rings[0], rings[-1]):
        for j in range(n):
            e = bm.edges.get((ring[j], ring[(j + 1) % n]))
            if e:
                e[crease] = end_crease
    for x_edge in (s["cowlX"], s["rgbX"]):
        i = xs.index(x_edge)
        for j in range(4, 15):
            e = bm.edges.get((rings[i][j], rings[i][(j + 1) % n]))
            if e:
                e[crease] = 0.7

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    body = new_object("Body", mesh, collection, parent)

    sub = body.modifiers.new("Subsurf", "SUBSURF")
    sub.levels = 2
    sub.render_levels = 2
    apply_modifiers(body)

    # колёсные арки
    for ax in (s["axleF"], s["axleR"]):
        r = axle_r(s, ax)
        cut = primitive("cyl", collection, None, "ArchCut", mats["trim"], seg=64)
        cut.scale = (r + 0.07, r + 0.07, s["W"] + 1)
        cut.rotation_euler = (math.pi / 2, 0, 0)
        cut.location = (ax, 0, r)
        bpy.context.view_layer.update()
        mod = body.modifiers.new("Arch", "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.object = cut
        mod.solver = "EXACT"
        mod.material_mode = "TRANSFER"  # стенки арки получают тёмный материал резака
        apply_modifiers(body)
        bpy.data.objects.remove(cut, do_unlink=True)

    shade_smooth(body, 32)
    return body, z_top, w_top


# ---------------------------------------------------------------- навесные детали


def surface_hit(body, origin, direction):
    ok, loc, normal, _ = body.ray_cast(Vector(origin), Vector(direction).normalized())
    return (loc, normal) if ok else (None, None)


def stick_box(body, collection, parent, name, mat, origin, direction, size, embed=0.012, bev=0.01):
    loc, normal = surface_hit(body, origin, direction)
    if loc is None:
        return None
    obj = primitive("cube", collection, parent, name, mat)
    obj.scale = size
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = normal.to_track_quat("X", "Z")
    obj.location = loc - normal * embed
    if bev:
        bpy.context.view_layer.update()
        apply_scale(obj)
        bevel(obj, bev, 3)
    return obj


def apply_scale(obj):
    mesh = obj.data
    for v in mesh.vertices:
        v.co = Vector((v.co.x * obj.scale.x, v.co.y * obj.scale.y, v.co.z * obj.scale.z))
    obj.scale = (1, 1, 1)


def build_wheel(s, mats, collection, parent, x, side, label):
    R, ww = axle_r(s, x), s["ww"]
    y = side * (s["W"] / 2 - ww / 2 - 0.012)
    tire = primitive("cyl", collection, parent, f"Tire_{label}", mats["tire"], seg=56)
    tire.scale = (R, R, ww)
    apply_scale(tire)
    bevel(tire, 0.06, 5)
    tire.rotation_euler = (math.pi / 2, 0, 0)
    tire.location = (x, y, R)
    shade_smooth(tire, 40)

    face = side * (ww / 2 - 0.018)
    barrel = primitive("cyl", collection, parent, f"RimBarrel_{label}", mats["trim"], seg=40)
    barrel.scale = (R * 0.66, R * 0.66, ww * 0.9)
    barrel.rotation_euler = (math.pi / 2, 0, 0)
    barrel.location = (x, y, R)

    parts = []
    lip = primitive("torus", collection, None, "lip", mats["rims"], major=R * 0.665, minor=0.022)
    lip.rotation_euler = (math.pi / 2, 0, 0)
    lip.location = (x, y + face, R)
    parts.append(lip)
    hub = primitive("cyl", collection, None, "hub", mats["rims"], seg=24)
    hub.scale = (R * 0.2, R * 0.2, 0.05)
    hub.rotation_euler = (math.pi / 2, 0, 0)
    hub.location = (x, y + face, R)
    parts.append(hub)
    spokes = 5
    for k in range(spokes):
        a = 2 * math.pi * k / spokes
        sp = primitive("cube", collection, None, "spoke", mats["rims"])
        sp.scale = (R * 0.5, 0.032, 0.06)
        sp.rotation_euler = (0, -a, 0)
        sp.location = (x + math.cos(a) * R * 0.4, y + face, R + math.sin(a) * R * 0.4)
        parts.append(sp)
    bpy.context.view_layer.update()
    rim_mesh = bpy.data.meshes.new(f"Rim_{label}")
    bm = bmesh.new()
    for p in parts:
        tmp = bmesh.new()
        tmp.from_mesh(p.data)
        tmp.transform(p.matrix_world)
        m = bpy.data.meshes.new("tmp")
        tmp.to_mesh(m)
        tmp.free()
        bm.from_mesh(m)
        bpy.data.meshes.remove(m)
        bpy.data.objects.remove(p, do_unlink=True)
    bm.to_mesh(rim_mesh)
    bm.free()
    rim_mesh.materials.append(mats["rims"])
    rim = new_object(f"Rim_{label}", rim_mesh, collection, parent)
    shade_smooth(rim, 40)


def build_details(s, mats, body, collection, parent, z_top, w_top):
    F, Rr, wh = s["L"] / 2, -s["L"] / 2, s["W"] / 2

    for side, sl in ((1, "L"), (-1, "R")):
        # фары и фонари
        stick_box(body, collection, parent, f"Headlight_{sl}", mats["head"],
                  (F + 1, side * (wh - 0.3), s.get("headZ", s["hoodFrontZ"] - 0.09)), (-1, 0, 0), (0.05, *s.get("headSize", (0.42, 0.075))), 0.02)
        stick_box(body, collection, parent, f"Taillight_{sl}", mats["tail"],
                  (Rr - 1, side * (wh - 0.3), s["tailZ"] - 0.1), (1, 0, 0), (0.05, 0.5, 0.075), 0.02)
        # зеркала
        mx = s["cowlX"] - 0.12
        mz = lerp(s["beltF"], s["beltR"], (F - mx) / s["L"]) + 0.1
        mirror = primitive("cube", collection, parent, f"Mirror_{sl}", mats["mirrors"])
        mirror.scale = (0.2, 0.17, 0.12)
        apply_scale(mirror)
        bevel(mirror, 0.045, 4)
        mirror.location = (mx, side * (wh + 0.07), mz)
        shade_smooth(mirror, 40)
        stalk = primitive("cube", collection, parent, f"MirrorArm_{sl}", mats["trim"])
        stalk.scale = (0.07, 0.12, 0.035)
        stalk.location = (mx + 0.02, side * (wh - 0.0), mz - 0.05)
        # ручки дверей
        handle_xs = [s["cowlX"] - 0.55]
        if s["doors"] == 4:
            handle_xs.append(lerp(s["roofFrontX"], s["roofBackX"], 0.42) - 0.45)
        for hx in handle_xs:
            hz = lerp(s["beltF"], s["beltR"], (F - hx) / s["L"]) - 0.12
            stick_box(body, collection, parent, f"Handle_{sl}", mats["chrome"],
                      (hx, side * (wh + 1), hz), (0, -side, 0), (0.016, 0.17, 0.03), 0.004, 0.006)

    # решётка и воздухозаборник
    stick_box(body, collection, parent, "Grille", mats["trim"],
              (F + 1, 0, s.get("grilleZ", lerp(s["clear"], s["hoodFrontZ"], 0.62))), (-1, 0, 0), (0.04, *s.get("grille", (s["W"] * 0.42, 0.13))), 0.02)
    stick_box(body, collection, parent, "Intake", mats["trim"],
              (F + 1, 0, s["clear"] + 0.12), (-1, 0, 0), (0.04, s["W"] * 0.56, 0.07), 0.02)
    stick_box(body, collection, parent, "Diffuser", mats["trim"],
              (Rr - 1, 0, s["clear"] + 0.1), (1, 0, 0), (0.04, s["W"] * 0.6, 0.06), 0.02)
    if s["tailbar"]:
        stick_box(body, collection, parent, "TailBar", mats["tail"],
                  (Rr - 1, 0, s["tailZ"] - 0.1), (1, 0, 0), (0.04, s["W"] * 0.5, 0.025), 0.02)

    # рейлинги
    if s["rails"]:
        length = (s["roofFrontX"] - s["roofBackX"]) * 0.85
        cx = (s["roofFrontX"] + s["roofBackX"]) / 2
        for side in (1, -1):
            ry = side * (s["W"] / 2 - s["inset"] - 0.07)
            loc, _ = surface_hit(body, (cx, ry, 5), (0, 0, -1))
            rz = (loc.z if loc is not None else s["roofZ"]) + 0.055
            rail = primitive("cube", collection, parent, "RoofRail", mats["trim"])
            rail.scale = (length, 0.035, 0.035)
            apply_scale(rail)
            bevel(rail, 0.012, 2)
            rail.location = (cx, ry, rz)
            for fx in (cx - length / 2 + 0.06, cx + length / 2 - 0.06):
                foot_loc, _ = surface_hit(body, (fx, ry, 5), (0, 0, -1))
                fz = foot_loc.z if foot_loc is not None else rz - 0.05
                foot = primitive("cube", collection, parent, "RailFoot", mats["trim"])
                foot.scale = (0.1, 0.04, rz - fz + 0.02)
                foot.location = (fx, ry, (rz + fz) / 2)

    # спойлер
    if s["spoiler"]:
        sx = Rr + 0.22
        loc, _ = surface_hit(body, (sx, 0, 5), (0, 0, -1))
        base_z = loc.z if loc is not None else s["tailZ"]
        wing = primitive("cube", collection, parent, "Spoiler", mats["spoiler"])
        wing.scale = (0.28, s["W"] * s.get("spoilerW", 0.78), 0.03)
        apply_scale(wing)
        bevel(wing, 0.012, 3)
        h = s.get("spoilerH", 0.12)
        wing.location = (sx, 0, base_z + h)
        shade_smooth(wing, 40)
        for side in (1, -1):
            st = primitive("cube", collection, parent, "SpoilerStand", mats["trim"])
            st.scale = (0.07, 0.025, h + 0.02)
            st.location = (sx + 0.02, side * s["W"] * 0.28, base_z + h / 2 - 0.01)
        for side in (1, -1):
            ex = primitive("cyl", collection, parent, "Exhaust", mats["chrome"], seg=24)
            ex.scale = (0.045, 0.045, 0.12)
            ex.rotation_euler = (0, math.pi / 2, 0)
            ex.location = (Rr + 0.02, side * 0.45, s["clear"] + 0.08)

    # вертикальные ламели решётки
    slats = s.get("grilleSlats", 0)
    gw, gh = s.get("grille", (s["W"] * 0.42, 0.13))
    for k in range(slats):
        y = -gw / 2 + gw * (k + 0.5) / slats
        stick_box(body, collection, parent, "GrilleSlat", mats["chrome"],
                  (F + 1, y, s.get("grilleZ", 0.8)), (-1, 0, 0), (0.06, 0.035, gh * 0.9), 0.0, 0.008)

    # расширители колёсных арок (верхняя половина тора)
    if s.get("flares"):
        for ax in (s["axleF"], s["axleR"]):
            r = axle_r(s, ax)
            for side in (1, -1):
                fl = primitive("torus", collection, parent, "ArchFlare", mats["trim"], major=r + 0.1, minor=0.055)
                bm = bmesh.new()
                bm.from_mesh(fl.data)
                bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.02], context="VERTS")
                bm.to_mesh(fl.data)
                bm.free()
                fl.scale = (1, 1, 0.6)
                fl.rotation_euler = (math.pi / 2, 0, 0)
                fl.location = (ax, side * (wh - 0.0), r)
                shade_smooth(fl, 50)

    # подножки между арками
    if s.get("sideSteps"):
        fr = s["axleF"] - axle_r(s, s["axleF"]) - 0.12
        rr = s["axleR"] + axle_r(s, s["axleR"]) + 0.12
        for side in (1, -1):
            st = primitive("cube", collection, parent, "SideStep", mats["trim"])
            st.scale = (fr - rr, 0.16, 0.05)
            apply_scale(st)
            bevel(st, 0.015, 2)
            st.location = ((fr + rr) / 2, side * (wh + 0.02), s["clear"] + 0.02)

    # запасное колесо на задней двери
    if s.get("spareWheel"):
        R = s["R"] * 0.95
        z = lerp(s["clear"], s["tailZ"], 0.55)
        loc, _ = surface_hit(body, (Rr - 1, 0, z), (1, 0, 0))
        bx = loc.x if loc is not None else Rr
        tire = primitive("cyl", collection, parent, "SpareTire", mats["tire"], seg=56)
        tire.scale = (R, R, s["ww"] * 0.9)
        apply_scale(tire)
        bevel(tire, 0.06, 5)
        tire.rotation_euler = (0, math.pi / 2, 0)
        tire.location = (bx - s["ww"] * 0.45 - 0.03, 0, z)
        shade_smooth(tire, 40)
        cover = primitive("cyl", collection, parent, "SpareCover", mats["trim"], seg=56)
        cover.scale = (R * 0.8, R * 0.8, 0.03)
        cover.rotation_euler = (0, math.pi / 2, 0)
        cover.location = (bx - s["ww"] * 0.9 - 0.04, 0, z)

    for x, xl in ((s["axleF"], "F"), (s["axleR"], "R")):
        for side, sl in ((1, "L"), (-1, "R")):
            build_wheel(s, mats, collection, parent, x, side, xl + sl)


# ---------------------------------------------------------------- сборка и экспорт


def build_car(car_id, spec, mats):
    coll = bpy.data.collections.get(car_id)
    if coll:
        for o in list(coll.objects):
            bpy.data.objects.remove(o, do_unlink=True)
    else:
        coll = bpy.data.collections.new(car_id)
        bpy.context.scene.collection.children.link(coll)
    root = bpy.data.objects.new(car_id, None)
    coll.objects.link(root)
    body, z_top, w_top = build_body(spec, mats, coll, root)
    build_details(spec, mats, body, coll, root, z_top, w_top)
    return coll, root


def export_car(coll, root, path):
    bpy.ops.object.select_all(action="DESELECT")
    for o in coll.objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=False,
    )


def main(only=None, export=True, spread=True):
    os.makedirs(OUT_DIR, exist_ok=True)
    mats = materials()
    report = []
    for i, (car_id, spec) in enumerate(CARS.items()):
        if only and car_id not in only:
            continue
        coll, root = build_car(car_id, spec, mats)
        root.location = (0, 0, 0)
        bpy.context.view_layer.update()
        if export:
            path = os.path.join(OUT_DIR, f"{car_id}.glb")
            export_car(coll, root, path)
            report.append(f"{car_id}: {os.path.getsize(path) // 1024} KB")
        if spread:
            root.location = (0, i * 2.6, 0)
    print("\n".join(report) or "built")


if __name__ == "__main__":
    main()
