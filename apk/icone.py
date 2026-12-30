from PIL import Image, ImageDraw, ImageFilter
import os
R=os.path.dirname(os.path.abspath(__file__))+'/'
f=Image.open(R+'avant.png').convert('RGBA'); bb=f.getbbox(); print(f.size,bb); f=f.crop(bb)
def fg(S,frac):
    c=Image.new('RGBA',(S,S)); w=int(S*frac); g=f.resize((w,int(f.height*w/f.width)),Image.LANCZOS); y=(S-g.height)//2
    sh=Image.new('RGBA',(S,S)); m=g.split()[3].point(lambda a:int(a*.45)); sh.paste((40,8,20,255),((S-w)//2,y+S//40),m); c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(S/70)))
    c.alpha_composite(g,((S-w)//2,y)); return c
fg(432,.60).save(R+'res/mipmap-xxxhdpi/icone_avant.png'); fg(216,.60).save(R+'res/mipmap-xhdpi/icone_avant.png')
def full(S):
    k=S*4; bg=Image.new('RGBA',(1,k))
    for y in range(k):
        t=y/k; a,b,u=((255,154,74),(255,90,31),t*2) if t<.5 else ((255,90,31),(122,31,58),t*2-1); bg.putpixel((0,y),tuple(int(a[i]+(b[i]-a[i])*u) for i in range(3))+(255,))
    bg=bg.resize((k,k)); m=Image.new('L',(k,k)); ImageDraw.Draw(m).rounded_rectangle((0,0,k-1,k-1),k*.24,fill=255); bg.putalpha(m); bg.alpha_composite(fg(k,.84)); return bg.resize((S,S),Image.LANCZOS)
full(192).save(R+'res/mipmap-xxxhdpi/icone.png'); full(96).save(R+'res/mipmap-xhdpi/icone.png'); full(512).save(R+'icone_512.png')
