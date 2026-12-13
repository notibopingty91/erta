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
OUT = Path('data/malecns-subset')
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
    blob = gzip.compress(raw, compresslevel=9, mtime=0)
    (OUT / name).write_bytes(blob)
    return len(blob)


def main():
    ann, nt, weights = map(source, FILES)
    a = feather.read_table(ann).to_pandas()
    classes = ['cb_intrinsic', 'vnc_intrinsic', 'ascending_neuron', 'ol_intrinsic',
               'visual_projection', 'visual_centrifugal', 'descending_neuron',
               'cb_motor', 'vnc_motor', 'vnc_sensory', 'cb_sensory']
    a = a[(a.status == 'Traced') & a.superclass.isin(classes) &
          ~a.statusLabel.str.contains('Orphan|Leaves|Glia', na=False)]
    cols = ['type', 'superclass', 'class', 'subclass', 'entryNerve']
    a = a.sort_values('bodyId').set_index('bodyId')[cols].fillna('')
    groups = classify(a)
    label = np.full(len(a), '', dtype=object)
    for k, mask in groups.items():
        assert not label[mask].any()
        label[mask] = k
    core = label != ''
    u, v, w = np.concatenate(list(pairs(weights, a.index)), axis=1)
    # Strongest two-hop paths. Rank by the weaker of the two links.
    incoming, outgoing = np.zeros((2, len(a)), dtype=np.int64)
    np.maximum.at(incoming, v, w * core[u])
    np.maximum.at(outgoing, u, w * core[v])
    score = np.minimum(incoming, outgoing)
    relay = np.flatnonzero(~core & (score > 0) & a.superclass.isin(
        ['cb_intrinsic', 'vnc_intrinsic', 'ascending_neuron', 'ol_intrinsic', 'visual_centrifugal']))
    # Reserve the strongest qualifying relay for each sensory input first.
    ranked = relay[np.argsort(-score[relay], kind='stable')]
    sensor = np.isin(label, ['auditory', 'antenna', 'leg', 'wing', 'sugar', 'visual'])
    ix = np.flatnonzero(sensor[u] & np.isin(v, relay))
    strengths = np.minimum(w[ix], outgoing[v[ix]])
    best = {}
    for j in ix[np.argsort(-strengths, kind='stable')]:
        best.setdefault(u[j], v[j])
    relay = np.array(list(dict.fromkeys([*best.values(), *ranked]))[:2000])
    label[relay] = 'relay'
    ids = np.r_[np.flatnonzero(core), relay]
    n = len(ids)
    assert 5000 <= n <= 20000 and a.index.is_unique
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
    rows = d.reset_index()[columns].values.tolist()
    connected = np.bincount(np.r_[u, v], minlength=n) > 0
    report = dict(source=ROOT, version='MaleCNS v1.0', neurons=n, compact=int(core.sum()),
                  pairs=len(w), synapses=int(w.sum()), groups={}, missing=[],
                  DNp01=int((d.type == 'DNp01').sum()), consensus=d.consensus_nt.value_counts().to_dict())
    for k in [*groups, 'relay']:
        m = label[ids] == k
        report['groups'][k] = dict(count=int(m.sum()), connected=int(connected[m].sum()))
        if not m.any():
            report['missing'].append(k)
    OUT.mkdir(parents=True, exist_ok=True)
    raw = ptr.astype('<u4').tobytes() + v.astype('<u2').tobytes() + w.astype('<u2').tobytes()
    meta = dict(columns=columns, rows=rows, compact=int(core.sum()), sha256=hashlib.sha256(raw).hexdigest())
    report['csrBytes'] = write('network.csr.gz', raw)
    report['jsonBytes'] = write('cells.json.gz', json.dumps(meta, separators=(',', ':')).encode())
    assert report['csrBytes'] + report['jsonBytes'] < 25_000_000
    result = json.dumps(report, indent=2)
    (OUT / 'report.json').write_text(result + '\n')
    print(result)


if __name__ == '__main__':
    main()
