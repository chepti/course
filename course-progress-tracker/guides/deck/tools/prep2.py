# צילומי המדריכים של שאל אותי, מערך שיעור, פודקאסט ובוחן. הרצה: python prep2.py <תיקיית הצילומים>
import sys,glob,os
from PIL import Image
S=sys.argv[1]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
def src(k): return Image.open(glob.glob(os.path.join(S,f'*{k}.png'))[0]).convert('RGB')
def wide(k): im=src(k); return im.resize((1512,round(im.height*1512/im.width)),Image.LANCZOS)
def save(im,n): im.save(os.path.join(O,n+'.webp'),quality=90,method=6); print(n,im.size)
for k,n in [('auqlwj','a-plain'),('ujfbq3','a-tailored'),('idiyoq','l-plain'),('f2bvam','l-active')]: save(wide(k).crop((70,0,1440,828)),n)          # להשוואה: בלי פסי הגלילה
for k,n,y in [('jfg05u','a-ask',0),('aj37jv','a-questions',20),('k0u4to','p-dialog',40),('bijjzx','q-dialog',0)]: save(wide(k).crop((0,y,1512,y+755)),n)
q=Image.open(os.path.join(O,'quiz.webp')).convert('RGB'); q.thumbnail((1512,755),Image.LANCZOS)
c=Image.new('RGB',(1512,755),'white'); c.paste(q,((1512-q.width)//2,0)); save(c,'q-result')
for k,n,w,h in [('0bvip6','askme',1272,716),('3z31p2','lesson',1299,731),('uuetht','podcast',1299,731),('10tlox','quiz',1299,731)]:  # איורי השער
    im=Image.open(glob.glob(os.path.join(S,f'*{k}.jpg'))[0]).convert('RGB').crop((0,0,w,h)).resize((1344,756),Image.LANCZOS)
    save(im,'cover-'+n); p=f'T:/הורדות/guide-{n}-cover.png'
    if not os.path.exists(p): im.save(p)
