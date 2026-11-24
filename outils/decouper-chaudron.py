# Découpe le chaudron du plateau en deux calques (arrière = entier, avant = corps et bord avant sous l'ouverture),
# pour que la commande paraisse DANS le chaudron. Sources : docs/da/plateau/chaudron/. Lancer depuis la racine du dépôt.
from PIL import Image
import os
from collections import deque
D='docs/da/plateau/chaudron'
OUT='app/client/public/img/chaudron'
ims={k:Image.open(os.path.join(D,f)).convert('RGBA') for k,f in (('froid','chaudron.webp'),('feu','chaudron-feu.webp'))}
# bbox commune (alpha > 16)
bb=None
for im in ims.values():
  b=im.getchannel('A').point(lambda a:255 if a>16 else 0).getbbox()
  bb=b if bb is None else (min(bb[0],b[0]),min(bb[1],b[1]),max(bb[2],b[2]),max(bb[3],b[3]))
print('bbox',bb)
# ouverture : zone sombre reliée au centre, dans l'image froide
im=ims['froid']; px=im.load(); W,H=im.size
dark=lambda p: p[3]>200 and p[0]+p[1]+p[2]<90
seen={(760,200)}; q=deque(seen)
while q:
  x,y=q.popleft()
  for dx,dy in((1,0),(-1,0),(0,1),(0,-1)):
    n=(x+dx,y+dy)
    if n not in seen and 0<=n[0]<W and 0<=n[1]<H and dark(px[n]): seen.add(n); q.append(n)
low={}
for x,y in seen: low[x]=max(low.get(x,0),y)
x0,x1=min(low),max(low); cy=200
def cut(x):  # au-dessous de cette ligne : avant (devant les cartes)
  if x0<=x<=x1: return max(low[x], cy)
  return cy
for k,im in ims.items():
  back=im.copy()
  mask=Image.new('L',im.size,0); m=mask.load()
  for x in range(W):
    c=cut(x)
    for y in range(c+1,H): m[x,y]=255
  front=Image.new('RGBA',im.size,(0,0,0,0)); front.paste(im,(0,0),Image.composite(im.getchannel('A'),Image.new('L',im.size,0),mask))
  for name,layer in (('arriere',back),('avant',front)):
    l=layer.crop(bb); w=640; l=l.resize((w,round(l.height*w/l.width)),Image.LANCZOS)
    p=f'{OUT}/{k}-{name}.webp'; l.save(p,'WEBP',quality=88,method=6); print(p,l.size,os.path.getsize(p))
# repères de l'ouverture en % de la bbox
bw,bh=bb[2]-bb[0],bb[3]-bb[1]
print('ouverture x %.3f-%.3f, y haut %.3f centre %.3f bas %.3f'%((x0-bb[0])/bw,(x1-bb[0])/bw,(163-bb[1])/bh,(cy-bb[1])/bh,(237-bb[1])/bh))
