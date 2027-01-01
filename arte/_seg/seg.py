"""Recortes de cada obra: 1) todas las formas que ve SAM ViT-H; 2) piezas con nombre (cabezas, manos, figuras, animales, objetos...) con Grounding DINO + SAM.
Salida s/ID.json = {w,h (tamaño de la máscara, 750 px de lado), s:[[x,y,w,h,area,nota,rle64]], p:[[tipo,nota,x,y,w,h,area,rle64]]}"""
import base64, json, os, sys, time, traceback
import numpy as np, torch, cv2
from PIL import Image
from segment_anything import sam_model_registry, SamPredictor
from transformers import AutoProcessor, AutoModelForZeroShotObjectDetection
torch.set_num_threads(os.cpu_count());torch.set_grad_enabled(False)
AR=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=sys.argv[3] if len(sys.argv)>3 else AR+'/s';os.makedirs(OUT,exist_ok=True)
N,K=int(sys.argv[1]),int(sys.argv[2])
L=[x.split('|') for x in open(AR+'/_seg/lista.txt',encoding='utf8').read().split('\n') if x.strip()];L=L[K::N]
sam=sam_model_registry['vit_h'](checkpoint='sam_vit_h.pth').eval();P=SamPredictor(sam)
DM='IDEA-Research/grounding-dino-base';pr=AutoProcessor.from_pretrained(DM);dn=AutoModelForZeroShotObjectDetection.from_pretrained(DM).eval()
LADO=750
def rle(m):
    ys,xs=np.where(m)
    if not len(ys): return None
    x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1;f=m[y0:y1,x0:x1].ravel().astype(np.uint8);c=np.flatnonzero(np.diff(f))+1;r=np.diff(np.concatenate([[0],c,[len(f)]]));o=bytearray()
    if f[0]: o.append(0)
    for v in r.tolist():
        while v>127: o.append(v&127|128);v>>=7
        o.append(v)
    return [int(x0),int(y0),int(x1-x0),int(y1-y0),int(f.sum())],base64.b64encode(bytes(o)).decode()
def limpia(m,mn):
    m=m.astype(np.uint8);n,l,s,_=cv2.connectedComponentsWithStats(m,connectivity=8)
    if n>2:
        mx=s[1:,4].max()
        for i in range(1,n):
            if s[i,4]<max(mn,mx*.02): m[l==i]=0
    n,l,s,_=cv2.connectedComponentsWithStats(1-m,connectivity=4);a=m.sum()
    for i in range(1,n):
        if s[i,4]<max(mn,a*.004) and s[i,0]>0 and s[i,1]>0 and s[i,0]+s[i,2]<m.shape[1] and s[i,1]+s[i,3]<m.shape[0]: m[l==i]=1
    return m
class Ventana:
    """un trozo de la obra ya visto por SAM"""
    def __init__(s,im,x0,y0,x1,y1,W,H):
        s.q=(x0,y0,x1,y1);P.set_image(im[y0:y1,x0:x1]);s.f=P.features;s.i=P.input_size;s.o=P.original_size;s.W,s.H=W,H;s.im=im.shape
    def pon(s): P.features=s.f;P.input_size=s.i;P.original_size=s.o;P.is_image_set=True
    def sube(s,lg):
        """logits 256x256 -> máscara a tamaño de la obra entera (W,H)"""
        x0,y0,x1,y1=s.q;h,w=s.im[:2];ih,iw=s.i;c=lg[:max(1,round(ih/4)),:max(1,round(iw/4))];X0,X1,Y0,Y1=round(x0*s.W/w),round(x1*s.W/w),round(y0*s.H/h),round(y1*s.H/h)
        u=cv2.resize(c,(X1-X0,Y1-Y0),interpolation=cv2.INTER_CUBIC);o=np.full((s.H,s.W),-9,np.float32);o[Y0:Y1,X0:X1]=u;return o
def rejilla(v,n,mn):
    v.pon();h,w=v.o;g=(np.arange(n)+.5)/n;p=np.stack(np.meshgrid(g*w,g*h),-1).reshape(-1,2);R=[]
    t=torch.as_tensor(P.transform.apply_coords(p,v.o),dtype=torch.float)
    for i in range(0,len(t),48):
        a=t[i:i+48][:,None];lg,iou,low=P.predict_torch(a,torch.ones(len(a),1,dtype=torch.int),multimask_output=True,return_logits=True) if False else baja(a)
        for j in range(len(a)):
            for k in range(3):
                q=float(iou[j,k])
                if q<.82: continue
                m=lg[j,k];x=(m>1).sum();y=(m>-1).sum()
                if y==0 or float(x)/float(y)<.86: continue
                R.append((q,float(x)/float(y),m.numpy().copy()))
    return R
def baja(a,caja=None,multi=True):
    """solo la salida pequeña (256x256): mucho más rápido"""
    pts=(a,torch.ones(a.shape[:2],dtype=torch.int)) if a is not None else None
    sp,dp=sam.prompt_encoder(points=pts,boxes=caja,masks=None);lg,iou=sam.mask_decoder(image_embeddings=P.features,image_pe=sam.prompt_encoder.get_dense_pe(),sparse_prompt_embeddings=sp,dense_prompt_embeddings=dp,multimask_output=multi);return lg,iou,None
def busca(im,frases,umb):
    i=pr(images=im,text=frases,return_tensors='pt');o=dn(**i);r=pr.post_process_grounded_object_detection(o,i.input_ids,box_threshold=umb,text_threshold=.2,target_sizes=[im.size[::-1]])[0]
    return [(float(s),[float(z) for z in b],l) for s,b,l in zip(r['scores'],r['boxes'],r['labels'])]
def iou(a,b):
    x=max(0,min(a[2],b[2])-max(a[0],b[0]));y=max(0,min(a[3],b[3])-max(a[1],b[1]));i=x*y;return i/((a[2]-a[0])*(a[3]-a[1])+(b[2]-b[0])*(b[3]-b[1])-i+1e-6)
for it in L:
    k,tg=it[0],(it[1] if len(it)>1 else '');sal=f'{OUT}/{k}.json'
    if os.path.exists(sal): continue
    t0=time.time()
    try:
        pg=Image.open(f'{AR}/g/{k}.webp').convert('RGB')
        if max(pg.size)>2200: e=2200/max(pg.size);pg=pg.resize((round(pg.width*e),round(pg.height*e)),Image.LANCZOS)
        im=np.array(pg);h,w=im.shape[:2];e=LADO/max(w,h);W,H=round(w*e),round(h*e);V=[Ventana(im,0,0,w,h,W,H)]
        cw,ch=round(w*.58),round(h*.58)
        for y in (0,h-ch):
            for x in (0,w-cw): V.append(Ventana(im,x,y,x+cw,y+ch,W,H))
        mn=max(60,W*H*.0003);C=[]
        for n,v in enumerate(V):
            for q,s,lg in rejilla(v,30 if n==0 else 20,mn):
                m=v.sube(lg)>0;a=int(m.sum())
                if a<mn or a>W*H*.93: continue
                if n:
                    x0,y0,x1,y1=v.q;X0,X1,Y0,Y1=round(x0*W/w),round(x1*W/w),round(y0*H/h),round(y1*H/h)
                    if (X0>0 and m[:,X0:X0+2].any()) or (X1<W and m[:,X1-2:X1].any()) or (Y0>0 and m[Y0:Y0+2].any()) or (Y1<H and m[Y1-2:Y1].any()): continue
                C.append((q+.4*s+(0 if n==0 else .02),q,a,m))
        C.sort(key=lambda c:-c[0]);bs=[];F=[]
        for c in C:
            m=c[3];b=cv2.resize(m.astype(np.uint8),(W//3,H//3),interpolation=cv2.INTER_AREA).astype(bool);a=b.sum()+1e-6;ok=True
            for z,az in bs:
                if min(a,az)/max(a,az)<.8: continue
                i=(b&z).sum()
                if i/(a+az-i)>.8: ok=False;break
            if ok: bs.append((b,a));F.append(c)
            if len(F)>=420: break
        S=[]
        for c in F:
            m=limpia(c[3],mn*.5);r=rle(m)
            if r and r[0][4]>=mn: S.append(r[0]+[round(c[1],2),r[1]])
        S.sort(key=lambda s:-s[4]);t1=time.time()
        # piezas con nombre
        PZ=[];TP=[('figura','person . statue .',.3,.02),('cabeza','head .',.27,.0009),('mano','hand .',.27,.0003),('animal','animal . horse . dog . cat . bird . sheep . lion . fish .',.33,.0006),('objeto','hat . crown . musical instrument . umbrella . book . jug . glass . sword . boat . chair . skull . fan . mask . basket .',.33,.0008),('flora','flower . fruit . tree .',.33,.0008)]
        if 'r' in tg: TP+=[('ojo','eye .',.25,.0002),('boca','mouth . lips .',.25,.0002)]
        for tipo,fr,um,mnf in TP:
            cs=busca(pg,fr,um);cs.sort(key=lambda c:-c[0]);us=[]
            for s,b,lb in cs:
                b=[max(0,b[0]),max(0,b[1]),min(w,b[2]),min(h,b[3])];a=(b[2]-b[0])*(b[3]-b[1])/(w*h)
                if a<mnf or a>.96 or (tipo in('cabeza','mano','ojo','boca') and a>.5) or any(iou(b,u)>.6 for u in us): continue
                us.append(b);ve=V[0];mx=1e18
                for v in V[1:]:
                    q=v.q;g=.06*max(b[2]-b[0],b[3]-b[1])
                    if b[0]-g>=q[0] and b[1]-g>=q[1] and b[2]+g<=q[2] and b[3]+g<=q[3]: ve=v;break
                ve.pon();q=ve.q;bb=torch.as_tensor(P.transform.apply_boxes(np.array([[b[0]-q[0],b[1]-q[1],b[2]-q[0],b[3]-q[1]]]),ve.o),dtype=torch.float)
                R=[]
                for mu in (False,True):
                    lg,io,_=baja(None,bb,mu)
                    for z in range(lg.shape[1]):
                        m=ve.sube(lg[0,z].numpy())>0;X0,Y0,X1,Y1=[int(round(c*e)) for c in b];g=max(2,int(.04*max(X1-X0,Y1-Y0)));mm=np.zeros_like(m);mm[max(0,Y0-g):Y1+g,max(0,X0-g):X1+g]=m[max(0,Y0-g):Y1+g,max(0,X0-g):X1+g];lle=mm.sum()/max(1,(X1-X0)*(Y1-Y0));R.append((float(io[0,z])+min(lle,.62)*.6,float(io[0,z]),lle,mm))
                R.sort(key=lambda c:-c[0]);_,q1,lle,m=R[0]
                if tipo in('ojo','boca') and (lle<.5 or q1<.8):
                    m=np.zeros((H,W),np.uint8);cv2.ellipse(m,(int((b[0]+b[2])/2*e),int((b[1]+b[3])/2*e)),(max(2,int((b[2]-b[0])*.6*e)),max(2,int((b[3]-b[1])*.68*e))),0,0,360,1,-1);q1=.5
                m=limpia(m,20);r=rle(m)
                if r and r[0][4]>=40: PZ.append([tipo,round(s,2),round(q1,2),lb]+r[0]+[r[1]])
                if len(us)>=(26 if tipo in('cabeza','figura') else 16): break
        json.dump(dict(w=W,h=H,s=S,p=PZ),open(sal,'w'),separators=(',',':'));print(k,len(S),'formas',len(PZ),'piezas',round(t1-t0),round(time.time()-t1),'s',os.path.getsize(sal)//1024,'KB',flush=True)
    except Exception: traceback.print_exc();print('FALLA',k,flush=True)
