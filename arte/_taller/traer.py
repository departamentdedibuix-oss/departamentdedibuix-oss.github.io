"""Busca cada obra en Wikidata, comprueba autor y datos, y baja la foto de Wikimedia Commons en tres tamaños."""
import io, json, os, re, sys, time, unicodedata, traceback
import requests
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
B = os.path.dirname(os.path.abspath(__file__)); ARTE = os.path.dirname(B)
S = requests.Session(); S.headers['User-Agent'] = 'PlayTheArt/1.0 (https://departamentdedibuix-oss.github.io/; material didactico) python-requests'
WD = 'https://www.wikidata.org/w/api.php'; CM = 'https://commons.wikimedia.org/w/api.php'
def api(u, **p):
    p.update(format='json', formatversion=2)
    for i in range(6):
        try:
            r = S.get(u, params=p, timeout=60)
            if r.status_code == 200: return r.json()
            print('  ..', r.status_code, r.headers.get('retry-after')); time.sleep(float(r.headers.get('retry-after') or 4 * (i + 1)))
        except Exception as e: print('  ..', e); time.sleep(4 * (i + 1))
    return {}
def nn(s): return re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode())
ENT = {}
def ents(ids):
    ids = [i for i in dict.fromkeys(ids) if i and i not in ENT]
    for k in range(0, len(ids), 45):
        j = api(WD, action='wbgetentities', ids='|'.join(ids[k:k+45]), props='labels|claims|sitelinks|descriptions', languages='es|ca|en')
        for q, e in (j.get('entities') or {}).items(): ENT[q] = e
def lab(q, l='en'):
    e = ENT.get(q) or {}; L = e.get('labels') or {}
    return (L.get(l) or {}).get('value')
def cl(e, p):
    o = []
    for c in (e.get('claims') or {}).get(p, []):
        if c.get('rank') == 'deprecated': continue
        v = (c.get('mainsnak') or {}).get('datavalue')
        if v: o.append((c.get('rank') == 'preferred', v['value']))
    o.sort(key=lambda x: -x[0]); return [v for _, v in o]
def ids(e, p): return [v['id'] for v in cl(e, p) if isinstance(v, dict) and v.get('id')]
def fecha(e, p):
    for v in cl(e, p): return [v['time'], v['precision']]
def medida(e, p):
    for v in cl(e, p):
        u = v.get('unit', '').split('/')[-1]; k = {'Q174728': 1, 'Q11573': 100, 'Q174789': .1, 'Q218593': 2.54}.get(u)
        if k: return round(float(v['amount']) * k, 1)
def fichero(name):
    j = api(CM, action='query', titles='File:' + name, prop='imageinfo', iiprop='size|mime|url|extmetadata', iiextmetadatafilter='LicenseShortName|LicenseUrl|Artist|Credit|UsageTerms|ImageDescription|ObjectName', redirects=1)
    for p in (j.get('query') or {}).get('pages', []):
        if p.get('imageinfo'):
            i = p['imageinfo'][0]; x = i.get('extmetadata') or {}
            t = lambda k: re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', (x.get(k) or {}).get('value') or '')).strip()[:160]
            return dict(file=p['title'][5:], w=i['width'], h=i['height'], mime=i['mime'], url=i['url'], lic=t('LicenseShortName'), licurl=t('LicenseUrl'), autor_foto=t('Artist'),des=t('ImageDescription'),cred=t('Credit'))
def busca(o):
    c = []
    for l in ('en', 'es'):
        c += [x['id'] for x in api(WD, action='wbsearchentities', search=o['et'], language=l, type='item', limit=25).get('search', [])]
    c += [x['title'] for x in (api(WD, action='query', list='search', srsearch=f"{o['et']} {o['au']} haswbstatement:P18", srlimit=25).get('query') or {}).get('search', [])]
    ents(c); cr = []
    for q in c: cr += ids(ENT.get(q, {}), 'P170')
    ents(cr); best = None
    for q in dict.fromkeys(c):
        e = ENT.get(q) or {}
        if not cl(e, 'P18'): continue
        au = [lab(a) or '' for a in ids(e, 'P170')]
        ok = (not o['au']) or any(nn(o['au']) in nn(a) for a in au)
        if not ok: continue
        L = [nn(v['value']) for v in (e.get('labels') or {}).values()]
        p = len(e.get('sitelinks') or {}) + (25 if nn(o['et']) in L else 0) + (8 if any(nn(o['et']) in x for x in L) else 0)
        if o['tp'] != 'e' and 'Q3305213' in ids(e, 'P31'): p += 6
        if best is None or p > best[0]: best = (p, q)
    return best
def guarda(im, ruta, lado, q):
    k = lado / max(im.size)
    if k < 1: im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    im.save(ruta, 'WEBP', quality=q, method=6); return im.size
def main():
    R = {}
    fr = os.path.join(B, 'resueltas.json')
    if os.path.exists(fr): R = json.load(open(fr, encoding='utf8'))
    rehaz = set(); fz = os.path.join(B, 'rehacer.txt')
    if os.path.exists(fz): rehaz = {x.strip() for x in open(fz, encoding='utf8') if x.strip()}
    for d in 'gmt': os.makedirs(os.path.join(ARTE, d), exist_ok=True)
    for ln in open(os.path.join(B, 'lista.txt'), encoding='utf8'):
        ln = ln.rstrip('\n')
        if not ln or ln[0] == '#': continue
        f = (ln.split('|') + [''] * 8)[:8]; o = dict(id=f[0], et=f[1], au=f[2], pl=f[3], tp=f[4], tg=f[5], ff=f[6], q=f[7])
        if o['id'] in R and R[o['id']].get('ok') and o['id'] not in rehaz: continue
        r = dict(o); R[o['id']] = r
        try:
            q = o['q']
            if not q:
                b = busca(o); q = b and b[1]
            r['qid'] = q; e = {}
            if q:
                ents([q]); e = ENT.get(q) or {}
                otros = ids(e, 'P170') + ids(e, 'P195') + ids(e, 'P276') + ids(e, 'P186'); ents(otros)
                r['tit'] = {l: lab(q, l) for l in ('es', 'ca', 'en')}
                r['ini'] = fecha(e, 'P571'); r['alto'] = medida(e, 'P2048'); r['ancho'] = medida(e, 'P2049')
                r['col'] = [{l: lab(a, l) for l in ('es', 'ca', 'en')} for a in ids(e, 'P195')[:3]]; r['lug'] = [lab(a, 'es') or lab(a) for a in ids(e, 'P276')[:3]]
                r['mat'] = [lab(a, 'es') or lab(a) for a in ids(e, 'P186')[:4]]
                A = []
                for a in ids(e, 'P170')[:2]:
                    x = ENT.get(a) or {}; A.append(dict(q=a, n={l: lab(a, l) for l in ('es', 'ca', 'en')}, s=(ids(x, 'P21') or [None])[0], nac=fecha(x, 'P569'), mue=fecha(x, 'P570')))
                r['aut'] = A
            cand = [x.strip() for x in o['ff'].split(';') if x.strip()]; forz = [nn(x) for x in cand]
            cand += [v for v in cl(e, 'P18') if isinstance(v, str)]
            inf = [x for x in (fichero(c) for c in cand[:8]) if x]
            r['otros'] = [[x['file'], x['w'], x['h']] for x in inf]
            if not inf: print('SIN FOTO', o['id'], q); continue
            fo = [x for x in inf if nn(x['file']) in forz]
            x = fo[0] if fo else max(inf, key=lambda z: min(z['w'] * z['h'], 3e7)); r['foto'] = x
            u = x['url'] if x['w'] <= 3900 and x['mime'] in ('image/jpeg', 'image/png') else 'https://commons.wikimedia.org/wiki/Special:FilePath/' + requests.utils.quote(x['file'].replace(' ', '_')) + '?width=3840'
            for i in range(5):
                y = S.get(u, timeout=180)
                if y.status_code == 200: break
                print('  foto', y.status_code); time.sleep(float(y.headers.get('retry-after') or 6 * (i + 1)))
            im = Image.open(io.BytesIO(y.content)); im = im.convert('RGB')
            r['g'] = guarda(im, f"{ARTE}/g/{o['id']}.webp", 3000, 84); r['m'] = guarda(im, f"{ARTE}/m/{o['id']}.webp", 1500, 82); r['t'] = guarda(im, f"{ARTE}/t/{o['id']}.webp", 380, 78)
            r['ok'] = True; print('ok', o['id'], q, x['w'], 'x', x['h'], x['lic'], '|', x['file'][:70])
        except Exception as e: traceback.print_exc(); r['err'] = str(e)[:200]
        json.dump(R, open(fr, 'w', encoding='utf8'), ensure_ascii=False, indent=0); time.sleep(.4)
    json.dump(R, open(fr, 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print('hechas', sum(1 for r in R.values() if r.get('ok')), 'de', len(R))
main()
