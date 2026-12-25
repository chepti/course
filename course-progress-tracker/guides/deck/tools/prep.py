# חותך וממיר צילומי מקור לתמונות של המדריכים. הרצה: python prep.py <תיקיית הצילומים> <תיקיית האיורים>
import sys,glob,os
from PIL import Image
S,D=sys.argv[1],sys.argv[2]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
def src(k): return Image.open(glob.glob(os.path.join(S,f'*{k}.png'))[0]).convert('RGB')
def out(im,n,w=None,q=88):
    if w and im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(os.path.join(O,n+'.webp'),quality=q,method=6); print(n,im.size,os.path.getsize(os.path.join(O,n+'.webp'))//1024,'KB')
def ui(k,n,y=0):  # מסגרת אחידה 1512x756
    im=src(k)
    if im.width!=1512: im=im.resize((1512,round(im.height*1512/im.width)),Image.LANCZOS)
    im=im.crop((0,y,1512,y+756)) if im.height>=y+756 else im.crop((0,0,1512,im.height))
    out(im,n,q=90)
ui('mh6zdk','g-plus'); ui('uspbt3','g-menu'); ui('ymul9l','g-more')
ui('srgor3','g-canvas-ask'); ui('gyf56k','g-canvas-made')
ui('eiv3q7','game-before'); ui('3ahgnp','game-after'); ui('wscmux','g-image-ask'); ui('rtwefo','n-source')
src('es922l').crop((28,14,772,770)).save(os.path.join(O,'n-studio.webp'),quality=92,method=6)
for k,n in [('702un3','fox-1'),('ixfujx','fox-2'),('sv6gth','fox-3'),('hrw2ta','fox-4'),('9pnr8o','fox-5')]: out(src(k),n,1344,84)
for k,n in [('ps8kly','slide-1'),('c92fro','slide-2'),('zozy6t','slide-3'),('g37sy4','slide-4'),('621vzk','infographic')]: out(src(k),n,1456,86)
out(src('cymbad').crop((206,90,1306,694)),'mindmap'); out(src('6mrhrg').crop((130,0,1412,796)),'quiz')
for n in ['canvas','image','notebook']: out(Image.open(os.path.join(D,f'guide-{n}-cover.png')).convert('RGB'),'cover-'+n,1344,86)
for k,n in [('wmk417','animal'),('upuvos','home')]:  # גיליון 3 על 2 של איורי הקלפים
    im=Image.open(glob.glob(os.path.join(S,f'*{k}.jpg'))[0]).convert('RGB')
    for i in range(6):
        x,y=(i%3)*400.5,(i//3)*401; out(im.crop((int(x)+12,int(y)+(28 if n=='animal' else 22),int(x)+390,int(y)+390)),f'{n}-{i+1}',300,86)
for k,n,y in [('htiprg','n-ask',40),('kmicmc','n-outline',20),('3lsxw2','n-save',60),('rmj0v9','n-only',0),('f9oiqx','n-dialog',93)]: ui(k,n,y)  # בניית מתווה לפני המצגת
