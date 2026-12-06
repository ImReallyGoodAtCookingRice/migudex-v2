"""Create the small, exposure-balanced environment used on reflective surfaces."""
import os
from pathlib import Path
import bpy
import numpy as np

folder = Path(os.environ["MIGUDEX_WORLD_OUT"])
image = bpy.data.images.load(str(folder / "moonless_golf_1k.hdr"))
image.scale(512, 256)
pixels = np.empty(512 * 256 * 4, dtype=np.float32)
image.pixels.foreach_get(pixels)
rgb = pixels.reshape((-1, 4))[:, :3]
# Set exposure from the sky. Compress the bright clubhouse lamps separately.
rgb *= .26 / max(.0000001, float(np.percentile(rgb, 90)))
rgb[:] = rgb / (1 + rgb)
image.pixels.foreach_set(pixels)
scene = bpy.context.scene
scene.view_settings.view_transform = "Standard"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.color_mode = "RGB"
scene.render.image_settings.quality = 88
image.save_render(str(folder / "moonlight.webp"), scene=scene)
