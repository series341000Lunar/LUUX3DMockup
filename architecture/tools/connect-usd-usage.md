# Connect the Dots USD export

From the LUUX3DMockup root with the existing source/node_modules/three dependency, run

```powershell
node architecture/tools/connect-usd.mjs .work/flight-usd45/samples.json .work/flight-usd45
```

Replace the two arguments with the browser sample JSON and destination directory. The command creates the directory and writes or replaces ConnectTheDots.usda. The single file contains the geometry, materials, and animation. No GLB or external texture paths are needed when opening it.

- Input uses fps, start, actors and frames. The position in actors selects the matching matrices and eyes entry. id and index are stored as actorId and sourceIndex. At 30 fps the 39-second film spans 0–1169 inclusive. The standalone landmark sequence spans 1020–1169. Both use absolute time codes computed from start and the number of frames. Earlier 192-actor samples remain valid. Shots that include the Ilmin prologue carry the animated light sphere and visibility at /Connect/Signal. The glow and particle tail are rendered only in Studio.
- The original 192 actors keep their GLB name plus the zero-padded array position (for example Dot_Felipe_000). Append the 16 building actors with IDs 1000–1005, 1010–1015 and 1020–1023. For example, `{"id":1000,"name":"Dot_Todd","index":0,"instance":"OpenStudio_Todd"}` creates `/Connect/Dots/OpenStudio_Todd` using Dot_Todd geometry. Each optional instance must be a unique USD identifier starting with a letter or underscore and containing only ASCII letters, digits and underscores. Append the matching 16 matrices and eyes entries in the same order for every frame, including earlier frames.
- Signal is omitted when no frame has signal.visible set to true. If it is visible at least once, supply signal.matrix and signal.visible in every frame.
- Under /Connect/Dots each independently editable actor has Body, Eyes and optional Tint meshes. Shared class prims supply the topology, normals and linear vertex colors from editions/dots/People.glb.gz. Each mesh can override inherited data. Body and Tint receive identical world samples. Eyes receive their own absolute samples. Move the actor Xform to offset all parts together.
- Select /Connect/Camera and set the render aspect to 16:9. The vertical field of view, clipping range and camera transform are sampled for every frame. Stage units are meters with Y up. The viewer needs USD Preview Surface and displayColor support for shaded vertex colors. City geometry, background crowds and scene lighting are excluded.

## Constellation particles

At 30 fps the 45-second cut spans 0–1349. For the six-second symbol shot use start 1170 and 180 frames for 1170–1349 inclusive. The exporter keeps absolute frame numbers.

Each frame can supply an optional lights array with one entry per actor in actors order (208 for this shot). Each entry is [x, y, z, r, g, b, radius] with world coordinates and nonnegative radius in meters and linear RGB components in [0, 1]. For example, [2, 3, -1, 1, 0.8, 0.2, 0.05] gives a 10 cm wide point. Keep every entry in place even when its radius is zero. Actor IDs must be unique.

- If all frames omit lights or use null, the exporter omits /Connect/Constellation. Otherwise a single UsdGeomPoints prim holds the whole track. Missing or null frames use zero-filled arrays and invisible visibility.
- Find the particle by its actor ID in the static ids array. Edit that same array index in points, widths (diameter), primvars:displayColor and primvars:displayOpacity at the desired time samples. The defaults match the first frame.
- A zero radius sets width and opacity to zero. Positive radii use opacity one. The prim has inherited visibility when any point is active and invisible visibility otherwise. When reactivating a hidden point, update both width and opacity and check the prim visibility.
- These points carry editable color and size data. Glow and light emission depend on the renderer and shading setup.

## Mock verification

Run the local checker from the folder containing samples.json and ConnectTheDots.usda. In PowerShell, adjust the first three paths for your installation.

```powershell
$check = 'C:/_InternalProjects/LUUX3DMockup/.work/flight-usd45/check.py'
$usd = 'C:/Program Files/Autodesk/MayaUSD/Maya2026/0.33.0/mayausd/USD_0.25.5'
$maya = 'C:/Program Files/Autodesk/Maya2026/bin'
$env:PATH = "$usd/bin;$usd/lib;$maya;$env:PATH"
$env:PYTHONPATH = "$usd/lib/python"
& "$maya/mayapy.exe" -B $check
```

MayaUSD pxr passed six three-frame mocks using the project GLB. The three compatibility cases cover 192 actors, 208 with Signal and 208 without Signal. The three particle cases cover absent and null frames followed by lights alongside Signal, animated particles starting at 1170 without Signal, and all radii zero. The checker compares actor paths and metadata, inherited classes, geometry array lengths, material connections, opacity, world matrices, camera settings and Signal against the input. It also checks point IDs, interpolation, default values, per-frame visibility, positions, diameters, colors and opacity. Full-length samples and rendered appearance require separate review.
