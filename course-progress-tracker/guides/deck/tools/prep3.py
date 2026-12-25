# צילומי המדריכים של goblin.tools, מתכונים למורה ו-Stitch. הרצה: python prep3.py <תיקיית הצילומים>
import sys,glob,os
from PIL import Image
S=sys.argv[1]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
def src(k): return Image.open(glob.glob(os.path.join(S,f'*{k}.*'))[0]).convert('RGB')
def save(im,n): im.save(os.path.join(O,n+'.webp'),quality=90,method=6); print(n,im.size)
for k,n in [('9bt8sc','g-task'),('woprne','g-steps'),('eea3dw','g-deeper'),('sofpl0','i-list'),('dvru83','i-blank'),('mour5v','i-filled'),('vsgsux','s-prompt'),('g304f8','s-questions'),('txp2f5','s-screens')]:
    save(src(k).resize((1512,755),Image.LANCZOS),n)
for k,n in [('v2p9yr','goblin'),('mw386w','recipes'),('asadza','stitch')]:  # איורי השער
    im=src(k).crop((0,0,1299,731)).resize((1344,756),Image.LANCZOS); save(im,'cover-'+n); p=f'T:/הורדות/guide-{n}-cover.png'
    if not os.path.exists(p): im.save(p)
