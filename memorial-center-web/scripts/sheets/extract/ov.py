import sys,pickle
from PIL import Image,ImageDraw,ImageFont
page=int(sys.argv[1]); box=tuple(map(int,sys.argv[2:6])); out=sys.argv[6]; scale=float(sys.argv[7]) if len(sys.argv)>7 else 0.5
d0=pickle.load(open(f'blk-{page:02d}.pkl','rb')); cw=d0['cw']; pitch=d0['pitch']
TOP,BOT='ABCDEFGHIJ','KLMNOPQRST'
img=Image.open(f'hi/pg-{page:02d}.png').convert('RGB'); d=ImageDraw.Draw(img)
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',30)
cm={'typical':(0,150,0),'premium':(255,110,0),'special':(0,60,255),'tree':(0,190,190),'highlight':(230,0,0)}
for b in d0['blocks']:
    x0,y0,x1,y1=b['rect']; d.rectangle(b['rect'],outline=(255,0,255),width=4)
    d.text((x0+6,y0+pitch*0.6),str(b.get('code')),fill=(255,0,255),font=f)
    for L,k in b['slots'].items():
        upper=(L in TOP)==(b['order']=='AJ'); j=(TOP if L in TOP else BOT).index(L)
        cx=x0+(j+0.5)*cw; cy=y0+(0.5 if upper else 1.5)*pitch
        d.ellipse([cx-7,cy-7,cx+7,cy+7],fill=cm[k],outline=(0,0,0))
im=img.crop(box); im=im.resize((int(im.width*scale),int(im.height*scale))); im.save(out)
