# Kendari and Ventrus exterior elevations

The source is the full-detail shared GLB in public/models/ships. Its decompressed SHA-256 is 683082a30dae5d4e36f4343508c263dcd5ee935eeec52110ef3802458bf70a30. Coordinates and instances come from Blender's glTF importer. Each view uses a parallel camera and uniform magnification. The bow faces left in the plan and side views.

## Reference and pen

In the Mograth Frigate sheet the complete inset occupies x 17.48–200.41 and y 43.59–134.18 of the 612 × 792 page, including strokes. It comprises 143 stroked paths, 73 white fills and five dark fills. The source matrix reflects y and translates the origin. Its two singular values are both 1, so the authored .324 stroke remains .324 sheet units in either direction. The reference uses #231f20, butt caps, miter joins and a miter limit of 4. The white fills hide contour intersections. Curved panels use cubic Béziers. No thicker outline is required. The Centurion also uses .324, while the Vorchan and Primus use finer strokes.

## Rebuild

From the repository root, with Blender 4.3 and Python GDAL/OGR available to Blender:

    d=ship-imports/kendari-ventrus/illustration
    blender -b -P "$d/project.py" -- public/models/ships/centauri-kendari-ventrus.glb.gz "$d/Kendari_SCS_line_art_v2.svg"
    python "$d/place.py" public/images/kendari*.svg public/images/ventrus*.svg
    inkscape "$d/Kendari_SCS_line_art_v2.svg" -w 1188 -o "$d/Kendari_SCS_line_art_v2.png"

The triangle union supplies each uninterrupted external outline. A world-space BVH tests visibility along candidate creases, silhouettes and material boundaries. Collinear face boundaries disappear. Visible edges are welded into chains, simplified in sheet units and given cubic handles along shallow turns. Longer contours take precedence over closely spaced bevels. Remaining tiny recessed details can resolve as separate short strokes at enlargement. The projection is transparent and the hidden geometry has already been removed.

Placement translates the 198 × 105 drawing by (10, 36) without scaling it. The live PDF reconstruction includes the inset before font outlining, and historical period derivation inherits it from the upgraded source sheet. The placement command can also be rerun after a fresh external import. For another hull, select its axes and target view rectangles from the appropriate original sheet and review contours and pen width at publication size before assigning a placement.

The two comparison PNGs use one and five pixels per sheet unit respectively. The original V1 retains its own view arrangement. The source Mograth artwork uses white occluding polygons, so compare ink darkness on white rather than comparing alpha coverage. At five pixels per unit, the equivalent black areas are 638 square sheet units for Mograth and 579 for Kendari V2.
