"""Build the two MIGUDEX observatory LODs using Blender's bundled Python.

Run blender -b --factory-startup --python-exit-code 1 --python scripts/observatory.py.
Blender +Y is upstage. In glTF, the camera looks down -Z from (0, 4.65, 20).
"""

from math import cos, sin, pi, radians, tau, ceil
import os
from pathlib import Path
import random

import bpy
from mathutils import Vector
import numpy as np


OUTPUT = Path(os.getenv("MIGUDEX_WORLD_OUT", Path(__file__).resolve().parents[1] / "migudex/assets/worlds"))
OUTPUT.mkdir(exist_ok=True, parents=True)
FPS = 24
LOOP = 18 * FPS


def finish(name, color, metal, rough, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    inputs = mat.node_tree.nodes["Principled BSDF"].inputs
    inputs["Base Color"].default_value = (*color, 1)
    inputs["Metallic"].default_value = metal
    inputs["Roughness"].default_value = rough
    if emission:
        inputs["Emission Color"].default_value = (*color, 1)
        inputs["Emission Strength"].default_value = emission
    return mat


def mill_surface(mat, resolution):
    """Turned microgrooves in the deck, packed as glTF metal/roughness data."""
    y, x = np.mgrid[-1:1:complex(resolution), -1:1:complex(resolution)]
    r = np.hypot(x, y)
    texture = np.ones((resolution, resolution, 4), dtype=np.float32)
    texture[:, :, 1] = .29 + .045 * np.cos(r * 77) + .079 * np.sin(r * 313)
    texture[:, :, 2] = .71 + .04 * np.cos(r * 22)
    image = bpy.data.images.new("Milled deck", width=resolution, height=resolution, alpha=False)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(texture.ravel())
    image.pack()
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    source = nodes.new("ShaderNodeTexImage")
    source.image = image
    channels = nodes.new("ShaderNodeSeparateColor")
    pbr = nodes["Principled BSDF"]
    links.new(source.outputs["Color"], channels.inputs["Color"])
    links.new(channels.outputs["Green"], pbr.inputs["Roughness"])
    links.new(channels.outputs["Blue"], pbr.inputs["Metallic"])


class Assembly:
    """All stationary pieces share draws by material. Animated parts own their pivot."""

    def __init__(self, name, low):
        self.name = name
        self.low = low
        self.vertices = []
        self.faces = []
        self.surfaces = []

    def add(self, vertices, faces, material):
        start = len(self.vertices)
        self.vertices.extend(vertices)
        for face in faces:
            self.faces.append(tuple(start + i for i in face))
            self.surfaces.append(material)

    def rail(self, material, radius, width, height, depth, start=0, end=360,
             *, orbit=False, bevel=0):
        """Sweep chamfered stock along either the turntable or the inclined sky rail."""
        b = min(width * .4, depth * .4, bevel)
        a, c = radius - width / 2, radius + width / 2
        z, h = height - depth / 2, height + depth / 2
        if b:
            profile = [(a+b, z), (c-b, z), (c, z+b), (c, h-b),
                       (c-b, h), (a+b, h), (a, h-b), (a, z+b)]
        else:
            profile = [(a, z), (c, z), (c, h), (a, h)]
        closed = end - start == 360
        steps = max(1, ceil((end - start) / (5 if self.low else 2.5)))
        vertices, faces = [], []
        size = len(profile)
        for step in range(steps if closed else steps + 1):
            t = radians(start + (end - start) * step / steps)
            for r, offset in profile:
                x, y = r * cos(t), r * sin(t)
                if orbit:
                    vertices.append((x, 1.95 + y * .21 - offset, 1.08 + y * .86 + offset * .21))
                else:
                    vertices.append((x, y * .51, offset))
        for step in range(steps):
            here = step * size
            there = ((step + 1) * size) % len(vertices)
            for i in range(size):
                j = (i + 1) % size
                faces.append((here+i, there+i, there+j, here+j))
        if not closed:
            faces.extend([range(size), range(len(vertices)-1, len(vertices)-size-1, -1)])
        self.add(vertices, faces, material)

    def blade(self, material, x, y, base, height, width, depth, lean):
        """Extruded fin with folded shoulders and a sloped crown."""
        shoulder = min(.24 * width, .065)
        w = width / 2
        profile = [(-w, -depth), (w - shoulder, -depth), (w, -depth + shoulder),
                   (w, depth), (-w, depth)]
        vertices = [(x + px, y + py, base) for px, py in profile]
        vertices.extend((x + px + lean, y + py, base + height + px * .75) for px, py in profile)
        faces = [(i, (i+1) % 5, (i+1) % 5 + 5, i+5) for i in range(5)]
        faces.extend([(4, 3, 2, 1, 0), (5, 6, 7, 8, 9)])
        self.add(vertices, faces, material)

    def object(self, textured=False):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices, [], self.faces)
        materials = list(dict.fromkeys(self.surfaces))
        for material in materials:
            mesh.materials.append(material)
        for face, material in zip(mesh.polygons, self.surfaces):
            face.material_index = materials.index(material)
            face.use_smooth = True
        mesh.set_sharp_from_angle(angle=.42)
        if textured:
            uv = mesh.uv_layers.new(name="Turned UV")
            for loop in mesh.loops:
                x, y, _ = self.vertices[loop.vertex_index]
                uv.data[loop.index].uv = (.5 + x / 12, .5 + y / 6.12)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        return obj


def turntable(low, lacquer, rim, steel, key, fill):
    deck = Assembly("Milled lacquer", low)
    deck.rail(lacquer, 2.166, 4.33, -.057, .15, bevel=.045)
    deck.rail(lacquer, 4.702, .52, -.148, .19, bevel=.042)
    deck.rail(lacquer, 5.51, .72, -.312, .18, bevel=.04)
    deck.object(textured=True)
    base = Assembly("Plinth", low)
    base.rail(rim, 4.68, 2.04, -.38, .41, bevel=.055)
    base.rail(steel, 4.352, .059, -.039, .068, bevel=.011)
    base.rail(steel, 5.008, .11, -.145, .166, bevel=.029)
    base.rail(steel, 5.875, .11, -.312, .185, bevel=.025)
    base.rail(key, 4.361, .045, -.092, .036)
    base.rail(key, 5.934, .021, -.3, .041)
    for radius, width in [(2.68, .023), (3.96, .012), (4.186, .039)]:
        base.rail(key if radius < 4 else steel, radius, width, .023, .006)
    for index in range(12):
        theta = index * 30
        base.rail(fill if index % 3 == 0 else key, 5.14, .089, -.18, .031, theta+2, theta+24)
        if not low:
            for slot in range(6):
                t = theta + 5 * slot
                base.rail(steel, 5.53, .37 if slot == 0 else .155, -.211, .01, t, t+.31)
    base.object()


def arch(low, metal, steel, key, fill):
    sky = Assembly("Meridian", low)
    for start, end in [(-9, 17), (20, 55), (60, 84), (96, 120), (125, 160), (163, 189)]:
        lamp = key if start >= 90 else fill
        sky.rail(metal, 4.68, .174, 0, .195, start, end, orbit=True, bevel=.032)
        sky.rail(steel, 4.74, .029, .103, .013, start, end, orbit=True)
        sky.rail(lamp, 4.62, .048, .104, .016, start, end, orbit=True)
        sky.rail(lamp, 4.68, .192, .011, .22, start, start + .39, orbit=True)
    for start, end in [(1, 38), (43, 61), (119, 137), (142, 179)]:
        sky.rail(steel, 5.09, .045, -.081, .051, start, end, orbit=True)
        sky.rail(fill if start < 90 else key, 5.086, .017, -.04, .016, start, end, orbit=True)
    for i in range(0, 97, 3 if low else 1):
        if 37 < i < 59:
            continue
        theta = i * 1.875
        sky.rail(steel if i % 4 else key, 4.287, .062 if i % 4 else .18,
                 .065, .018, theta, theta+.28, orbit=True)
    sky.object()


def resonators(low, dark, steel, key, fill):
    wings = Assembly("Acoustic wings", low)
    for side in (-1, 1):
        lamp = key if side < 0 else fill
        for index in range(0, 25, 2 if low else 1):
            fraction = index / 24
            x = side * (4.0 + 5.45 * fraction)
            y = 2.6 + 1.55 * cos(fraction * pi)
            peak = .68 + 3.23 * sin(pi * fraction) ** 1.86 * (.79 + .21 * cos(index * 1.12))
            lean = side * peak * .115
            width = .265 if low else .153
            wings.blade(dark, x, y, -.33, peak, width, .115, lean)
            wings.blade(steel, x+lean, y, peak-.33, .044, width, .115, 0)
            length = peak * (.52 if index % 4 == 0 else .25)
            wings.blade(lamp, x+lean*(1-length/peak), y-.127, peak-.33-length,
                        length, .042 if low else .027, .009, lean*length/peak)
        for i in range(3):
            start = 16 + i * 6
            end = 59 - i * 8
            if side == -1:
                start, end = 180 - end, 180 - start
            wings.rail(steel, 10.4 + i * .3, .074, -.23+i*.135, .103, start, end, bevel=.022)
            wings.rail(lamp, 10.396 + i*.3, .048, -.173+i*.135, .02, start, end)
    wings.object()


def satellites(low, crystal, steel, key, fill):
    rng = random.Random(494)
    for side in (-1, 1):
        parts = Assembly("Prism lift " + ("west" if side < 0 else "east"), low)
        lamp = key if side < 0 else fill
        for index, (px, py, pz, scale) in enumerate([
            (3.44, -.33, 2.12, 1.07), (5.22, 1.1, 3.68, .72), (7.35, .64, 2.32, .44),
            (2.89, .9, 3.76, .31), (4.12, .6, 1.29, .38), (7.74, 2.5, 3.34, .24),
        ]):
            if low and index >= 4:
                continue
            center = Vector((px*side, py, pz))
            tilt = side * (.11 + .21 * rng.random())
            up = Vector((tilt, -.06, 1)) * scale
            across = Vector((1, 0, -tilt)) * (.207 * scale)
            deep = Vector((0, .16*scale, 0))
            belt = [center+across*cos(t)+deep*sin(t) for t in (0, pi/2, pi, 3*pi/2)]
            for face in range(4):
                a, b = belt[face], belt[(face + 1) % 4]
                parts.add([a, b, center+up*.76], [(0, 1, 2)], steel if face == 2 else crystal)
                parts.add([a, center-up*.59, b], [(0, 1, 2)], crystal if face != 3 else steel)
                parts.add([a, b, b-up*.044, a-up*.044], [(0, 3, 2, 1)], lamp)
        lift = parts.object()
        for k in range(25):
            t = k * tau / 24
            lift.location.z = side * .155 * sin(t * 2)
            lift.rotation_euler.z = side * .048 * sin(t)
            lift.keyframe_insert(data_path="location", frame=k * LOOP // 24)
            lift.keyframe_insert(data_path="rotation_euler", frame=k * LOOP // 24)


def export(low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.frame_start = 0
    scene.frame_end = LOOP
    scene.render.fps = FPS
    key = finish("KeyLight", (.054, .88, .73), .08, .22, 1.35)
    fill = finish("FillLight", (.93, .155, .47), .08, .22, 1.35)
    metal = finish("Graphite", (.046, .072, .121), .8, .315, .07)
    lacquer = finish("Lacquer", (.046, .091, .144), .72, .27, .07)
    steel = finish("Palladium", (.455, .56, .65), 1, .235, .025)
    crystal = finish("Indigo quartz", (.12, .22, .54), .57, .135, .18)
    mill_surface(lacquer, 96 if low else 256)
    turntable(low, lacquer, metal, steel, key, fill)
    arch(low, metal, steel, key, fill)
    resonators(low, metal, steel, key, fill)
    satellites(low, crystal, steel, key, fill)
    scene.frame_set(0)
    path = OUTPUT / ("observatory-low.glb" if low else "observatory.glb")
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", export_yup=True,
                              export_animation_mode="ACTIVE_ACTIONS", export_frame_step=6,
                              export_merge_animation="ACTION", export_image_format="AUTO",
                              export_copyright="MIGUDEX | Prasant Baral")
    print(f"{path.name}: {sum(len(obj.data.loop_triangles) for obj in scene.objects)} tris, {path.stat().st_size:,} bytes")


for low_detail in (False, True):
    export(low_detail)
