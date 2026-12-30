import sys, os
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'shots')
from PIL import Image
out,h,*n=sys.argv[1:]; h=int(h); I=[Image.open(f'{R}/{k}.png').convert('RGB') for k in n]; I=[i.resize((i.width*h//i.height,h)) for i in I]
S=Image.new('RGB',(sum(i.width for i in I)+4*len(I),h)); x=0
for i in I: S.paste(i,(x,0)); x+=i.width+4
S.save(f'{R}/{out}.jpg',quality=88)
