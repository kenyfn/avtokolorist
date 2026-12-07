"""Подготовка моделей с Sketchfab для АвтоКолориста.

Модель импортируется в отдельную коллекцию (например, через MCP for Blender → import_asset), затем:

    import runpy
    ns = runpy.run_path("scripts/blender/prepare_sketchfab.py", run_name="prep")
    ns["prepare"]("SK_ferrari-f40", ns["CARS"]["ferrari-f40"])          # подготовка
    ns["export"]("SK_ferrari-f40", "ferrari-f40")                        # GLB в public/models

Что делает prepare():
  1. объединяет все меши коллекции в один объект, применяет трансформации;
  2. разворачивает машину носом к +X, ставит на землю, центрирует;
  3. удаляет грани с эмблемами/шильдиками (материалы из списка `remove`);
  4. делит грани кузовной краски на детали по зонам и называет материалы
     Paint_Body / Paint_Hood / Paint_Roof / Paint_Trunk / Paint_Bumpers / Paint_Mirrors / Paint_Spoiler;
  5. отделяет диски от шин (Paint_Rims) по радиусу от оси колеса;
  6. уменьшает текстуры до 1024 px.
"""

import math
import os

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.normpath(os.path.join(HERE, "..", "..", "public", "models"))

PART_COLORS = {
    "Paint_Body": (0.75, 0.05, 0.05),
    "Paint_Hood": (0.05, 0.6, 0.1),
    "Paint_Roof": (0.05, 0.2, 0.8),
    "Paint_Trunk": (0.8, 0.6, 0.0),
    "Paint_Bumpers": (0.6, 0.0, 0.7),
    "Paint_Mirrors": (0.0, 0.7, 0.7),
    "Paint_Spoiler": (0.9, 0.4, 0.0),
    "Paint_Rims": (0.8, 0.8, 0.8),
}

# Зоны задаются в нормированных координатах машины:
#   u — вдоль (0 = задний край, 1 = передний), v — поперёк (0 = ось, 1 = борт), h — высота (0..1),
#   nz — вертикальная составляющая нормали грани.
CARS = {
    # Ferrari F40 — ddiaz-design, CC BY 4.0
    "ferrari-f40": {
        "sketchfab": "80b0cdeb364b4223a006f3be12f16dc4", "length": 4.36,
        "front": "-Y",  # куда смотрит нос в исходной модели
        "paint": ["Paint_Material", "Coloured_Material"],
        "wheel": ["Wheel1A"],
        "remove": ["BadgeA", "ManufacturerPlate"],
        "hood": {"u": (0.66, 0.93), "h": (0.35, 1), "nz": 0.3},
        "roof": {"u": (0.30, 0.62), "h": (0.86, 1), "nz": 0.5},
        "trunk": {"u": (0.06, 0.30), "h": (0.55, 0.85), "nz": 0.35},
        "bumpers": [{"u": (0.94, 1), "h": (0, 0.5)}, {"u": (0, 0.05), "h": (0, 0.55)}],
        "mirrors": {"u": (0.55, 0.68), "v": (0.78, 1.2), "h": (0.6, 0.9)},
        "spoiler": {"u": (0, 0.14), "h": (0.78, 1.0)},
    },
    # Audi R8 (2008) — niev, CC BY 4.0
    "audi-r8": {
        "sketchfab": "b708a43babc64830943cd4525a31e414", "length": 4.43,
        "front": "+Y", "paint": ["Paint1Mtl"], "rims": ["Wheelblpivotrim"],
        "hood": {"u": (0.68, 1), "h": (0.35, 1), "nz": 0.3},
        "roof": {"u": (0.35, 0.62), "h": (0.86, 1), "nz": 0.5},
        "trunk": {"u": (0.04, 0.28), "h": (0.5, 0.95), "nz": 0.3},
        "bumpers": [{"u": (0.9, 1), "h": (0, 0.6), "nzmax": 0.5}, {"u": (0, 0.05), "h": (0, 0.6)}],
    },
    # Toyota Land Cruiser 200 (2010) — niev, CC BY 4.0
    "toyota-lc200": {
        "sketchfab": "91d1e1d8e6914417b613e3b743abe1fe", "length": 4.95,
        "front": "-Y", "paint": ["carpaint"], "rims": ["rim."], "decimate": 0.2, "keep": ["glass"],
        "hood": {"u": (0.72, 0.95), "h": (0.45, 1), "nz": 0.35},
        "roof": {"u": (0.1, 0.62), "h": (0.9, 1), "nz": 0.5},
        "trunk": {"u": (0, 0.06), "h": (0.35, 0.9)},
        "bumpers": [{"u": (0.9, 1), "h": (0, 0.48), "nzmax": 0.6}, {"u": (0, 0.05), "h": (0, 0.35)}],
        "logos": [{"u": (0.97, 1), "v": (0, 0.12), "h": (0.47, 0.57)},
                  {"u": (0, 0.035), "v": (0, 0.12), "h": (0.6, 0.68)},
                  {"u": (0, 0.025), "v": (0, 0.4), "h": (0.53, 0.58)}],
        "mirrors": "auto",
    },
    # Toyota Land Cruiser Prado (2013) — Romanov13, CC BY 4.0
    "toyota-prado-150": {
        "sketchfab": "8d2aa08e92da4c698ef922a71bae8729", "length": 4.78,
        "front": "+X", "paint": ["Body11Mtl", "F1Mtl", "Body21Mtl"], "rims": ["Body231Mtl"],
        "hood": {"u": (0.74, 1), "h": (0.45, 1), "nz": 0.35},
        "roof": {"u": (0.1, 0.62), "h": (0.9, 1), "nz": 0.5},
        "trunk": {"u": (0, 0.06), "h": (0.35, 0.9)},
        "bumpers": [{"u": (0.88, 1), "h": (0, 0.5), "nzmax": 0.6}, {"u": (0, 0.08), "h": (0, 0.4)}],
        "logos": [{"u": (0.975, 1), "v": (0, 0.12), "h": (0.46, 0.59)},
                  {"u": (0.02, 0.05), "v": (0, 0.12), "h": (0.62, 0.7)},
                  {"u": (0.02, 0.045), "v": (0, 0.3), "h": (0.59, 0.635)}],
        "mirrors": "auto",
    },
    # Обобщённый седан без марки — mmcworks, CC BY 4.0
    "demo-sedan": {
        "sketchfab": "58c33766470d46e7b2aed542650494e5", "length": 4.75,
        "front": "-Y", "paint": ["Car_Paint"],
        "by_object": {"Paint_Hood": ["hood_"], "Paint_Trunk": ["trunk_"],
                      "Paint_Bumpers": ["bumper-front_", "bumper-rear_"],
                      "Paint_Mirrors": ["side-mirror-l_", "side-mirror-r_"],
                      "Paint_Rims": ["generic-wheel"]},
        "roof": {"u": (0.25, 0.7), "h": (0.88, 1), "nz": 0.5},
    },
    # Обобщённый хэтчбек без марки — zerohitbox7, Sketchfab Free Standard
    # (перед подготовкой удалить объект Circle — подиум из исходной сцены)
    "demo-hatchback": {
        "sketchfab": "9d21deaa0174412283965baf323133a1", "length": 3.95,
        "front": "-Y", "paint": ["car_body"],
        "by_object": {"Paint_Trunk": ["Trunk.002"], "Paint_Rims": ["Tire_Black Metallic", "Tire.002_colors"]},
        "hood": {"u": (0.7, 1), "h": (0.4, 1), "nz": 0.35},
        "roof": {"u": (0.1, 0.68), "h": (0.74, 1), "nz": 0.5},
        "bumpers": [{"u": (0.9, 1), "h": (0, 0.45), "nzmax": 0.6}, {"u": (0, 0.07), "h": (0, 0.4), "nzmax": 0.6}],
    },
}


def _ctx_objects(objs, active):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = active


def _mat_matches(mat, keys):
    return mat is not None and any(k.lower() in mat.name.lower() for k in keys)


def assign_by_object(meshes, spec, pnames):
    """Если в модели детали — отдельные объекты (hood, trunk, bumper…), красим их точно по именам."""
    rules = spec.get("by_object") or {}
    for o in meshes:
        names = (o.name + " " + pnames.get(o.name, "")).lower()
        for part, patterns in rules.items():
            if not any(pt.lower() in names for pt in patterns):
                continue
            mat = _part_material(part, None)
            if not o.material_slots:
                continue
            for i, slot in enumerate(o.material_slots):
                if part == "Paint_Rims" or _mat_matches(slot.material, spec["paint"]):
                    slot.material = mat
            break


def join_collection(col_name, spec=None):
    col = bpy.data.collections[col_name]
    col.hide_viewport = False
    lc = bpy.context.view_layer.layer_collection.children.get(col_name)
    if lc:
        lc.exclude = False
        lc.hide_viewport = False
    meshes = [o for o in col.all_objects if o.type == "MESH"]
    others = [o for o in col.all_objects if o.type != "MESH"]
    pnames = {o.name: (o.parent.name if o.parent else "") for o in meshes}
    for o in meshes:
        o.hide_set(False)
        o.hide_viewport = False
        mw = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = mw
        if o.data.users > 1:
            o.data = o.data.copy()
    if spec:
        assign_by_object(meshes, spec, pnames)
    _ctx_objects(meshes, meshes[0])
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    bpy.ops.object.join()
    car = bpy.context.view_layer.objects.active
    car.name = col_name.replace("SK_", "") + "_body"
    for o in others:
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(col.children):
        bpy.data.collections.remove(c)
    if car.name not in col.objects:
        for c in car.users_collection:
            c.objects.unlink(car)
        col.objects.link(car)
    return car


def orient(car, front):
    rot = {"+X": 0, "-X": math.pi, "+Y": -math.pi / 2, "-Y": math.pi / 2}[front]
    car.data.transform(Matrix.Rotation(rot, 4, "Z"))
    vs = [v.co for v in car.data.vertices]
    mn = Vector((min(v.x for v in vs), min(v.y for v in vs), min(v.z for v in vs)))
    mx = Vector((max(v.x for v in vs), max(v.y for v in vs), max(v.z for v in vs)))
    car.data.transform(Matrix.Translation(Vector((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))))
    car.location = (0, 0, 0)
    car.rotation_euler = (0, 0, 0)
    car.scale = (1, 1, 1)
    return (mx - mn)


def _in(rng, val):
    return rng is None or rng[0] <= val <= rng[1]


def _zone_hit(zone, u, v, h, nz):
    if zone is None or isinstance(zone, str):
        return False
    zones = zone if isinstance(zone, list) else [zone]
    for z in zones:
        if (_in(z.get("u"), u) and _in(z.get("v"), v) and _in(z.get("h"), h)
                and z.get("nz", -2) <= nz <= z.get("nzmax", 2)):
            return True
    return False


def _part_material(name, template):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
    bsdf = next((n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if bsdf:
        c = PART_COLORS.get(name, (0.7, 0.7, 0.7))
        bsdf.inputs["Base Color"].default_value = (*c, 1)
        bsdf.inputs["Metallic"].default_value = 0.3
        bsdf.inputs["Roughness"].default_value = 0.3
    return mat


def _slot(car, mat):
    for i, s in enumerate(car.material_slots):
        if s.material == mat:
            return i
    car.data.materials.append(mat)
    return len(car.material_slots) - 1


def _islands(faces):
    """Связные куски граней. Сетки моделей часто не сварены, поэтому грани связываются
    по совпадающим координатам вершин, а не по рёбрам."""
    def key(co):
        return (round(co.x, 3), round(co.y, 3), round(co.z, 3))

    by_key = {}
    for f in faces:
        for v in f.verts:
            by_key.setdefault(key(v.co), []).append(f)
    seen = set()
    for f0 in faces:
        if f0.index in seen:
            continue
        island, stack = [], [f0]
        seen.add(f0.index)
        while stack:
            f = stack.pop()
            island.append(f)
            for v in f.verts:
                for g in by_key[key(v.co)]:
                    if g.index not in seen:
                        seen.add(g.index)
                        stack.append(g)
        yield island


def _auto_mirrors(bm, idx, L, W, H, max_size=0.42):
    """Зеркала = небольшие отдельные «острова» кузовной краски сбоку на уровне стёкол."""
    paint = {idx[n] for n in idx if n not in ("Paint_Rims",)}
    n = 0
    for island in _islands([f for f in bm.faces if f.material_index in paint]):
        pts = [v.co for f in island for v in f.verts]
        ext = max(max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3))
        cy = sum(abs(p.y) for p in pts) / len(pts)
        cz = sum(p.z for p in pts) / len(pts)
        cu = (sum(p.x for p in pts) / len(pts) + L / 2) / L
        if ext < max_size and cy / (W / 2) > 0.7 and 0.45 < cz / H < 0.9 and 0.5 < cu < 0.85:
            for f in island:
                f.material_index = idx["Paint_Mirrors"]
            n += len(island)
    return n


def _logo_islands(bm, zones, L, W, H, max_size=0.4):
    """Эмблемы/надписи: небольшие отдельные куски, целиком лежащие в заданной зоне."""
    out = []
    for island in _islands(list(bm.faces)):
        pts = [v.co for f in island for v in f.verts]
        ext = max(max(p[i] for p in pts) - min(p[i] for p in pts) for i in range(3))
        if ext > max_size:
            continue
        ok = all(_zone_hit(zones, (p.x + L / 2) / L, abs(p.y) / (W / 2), p.z / H, 0) for p in pts)
        if ok:
            out.extend(island)
    return out


def split_parts(car, spec, size):
    me = car.data
    L, W, H = size.x, size.y, size.z
    slot_mats = [s.material for s in car.material_slots]
    paint_idx = {i for i, m in enumerate(slot_mats) if _mat_matches(m, spec["paint"])}
    wheel_idx = {i for i, m in enumerate(slot_mats) if _mat_matches(m, spec.get("wheel", []))}
    remove_idx = {i for i, m in enumerate(slot_mats) if _mat_matches(m, spec.get("remove", []))}
    # материалы, которые целиком являются дисками (если в модели они уже отделены от шин)
    # детали, уже назначенные по именам объектов, зоны не перекрашивают
    preset = set(spec.get("by_object") or {}) - {"Paint_Body"}
    paint_idx |= {i for i, m in enumerate(slot_mats) if m is not None and m.name in preset}
    rimmat_idx = {i for i, m in enumerate(slot_mats) if _mat_matches(m, spec.get("rims", []))}

    names = ["Paint_Body", "Paint_Hood", "Paint_Roof", "Paint_Trunk", "Paint_Bumpers",
             "Paint_Mirrors", "Paint_Spoiler", "Paint_Rims"]
    idx = {n: _slot(car, _part_material(n, None)) for n in names}

    bm = bmesh.new()
    bm.from_mesh(me)
    bm.faces.ensure_lookup_table()

    # колёса: центры по четвертям, радиус — по габариту колёсных граней
    wheel_faces = [f for f in bm.faces if f.material_index in wheel_idx]
    quads = {}
    for f in wheel_faces:
        c = f.calc_center_median()
        quads.setdefault((c.x > 0, c.y > 0), []).append(f)
    wheels = {}
    for k, fs in quads.items():
        pts = [v.co for f in fs for v in f.verts]
        cx = (min(p.x for p in pts) + max(p.x for p in pts)) / 2
        cz = (min(p.z for p in pts) + max(p.z for p in pts)) / 2
        r = (max(p.z for p in pts) - min(p.z for p in pts)) / 2
        wheels[k] = (cx, cz, r)

    rim_ratio = spec.get("rim_ratio", 0.74)
    to_delete = []
    counts = {}
    for f in bm.faces:
        mi = f.material_index
        if mi in remove_idx:
            to_delete.append(f)
            continue
        c = f.calc_center_median()
        if mi in rimmat_idx:
            f.material_index = idx["Paint_Rims"]
            continue
        if mi in wheel_idx:
            cx, cz, r = wheels[(c.x > 0, c.y > 0)]
            d = math.hypot(c.x - cx, c.z - cz)
            if d < rim_ratio * r:
                f.material_index = idx["Paint_Rims"]
            continue
        if mi not in paint_idx:
            continue
        if preset and slot_mats[mi] is not None and slot_mats[mi].name in preset:
            counts[slot_mats[mi].name] = counts.get(slot_mats[mi].name, 0) + 1
            continue
        u = (c.x + L / 2) / L
        v = abs(c.y) / (W / 2)
        h = c.z / H
        nz = f.normal.z
        part = "Paint_Body"
        for key, name in (("mirrors", "Paint_Mirrors"), ("spoiler", "Paint_Spoiler"),
                          ("bumpers", "Paint_Bumpers"), ("roof", "Paint_Roof"),
                          ("hood", "Paint_Hood"), ("trunk", "Paint_Trunk")):
            if _zone_hit(spec.get(key), u, v, h, nz):
                part = name
                break
        f.material_index = idx[part]
        counts[part] = counts.get(part, 0) + 1
    if spec.get("logos"):
        logo = _logo_islands(bm, spec["logos"], L, W, H)
        have = set(to_delete)
        to_delete.extend(f for f in logo if f not in have)
    if spec.get("mirrors") == "auto":
        counts["Paint_Mirrors"] = _auto_mirrors(bm, idx, L, W, H)
    if to_delete:
        bmesh.ops.delete(bm, geom=to_delete, context="FACES")
    bm.to_mesh(me)
    bm.free()
    me.update()
    # пустые слоты убираем
    _ctx_objects([car], car)
    bpy.ops.object.material_slot_remove_unused()
    return counts, len(to_delete)


def shrink_textures(max_px=1024):
    n = 0
    for img in bpy.data.images:
        if img.size[0] > max_px or img.size[1] > max_px:
            k = max_px / max(img.size)
            img.scale(max(1, int(img.size[0] * k)), max(1, int(img.size[1] * k)))
            n += 1
    return n


def decimate_except_paint(car, ratio, keep):
    """Тяжёлые модели упрощаем, чтобы GLB быстро грузился на телефоне.
    Кузовную краску не трогаем: на ней упрощение даёт заметные волны в отражениях."""
    _ctx_objects([car], car)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="DESELECT")
    for i, s in enumerate(car.material_slots):
        if _mat_matches(s.material, keep):
            car.active_material_index = i
            bpy.ops.object.material_slot_select()
    bpy.ops.mesh.select_all(action="INVERT")
    bpy.ops.mesh.separate(type="SELECTED")
    bpy.ops.object.mode_set(mode="OBJECT")
    rest = next(o for o in bpy.context.selected_objects if o != car)
    mod = rest.modifiers.new("Decimate", "DECIMATE")
    mod.ratio = ratio
    mod.use_collapse_triangulate = True
    _ctx_objects([rest], rest)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    _ctx_objects([car, rest], car)
    bpy.ops.object.join()


def prepare(col_name, spec):
    car = join_collection(col_name, spec)
    if spec.get("decimate"):
        decimate_except_paint(car, spec["decimate"], spec["paint"] + spec.get("keep", []))
    size = orient(car, spec["front"])
    counts, removed = split_parts(car, spec, size)
    shrunk = shrink_textures()
    print(f"{car.name}: size {size.x:.2f}x{size.y:.2f}x{size.z:.2f} m, faces {len(car.data.polygons)}, "
          f"parts {counts}, removed {removed} logo faces, shrunk {shrunk} textures")
    return car


def export(col_name, car_id, draco=False):
    col = bpy.data.collections[col_name]
    objs = [o for o in col.all_objects if o.type == "MESH"]
    _ctx_objects(objs, objs[0])
    path = os.path.join(OUT_DIR, f"{car_id}.glb")
    kw = dict(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_extras=False,
        export_image_format="JPEG",
        export_jpeg_quality=80,
    )
    if draco:
        kw.update(export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    try:
        bpy.ops.export_scene.gltf(**kw)
    except TypeError:
        kw.pop("export_jpeg_quality", None)
        bpy.ops.export_scene.gltf(**kw)
    print(f"{car_id}: {os.path.getsize(path) // 1024} KB")
    return path
