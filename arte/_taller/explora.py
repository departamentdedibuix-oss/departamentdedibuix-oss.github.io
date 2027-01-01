"""Busca en Commons fotos candidatas para cada consulta y hace hojas de contacto para elegir con la vista."""
import io, json, os, re, time, requests
from PIL import Image, ImageDraw, ImageFont
Image.MAX_IMAGE_PIXELS=None
B=os.path.dirname(os.path.abspath(__file__));S=requests.Session();S.headers['User-Agent']='PlayTheArt/1.0 (https://departamentdedibuix-oss.github.io/; material didactico) python-requests'
CM='https://commons.wikimedia.org/w/api.php'
def api(**p):
    p.update(format='json',formatversion=2,action='query')
    for i in range(5):
        try:
            r=S.get(CM,params=p,timeout=60)
            if r.status_code==200: return r.json()
        except Exception as e: print(e)
        time.sleep(4*(i+1))
    return {}
R={};filas=[]
for ln in open(B+'/buscar.txt',encoding='utf8'):
    ln=ln.strip()
    if not ln or ln[0]=='#': continue
    k,qs=ln.split('|',1);C={}
    for q in qs.split('|'):
        j=api(generator='search',gsrsearch=q+' filetype:bitmap',gsrnamespace=6,gsrlimit=30,prop='imageinfo',iiprop='size|mime|url|extmetadata',iiextmetadatafilter='LicenseShortName',iiurlwidth=250)
        for p in (j.get('query') or {}).get('pages',[]):
            i=(p.get('imageinfo') or [None])[0]
            if i and p['title'] not in C: C[p['title']]=dict(f=p['title'][5:],w=i['width'],h=i['height'],o=p.get('index',99),th=i.get('thumburl'),lic=((i.get('extmetadata') or {}).get('LicenseShortName') or {}).get('value'))
    L=sorted(C.values(),key=lambda c:c['o'])[:22];L=[c for c in L if min(c['w'],c['h'])>=700] or L;L=sorted(L,key=lambda c:-min(c['w']*c['h'],14e6)+c['o']*3e5)[:8];R[k]=L;filas.append((k,L));print(k,len(C),len(L))
json.dump(R,open(B+'/cand.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
f=ImageFont.load_default(size=13);CW,CH=200,190
for n in range(0,len(filas),10):
    g=filas[n:n+10];im=Image.new('RGB',(8*CW,len(g)*CH),'#222');d=ImageDraw.Draw(im)
    for y,(k,L) in enumerate(g):
        for x,c in enumerate(L):
            try:
                t=Image.open(io.BytesIO(S.get(c['th'],timeout=60).content)).convert('RGB');t.thumbnail((CW-8,CH-38));im.paste(t,(x*CW+(CW-t.width)//2,y*CH+2+(CH-38-t.height)//2))
            except Exception as e: print('mini',k,e)
            d.text((x*CW+4,y*CH+CH-34),f"{x} {c['w']}x{c['h']}",fill='#ff0',font=f);time.sleep(.05)
        d.text((4,y*CH+CH-18),k,fill='#fff',font=f)
    im.save(f'{B}/cand_{n//10}.jpg',quality=80)
