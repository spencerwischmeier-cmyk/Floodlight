# Bakes with Cycles on the GPU what tools/bake_world.py needs from the full raw models: normals with rounded edges (bev), plain normals (nor) and close occlusion (ao), 1024 x 1024 each in the model's own uv.
# N="b0 b10 ..." blender -b -P tools/bake_world_hi.py -- <folder of b0..b19.glb and p1..p3.glb> <out folder, the HI of bake_world.py>   (b18 is the cryo sprayer, b19 the rocket battery)
