# צילומי ארבעת המדריכים של Gemini Notebook. הרצה: python prep4.py <תיקיית הצילומים>
import sys,glob,os
from PIL import Image,ImageDraw
S=sys.argv[1]; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','img')
TIP=(6,56,206,104)  # בועית רחף שנשארה בצילום
for k,n,mask in [('iftf60','w-add',[]),('47gvor','w-prompt',[]),('0hvuxg','w-table',[TIP]),('0m8whb','w-common',[]),
    ('jld2wx','t-paste',[]),('hes0q4','t-prompt',[(424,0,1160,655)]),('zuk4fc','t-table',[TIP]),('v8r7vw','t-gaps',[TIP]),
    ('s7n9c6','c-source',[]),('12itkf','c-dialog',[]),('sbask6','c-card',[]),('vpkzlm','c-menu',[]),
    ('lv39vg','in-dialog',[]),('1h6dja','in-result',[])]:
    im=Image.open(glob.glob(os.path.join(S,f'*{k}.png'))[0]).convert('RGB')
    d=ImageDraw.Draw(im)
    if k in ('iftf60','12itkf','lv39vg','sbask6','vpkzlm','1h6dja'): d.rectangle((8,0,86,30),fill=im.getpixel((4,34)))
    for m in mask: d.rectangle(m,fill=im.getpixel((m[0],m[3]+4)))
    im.resize((1512,756),Image.LANCZOS).save(os.path.join(O,n+'.webp'),quality=90,method=6); print(n)
