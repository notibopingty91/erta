"""Build from official MaleCNS v1.0 body tables only. Run from repository root."""
import base64
import gzip
import hashlib
import json
import os
from pathlib import Path
import urllib.request

import numpy as np
import pyarrow as pa
import pyarrow.feather as feather

ROOT = 'https://storage.googleapis.com/flyem-male-cns/v1.0/connectome-data/flat-connectome/'
CACHE = Path(os.environ.get('MALECNS_CACHE', '.cache'))
OUT = Path('data/full')
FILES = {
    'body-annotations-male-cns-v1.0-minconf-0.5.feather': 'UKdxh3DFciDxYLpPQxq4ng==',
    'body-neurotransmitters-male-cns-v1.0.feather': 'PYQrEv5cSe763lKNfdJKHw==',
    'connectome-weights-male-cns-v1.0-minconf-0.5.feather': '8w6dzKJc/QIb8eez2XVZng==',
}


def source(name):
    path = CACHE / name
    CACHE.mkdir(exist_ok=True)
    if not path.exists():
        urllib.request.urlretrieve(ROOT + name, path)
    with path.open('rb') as f:
        digest = hashlib.file_digest(f, 'md5').digest()
    if digest != base64.b64decode(FILES[name]):
        raise ValueError(f'Checksum failed: {path}')
    return path


def classify(a):
    s, c, t, sub = a.superclass, a['class'], a.type, a.subclass
    jo = (c == 'mechanosensory') & (a.entryNerve == 'AN') & t.str.startswith('JO-')
    mech = (s == 'vnc_sensory') & c.str.startswith('mechanosensory_')
    return {
        'auditory': jo & (sub == 'auditory'),
        'antenna': jo & (sub == 'grooming'),
        'wing': mech & (sub == 'wing'),
        'leg': mech & (sub == 'leg'),
        # Tastekin et al. 2025, doi:10.1101/2025.08.25.671814, Fig 2 (putative).
        'sugar': (c == 'gustatory') & t.isin(['LB3b', 'LB3c']),
        'visual': (s == 'visual_projection') & (t == 'LPLC2'),
        'KC': c == 'Kenyon_Cell',
        'MBON': c == 'MBON',
        'PAM': (c == 'DAN') & t.str.startswith('PAM'),
        'PPL1': (c == 'DAN') & t.str.startswith('PPL1'),
        'descending': s == 'descending_neuron',
        'wingMotor': (s == 'vnc_motor') & (sub == 'wm'),
        'legMotor': (s == 'vnc_motor') & sub.isin(['fl', 'ml', 'hl']),
        'proboscis': (s == 'cb_motor') & (sub == 'pm'),
    }


def pairs(path, index):
    with pa.memory_map(str(path), 'r') as f:
        reader = pa.ipc.open_file(f)
        for i in range(reader.num_record_batches):
            b = reader.get_batch(i)
            w = b.column('weight').to_numpy()
            ok = w >= 5
            if not ok.any():
                continue
            u, v = (index.get_indexer(b.column(k).to_numpy()[ok])
                    for k in ('body_pre', 'body_post'))
            valid = (u >= 0) & (v >= 0)
            yield np.array([u[valid], v[valid], w[ok][valid]], dtype=np.int64)


def write(name, raw):
    blob = gzip.compress(raw, compresslevel=5, mtime=0)
    (OUT / name).write_bytes(blob)
    return len(blob)


def main():
    ann, nt, weights = map(source, FILES)
    a = feather.read_table(ann).to_pandas()
    excluded = dict(notTraced=int((a.status!='Traced').sum()),
                    noSuperclass=int(((a.status=='Traced') & a.superclass.isna()).sum()))
    a = a[(a.status=='Traced') & a.superclass.notna()].sort_values('bodyId').set_index('bodyId')
    coords = a.pop('somaLocation')
    a = a[['type','superclass','class','subclass','entryNerve','somaSide']].fillna('')
    old = json.loads(gzip.decompress(Path('data/malecns-subset/cells.json.gz').read_bytes()))
    prefix = a.index.get_indexer([row[0] for row in old['rows']])
    assert min(prefix)>=0 and len(prefix)==9140
    label = np.full(len(a), 'other', dtype=object)
    label[prefix] = [row[-1] for row in old['rows']]
    core = (label!='other') & (label!='relay')
    groups = classify(a)
    u, v, w = np.concatenate(list(pairs(weights, a.index)), axis=1)
    # Strongest two-hop paths. Rank by the weaker of the two links.
    incoming, outgoing = np.zeros((2, len(a)), dtype=np.int64)
    np.maximum.at(incoming, v, w * core[u])
    np.maximum.at(outgoing, u, w * core[v])
    score = np.minimum(incoming, outgoing)
    degree = np.bincount(np.r_[u,v], minlength=len(a))
    rest = np.flatnonzero(label=='other')
    ids = np.r_[prefix,rest[np.lexsort((-degree[rest],-score[rest]))]]
    n = len(ids)
    assert n==len(a) and len(np.unique(ids))==n
    rev = np.full(len(a), -1)
    rev[ids] = np.arange(n)
    u, v = rev[u], rev[v]
    keep = (u >= 0) & (v >= 0)
    u, v, w = u[keep], v[keep], w[keep]
    order = np.lexsort((v, u))
    u, v, w = u[order], v[order], w[order]
    assert w.min() >= 5 and w.max() < 65536
    assert not ((u[:-1] == u[1:]) & (v[:-1] == v[1:])).any()
    ptr = np.r_[0, np.bincount(u, minlength=n).cumsum()]
    table = feather.read_table(nt, columns=['body', 'predicted_nt', 'consensus_nt'])
    d = a.iloc[ids].join(table.to_pandas().set_index('body')).fillna('')
    d['role'] = label[ids]
    columns = ['bodyId', 'type', 'superclass', 'class', 'subclass', 'predicted_nt', 'consensus_nt', 'role']
    fields = {}
    for key in columns[1:]+['somaSide']:
        names, codes = np.unique(d[key].to_numpy(dtype=str), return_inverse=True)
        fields[key] = [names.tolist(), codes.tolist()]
    xyz = np.array([v if v is not None else [-1]*3 for v in coords.iloc[ids]],dtype=int)
    fields['bodyId'] = d.index.tolist()
    fields['xyz'] = xyz.flatten().tolist()
    connected = np.bincount(np.r_[u, v], minlength=n) > 0
    report = dict(source=ROOT, version='MaleCNS v1.0', neurons=n, compact=int(core.sum()),
                  pairs=len(w), synapses=int(w.sum()), groups={}, missing=[],
                  DNp01=int((d.type == 'DNp01').sum()), consensus=d.consensus_nt.value_counts().to_dict())
    for k in [*groups, 'relay','other']:
        m = label[ids] == k
        report['groups'][k] = dict(count=int(m.sum()), connected=int(connected[m].sum()))
        if not m.any():
            report['missing'].append(k)
    OUT.mkdir(parents=True, exist_ok=True)
    raw = ptr.astype('<u4').tobytes() + v.astype('<u4').tobytes() + w.astype('<u2').tobytes()
    report.update(excluded=excluded, positioned=int((xyz[:,0]>=0).sum()),
                  classes=d.superclass.value_counts().to_dict(),
                  types={t:int((d.type==t).sum()) for t in ['P1','pIP10','MDN','DNa02','DNp01','ORN_DM1','ORN_VA2']})
    meta = dict(fields=fields, compact=int(core.sum()), sha256=hashlib.sha256(raw).hexdigest())
    blob = gzip.compress(raw, compresslevel=5, mtime=0)
    report['csrBytes'] = len(blob)
    report['parts'] = []
    for start in range(0,len(blob),3000000):
        name = f'part{start//3000000:02d}'
        report['parts'].append(name)
        (OUT/name).write_bytes(blob[start:start+3000000])
    report['jsonBytes'] = write('cells.json.gz', json.dumps(meta, separators=(',', ':')).encode())
    assert max(report['csrBytes'],report['jsonBytes']) < 50_000_000
    report['hashes'] = {name:hashlib.sha256((OUT/name).read_bytes()).hexdigest()
                        for name in ['cells.json.gz',*report['parts']]}
    result = json.dumps(report, indent=2)
    (OUT / 'report.json').write_text(result + '\n')
    print(result)


if __name__ == '__main__':
    main()
