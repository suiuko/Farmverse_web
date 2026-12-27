"""Build the public web catalog from the verified farm and sensor ZIP releases.

Usage: python tools/build_library.py PATH_TO_ZIPS
Requires Python 3.11+, numpy and usd-core. No farm source checkout is required.
"""
import base64
import csv
import gzip
import hashlib
import json
import sys
import tempfile
import zipfile
from pathlib import Path

import numpy as np
from pxr import Usd, UsdGeom, UsdShade

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets/models'
PLATFORM = ROOT / 'platform'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def js(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'), allow_nan=False)


def mesh_parts(usd):
    stage = Usd.Stage.Open(str(usd))
    for prim in stage.Traverse():
        if not prim.IsA(UsdGeom.Mesh):
            continue
        mesh = UsdGeom.Mesh(prim)
        assert set(mesh.GetFaceVertexCountsAttr().Get()) == {3}
        ids = np.asarray(mesh.GetFaceVertexIndicesAttr().Get())
        transform = np.asarray(mesh.ComputeLocalToWorldTransform(Usd.TimeCode.Default()))
        pos = np.asarray(mesh.GetPointsAttr().Get()) @ transform[:3, :3] + transform[3, :3]
        assert mesh.GetNormalsInterpolation() == 'vertex'
        source_normals = mesh.GetNormalsAttr().Get()
        if source_normals is None:
            faces = ids.reshape(-1, 3)
            a, b, c = pos[faces].transpose(1, 0, 2)
            normals = np.zeros_like(pos)
            np.add.at(normals, ids, np.repeat(np.cross(b - a, c - a), 3, 0))
        else:
            normals = np.asarray(source_normals) @ np.linalg.inv(transform[:3, :3]).T
        normals /= np.maximum(1e-8, np.linalg.norm(normals, axis=1, keepdims=True))
        st = UsdGeom.PrimvarsAPI(prim).GetPrimvar('st')
        tex, color = [], np.ones_like(pos)
        uv = np.zeros((len(pos), 2))
        mat = UsdShade.MaterialBindingAPI(prim).ComputeBoundMaterial()[0]
        if mat:
            for slot in ('Color', 'Mask'):
                child = mat.GetPrim().GetChild(slot)
                if not child:
                    continue
                ref = UsdShade.Shader(child).GetInput('file').Get()
                path = Path(ref.resolvedPath)
                assert path.is_relative_to(usd.parent) and path.suffix == '.jpg'
                dst = OUT / path.name
                if not dst.exists() or dst.read_bytes() != path.read_bytes():
                    dst.write_bytes(path.read_bytes())
                tex.append(path.name)
            if not tex:
                shader = UsdShade.Shader(mat.GetPrim().GetChild('PBR'))
                color[:] = shader.GetInput('diffuseColor').Get()
        else:
            color[:] = np.array(mesh.GetDisplayColorPrimvar().ComputeFlattened())
        if tex:
            uv = np.asarray(st.ComputeFlattened())
            if st.GetInterpolation() == 'faceVarying':
                pos, normals, color = pos[ids], normals[ids], color[ids]
                ids = np.arange(len(uv))
            else:
                assert st.GetInterpolation() == 'vertex'
        yield pos, normals, uv, color, ids, tex


def export(usd):
    parts = list(mesh_parts(usd))
    xyz = np.vstack([p[0] for p in parts])
    low, high = xyz.min(0), xyz.max(0)
    centre = (low + high) / 2
    radius = np.max(np.linalg.norm(xyz - centre, axis=1))
    vertices, triangles, batches = [], [], []
    offset = 0
    for pos, normals, uv, color, ids, textures in parts:
        # Quantise position, normal, UV and linear colour together. Dedup after UV seams.
        tile = max(1, int(np.ceil(abs(uv).max())))
        values = np.column_stack(((pos - centre) / radius, normals, uv / tile, color))
        packed = np.rint(values.clip(-1, 1) * 32767).astype('<i2')
        unique, inverse = np.unique(packed, axis=0, return_inverse=True)
        vertices.append(unique)
        triangles.append(inverse.reshape(-1)[ids] + offset)
        batches.append([len(ids), tile, *textures])
        offset += len(unique)
    inds = np.concatenate(triangles).astype('<u4')
    binary = np.vstack(vertices).tobytes() + np.diff(inds, prepend=np.uint32(0)).tobytes()
    encoded = base64.b64encode(gzip.compress(binary, compresslevel=6, mtime=0)).decode()
    asset = dict(vertices=offset, batches=batches, buffer=encoded)
    (OUT / (usd.stem + '.js')).write_text(f'FarmMeshes["{usd.stem}"]={js(asset)};\n')
    return dict(id=usd.stem, size=np.round(high - low, 3).tolist(), faces=len(inds)//3)


def main(folder):
    registry = read(PLATFORM / 'registry.json')
    farms = read(PLATFORM / 'downloads.json')
    sensors = read(PLATFORM / 'sensors.json')
    archives = {**farms, 'sensors': sensors}
    files, models, shared = [], [], {}
    OUT.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as tmp:
        directory = Path(tmp)
        for key, meta in archives.items():
            name = meta['url'].split('/')[-1]
            archive = folder / name
            with archive.open('rb') as f:
                if hashlib.file_digest(f, 'sha256').hexdigest() != meta['sha256']:
                    raise ValueError('Release archive did not match ' + name)
            with zipfile.ZipFile(archive) as z:
                for entry in z.infolist():
                    path = entry.filename
                    if entry.is_dir():
                        continue
                    files.append([key, path, entry.file_size])
                    if path.startswith(('assets/cc0/', 'assets/field/')):
                        if '..' in Path(path).parts:
                            raise ValueError(path)
                        used = shared.setdefault(path, [])
                        if not used:
                            z.extract(path, directory)
                        elif path.endswith('.usd') and (directory / path).read_bytes() != z.read(path):
                            raise ValueError('Conflicting geometry ' + path)
                        used.append(key)
        refs = read(directory / 'assets/cc0/sources.json')['assets']
        for path, sites in sorted(shared.items()):
            if not path.endswith('.usd'):
                continue
            data = export(directory / path)
            name = data['id']
            if name.startswith('copse'):
                source = read(directory / 'assets/field/bark.json')['source']
            else:
                base = name if name in refs else name.rsplit('_', 1)[0]
                source = refs[base]['source']
            models.append(dict(**data, path=path, sites=sites, source=source))
    sites = {}
    for record in registry['windows']:
        if record['site'] not in farms:
            continue
        sites[record['site']] = {k: record[k] for k in ('name', 'counts', 'land_m2', 'size_m')}
    images = []
    for kind in ('images', 'before', 'rigs'):
        for path in sorted((PLATFORM / kind).glob('*')):
            if path.suffix not in ('.jpg', '.png'):
                continue
            site = next(k for k in sites if path.stem.startswith(k + '_'))
            images.append([site, kind, path.name[len(site)+1:]])
    catalog = dict(version=registry['version'], sites=sites, models=models, images=images,
                   archives=archives, files=files)
    (OUT / 'index.js').write_text('const FarmLibrary=' + js(catalog) + ';\n', encoding='utf-8')
    with (OUT / 'files.csv').open('w', newline='', encoding='utf-8-sig') as stream:
        writer = csv.writer(stream, lineterminator='\n')
        writer.writerow(['archive', 'relative_path', 'bytes', 'url'])
        for key, path, size in files:
            url = archives[key]['url']
            writer.writerow([url.split('/')[-1], path, size, url])
    print(len(sites), 'sites,', len(models), 'models,', len(images), 'images,', len(files), 'files')


if __name__ == '__main__':
    main(Path(sys.argv[1]))
