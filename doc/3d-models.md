# 3D Models That Work Well in OCRA

This document covers what are the expected characteristics of a 3D asset to be used inside OCRA so that it displays correctly and can be successfully annotated. The basic assumption is that the model is a clean, professionally prepared, well-formed triangle mesh with real-world scale and a sensible origin and orientation. This assumption is motivated by the fact that many cultural institutions have precise guidelines for the creation of 3D models (like the [Italian ministry of cultural heritage](https://partecipa.gov.it/rails/active_storage/blobs/eyJfcmFpbHMiOnsibWVzc2FnZSI6IkJBaHBBckVEIiwiZXhwIjpudWxsLCJwdXIiOiJibG9iX2lkIn19--e6261f804e2816121f2408e058cf07622682c70c/M1C3_1.1.1_Linee%20guida%20per%20la%20digitalizzazione%203D_v3.pdf) or the French [Guide de numérisation 3D du ministère de la Culture pour le patrimoine culturel](https://www.culture.gouv.fr/Sites-thematiques/Patrimoine/Documentation-et-publications/Guide-de-numerisation-3D-du-ministere-de-la-Culture-pour-le-patrimoine-culturel) ou le [Guide des bonnes pratiques pour la numérisation 3D inspiré de l'étude européenne VIGIE2020/654](https://eureka3d.eu/wp-content/uploads/2026/07/AjGI-3D_DIG_GUIDELINES-T-FR-260430_1_p.pdf) or the UK [Historic England Guidance for Good Practice](https://historicengland.org.uk/images-books/publications/photogrammetric-applications-for-cultural-heritage/).  OCRA therefore is expected to follow similar practices and to support the adoption of models that meet these quality standards.

## Formats

The upload form accepts many 3D extensions, but the 3D viewer (ThreePresenter) only renders six. Any other format is stored as an asset and never shown.

| Format | Viewer | Notes |
|---|---|---|
| `.glb` | yes | **Preferred.** One self-contained file: geometry, materials and textures. Draco compression is supported. |
| `.gltf` | yes | Upload it as a `.zip` with its `.bin` and texture files. |
| `.obj` | yes | Upload it as a `.zip` with its `.mtl` and textures. A bare `.obj` loads without materials. |
| `.ply` | yes | Triangle meshes only. A texture is picked up from a `comment TextureFile <name>` header line. Vertex colours are not displayed yet. |
| `.nxs` / `.nxz` | yes | Nexus multiresolution, streamed. The right choice for very large scans. |
| `.fbx`, `.stl`, `.dae`, `.x3d`, `.3ds`, `.blend`, `.ase`, `.ifc` | **no** | Accepted at upload, not rendered. Please convert to `.glb` first (you can use either MeshLab or Blender). |

When a `.zip` holds several models, the primary one is chosen in the order `.glb` > `.gltf` > `.obj` > `.ply` > `.nxz` > `.nxs`.

## Size

- Uploads and remote imports are currently capped at 1 GiB (`MAX_UPLOAD_SIZE_BYTES`).
- `.glb`, `.gltf`, `.obj` and `.ply` are downloaded whole and held in browser memory. Keep them to a few million triangles and textures to 4096 px or less.
- Above that, in the rare case you actually have a very detailed and correctly processed model, you should build a Nexus `.nxz` (with `nxsbuild` and `nxscompress`). 
With this kind of models, the viewer streams only the detail that is in view.

## Geometry

- **Use clean triangle meshes.** Annotations are placed by casting rays onto the surface. Holes, flipped normals and duplicated layers make points and lines snap to the wrong place. A clean mesh has:
  - no duplicate vertices or faces;
  - every edge shared by at most two faces (*manifold*);
  - all faces pointing outwards (consistent normals);
  - no stray fragments floating around the object;
  - no zero-area (degenerate) triangles.

  It does not need to be closed (*watertight*), but holes should be real gaps in the object, not scanning artefacts.
- **Point clouds are not supported.** A `.ply` without faces does not render as just points and cannot be annotated inside OCRA. Mesh it first.
- **Use real-world units, ideally metres, and a sensible origin.** The model is loaded in its own coordinates, with no automatic centring or rescaling. A model far from the origin or in odd units has to be fixed through the scene transform. See [Reference Frames](./reference-frames.md).
- **Avoid extremely large meshes in `.glb` or `.gltf`.** These formats are held entirely in browser memory, which can lead to performance issues. Use `.nxz` for very large models.
- **Prefer one mesh per object.** One asset per physical object keeps annotations tied to the right `referenceId`.

## Quick checklist

1. Clean triangle mesh, normals consistent, no stray fragments.
2. Real-world scale, origin near the object.
3. Export as `.glb` with embedded textures, or as `.nxz` for very large scans.
4. Upload. If the viewer stays empty, check the format table above.

## Further reading

Beginner material, most of it from the 3D-printing world, where the same notions of a clean mesh apply.

- [Meshes 101](https://ms-kb.msd.unimelb.edu.au/next-lab/3d-printing/key-techniques/mesh-techniques/meshes-101) (University of Melbourne): what vertices, faces, normals and manifold edges are.
- [What is a non-manifold mesh and how to fix it](https://www.blendernation.com/2019/10/06/what-is-a-non-manifold-mesh-and-how-to-fix-it/) (BlenderNation, video): a short visual explanation.
- [MeshLab Basics](https://www.youtube.com/playlist?list=PL8B1E816EAE236B4D) (video playlist): short MeshLab tutorials. More playlists, including one on cleaning, are linked from [meshlab.net](https://www.meshlab.net/).
- [Cleaning 3D meshes in MeshLab](https://www.vrwiki.cs.brown.edu/vr-modeling-software/modeling-tutorials/meshlab-cleaning-3d-meshes) (Brown VR wiki): a step-by-step text guide.
- [How to clean and optimize 3D scans in MeshLab](https://poly.cam/blog/how-to-clean-optimize-3d-scans-in-meshlab-polycam-export-tutorial-polycam) (Polycam): cleaning and decimating a photogrammetry scan.
- [How to make your scans look great on Sketchfab](https://sketchfab.com/blogs/community/how-to-make-your-scans-look-great-on-sketchfab) (Sketchfab): preparing scans for web viewers, including polygon budgets and textures.
- [3D Print Toolbox](https://docs.blender.org/manual/en/4.1/addons/mesh/3d_print_toolbox.html) (Blender manual): automatic checks for holes, non-manifold edges, flipped normals and degenerate faces.
