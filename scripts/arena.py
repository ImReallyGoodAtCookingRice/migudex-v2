"""Generate the two night-court LODs with Blender's background Python API."""
import math
import os
import random
from collections import defaultdict
from pathlib import Path

import bpy
from math import cos, sin, tau

OUTPUT = Path(os.environ.get("MIGUDEX_WORLD_OUT", Path(__file__).resolve().parents[1] / "migudex/assets/worlds"))
OUTPUT.mkdir(exist_ok=True, parents=True)


def material(name, rgb, metal=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    color = tuple((v / 255) ** 2.2 for v in bytes.fromhex(rgb)) + (1,)
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = .33 if metal else .55
    if emission:
        bsdf.inputs["Emission Color"].default_value = color
        bsdf.inputs["Emission Strength"].default_value = emission
    return mat


class Batch:
    """Group repeated architectural parts by material before exporting."""
    def __init__(self):
        self.buckets = defaultdict(lambda: ([], []))

    def face(self, mat, vertices):
        verts, faces = self.buckets[mat]
        faces.append(tuple(range(len(verts), len(verts) + len(vertices))))
        verts.extend(vertices)

    def box(self, mat, x, y, z, w, d, h, angle=0):
        c, s = cos(angle), sin(angle)
        corners = [(x + a*w*c - b*d*s, y + a*w*s + b*d*c, level)
                   for level in (z, z + h) for a, b in ((-.5,-.5), (.5,-.5), (.5,.5), (-.5,.5))]
        for face in ((3,2,1,0), (4,5,6,7), (0,1,5,4), (1,2,6,5), (2,3,7,6), (3,0,4,7)):
            self.face(mat, [corners[i] for i in face])

    def lathe(self, mat, x, profile, start=0, end=tau, steps=64):
        """Sweep a beveled radial cross section. An open profile omits hidden faces."""
        for i in range(steps+1):
            a = start + (end-start) * i / steps
            row = [(x + r*cos(a), r*sin(a), z) for r, z in profile]
            if i:
                for j in range(len(row)-1):
                    self.face(mat, [prev[j], row[j], row[j+1], prev[j+1]])
            prev = row

    def band(self, mat, x, radius, width, z, **arc):
        self.lathe(mat, x, [(radius,z), (radius-width,z)], **arc)

    def commit(self, prefix):
        for mat, (verts, faces) in self.buckets.items():
            mesh = bpy.data.meshes.new(prefix + mat.name)
            mesh.from_pydata(verts, [], faces)
            mesh.materials.append(mat)
            obj = bpy.data.objects.new(mesh.name, mesh)
            bpy.context.collection.objects.link(obj)
            yield obj


def generate(low):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 24
    scene.frame_start, scene.frame_end = 0, 480
    segments = 56 if low else 112
    randomizer = random.Random(810)
    court = Batch()
    ink = material("Obsidian", "152748", .36)
    rim = material("Titanium", "647698", .61)
    floor = material("Basalt", "20375d", .45)
    night = material("Skyline", "142040", .16)
    rail = material("Indigo", "526fc0", emission=.7)
    pearl = material("Pearl", "ceeaff", emission=1.8)
    home = material("Home", "58eada", emission=1.3)
    away = material("Away", "ff81c1", emission=1.3)
    seats = [material("CrowdBlue", "778fe3", emission=.68),
             material("CrowdLavender", "b99aef", emission=.67), rail, pearl]

    # The recessed court is assembled from wedge plates with a centre medallion.
    court.box(ink, 0, 0, -.8, 46, 46, .25)
    for i in range(24):
        court.band(floor, 0, 9.8, 8.97, -.52, start=i*tau/24+.004, end=(i+1)*tau/24-.004, steps=4)
    for radius in [1.06, 5.92, 6.24, 7.88]:
        court.band(rail, 0, radius, .022, -.50, steps=segments)
    for side, light in [(-1,home),(1,away)]:
        centre = side * 3.27
        court.lathe(ink, centre, [(2.60,-.54),(2.60,-.44),(2.46,-.33),(2.39,-.09),
                                  (2.31,0),(.001,0)], steps=segments)
        court.lathe(rim, centre, [(2.46,-.22),(2.46,-.16),(2.34,-.03),(2.29,.01),
                                  (2.17,.01)], steps=segments)
        court.lathe(light, centre, [(2.45,-.3),(2.45,-.235)], steps=segments)
        court.band(light, centre, 2.26, .076, .025, steps=segments)
        court.band(floor, centre, 2.13, 2.129, .013, steps=segments)
        court.band(light, centre, 1.73, .027, .022, steps=segments)
        court.band(rim, centre, 1.65, .012, .023, steps=segments)
        for i in range(12):
            a = i * tau/12
            court.lathe(rim, centre, [(2.64,-.5),(2.63,-.42),(2.48,-.32)],
                        start=a, end=a+.40, steps=4)
        rotor = Batch()
        for i in range(8):
            a = i*tau/8
            rotor.band(light, 0, 2.05, .075, .026, start=a, end=a+.38, steps=5)
            if not low:
                for j in range(5):
                    b = a + .43 + j*.062
                    rotor.band(light, 0, 2.05, .12, .026, start=b, end=b+.013, steps=1)
        for obj in rotor.commit("Orbit"):
            obj.location.x = centre
            for frame in range(0, 481, 120):
                obj.rotation_euler.z = side*tau*frame/480
                obj.keyframe_insert("rotation_euler", frame=frame)
            for layer in obj.animation_data.action.layers:
                for strip in layer.strips:
                    for bag in strip.channelbags:
                        for curve in bag.fcurves:
                            for key in curve.keyframe_points:
                                key.interpolation = 'LINEAR'

    # Rear amphitheatre. Emissive seat quads are batched, never per-seat objects.
    for tier in range(3):
        r, h = 8.35 + tier*1.43, -.32 + tier*.97
        arc = dict(start=-.3, end=math.pi+.3, steps=segments)
        court.lathe(ink, 0, [(r+1.42,h+.98),(r,h+.92),(r-.12,h+.78),(r-.12,h-.23)], **arc)
        court.lathe(rail, 0, [(r-.14,h+.84),(r-.14,h+.78)], **arc)
        if not low:
            court.lathe(rim, 0, [(r-.145,h+.74),(r-.145,h+.66)], **arc)
        for row in range(2 if low else 4):
            for i in range(86 if low else 175):
                a = math.pi * (i+randomizer.uniform(-.25,.25))/(86 if low else 175)
                if i%12 == 0 or randomizer.random()<.24:
                    continue
                offset = row*(.28 if low else .143)
                x,y,z = (r-.16)*cos(a),(r-.16)*sin(a),h+.05+offset
                size = randomizer.uniform(.022,.066)
                dx,dy = size*sin(a), -size*cos(a)
                court.face(randomizer.choice(seats), [(x-dx,y-dy,z),(x+dx,y+dy,z),
                            (x+dx,y+dy,z+size),(x-dx,y-dy,z+size)])

    for i in range(17):
        a = i*math.pi/16
        x,y = 11.5*cos(a), 11.5*sin(a)
        height = 4.45 if i % 2 == 0 else 3.5
        court.box(ink, x,y,-.1,.54,.53,height,a)
        court.box(home if x<0 else away, x-.28*cos(a),y-.28*sin(a),2.5,.042,.105,height-2.77,a)
        if i%2 == 0:
            court.box(rim,x,y,height-.21,.74,1.91,.26,a)
            for j in range(-2,3):
                court.box(pearl,x-.395*cos(a)-j*.36*sin(a),y-.395*sin(a)+j*.36*cos(a),
                          height-.155,.078,.288,.136,a)
    # Distant towers sit above the stadium rim, with staggered illuminated slits.
    for i in range(18 if low else 36):
        x, y = randomizer.uniform(-20,20), randomizer.uniform(14,22)
        height = randomizer.uniform(3,8)
        width = randomizer.uniform(.66,1.7)
        court.box(night, x,y,0,width,1,height)
        court.box(rail,x,y-.51,height-.13,width*.8,.03,.045)
        if not low:
            for j in range(4):
                court.box(randomizer.choice(seats),x+width*.26,y-.52,height-.4-.34*j,width*.16,.04,.05)
    list(court.commit("Court"))
    scene.frame_set(0)
    path = OUTPUT / ("arena-low.glb" if low else "arena.glb")
    bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', export_yup=True,
        export_animations=True, export_animation_mode='SCENE', export_force_sampling=True,
        export_frame_step=5, export_cameras=False, export_lights=False)
    print(path, path.stat().st_size, 'bytes')


for low_detail in (True, False):
    generate(low_detail)
