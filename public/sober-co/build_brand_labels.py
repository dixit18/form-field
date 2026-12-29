"""Original concept wrap textures informed by Sober & Co.'s published packaging."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import numpy as np, math
D=Path(__file__).parent/'assets';rng=np.random.default_rng(20261229)
F=[('yuzu','YUZU SODA','FLORAL CITRUS','LOW SUGAR','#ffc34c','#b44816'),('grapefruit','GRAPEFRUIT','TART CITRUS','LOW SUGAR','#ff9a85','#b82337'),('ginger','GINGER ALE','GINGER & LIME','ZERO SUGAR','#a8dc35','#226642'),('tonic','TONIC WATER','CLEAN & CRISP','ZERO SUGAR','#ffd646','#c9771e'),('soda','SODA WATER','CLEAN CARBONATION','ZERO SUGAR','#9edbff','#18508b')]
bold=D/'body-bold.ttf'
logo=Image.open(D/'brand/logo.webp').convert('RGBA');logo.thumbnail((365,95))
white=Image.new('RGBA',logo.size,'#fffaf0');white.putalpha(logo.getchannel('A'))
for key,name,note,sugar,bg,accent in F:
 w,h=1280,1440
 col=np.array([int(bg[i:i+2],16) for i in [1,3,5]])
 arr=np.clip(col[None,None,:]+rng.normal(0,1,(h,w,1)),0,255).astype('uint8')
 im=Image.fromarray(arr,'RGB').convert('RGBA');d=ImageDraw.Draw(im)
 d.rectangle((0,0,w,245),fill='#171817');d.rectangle((0,1408,w,h),fill='#191919')
 im.alpha_composite(white,(640-white.width//2,114-white.height//2))
 d=ImageDraw.Draw(im)
 # Product name winds vertically up the can, a simple original label treatment.
 font=ImageFont.truetype(str(bold),112 if len(name)<=10 else 96)
 box=font.getbbox(name);label=Image.new('RGBA',(box[2]-box[0]+24,box[3]-box[1]+24))
 ImageDraw.Draw(label).text((12-box[0],12-box[1]),name,font=font,fill='#141414')
 label=label.rotate(90,expand=True)
 if label.height>925:label.thumbnail((150,925))
 im.alpha_composite(label,(471,295+(925-label.height)//2))
 d=ImageDraw.Draw(im)
 cx,cy,R=719,711,117
 if key in ('soda','tonic'):
  for i in range(10):
   a=i*math.tau/10;d.line((cx+math.cos(a)*33,cy+math.sin(a)*33,cx+math.cos(a)*R,cy+math.sin(a)*R),fill=accent,width=25)
  d.ellipse((cx-21,cy-21,cx+21,cy+21),fill=accent)
 else:
  d.ellipse((cx-R,cy-R,cx+R,cy+R),outline=accent,width=12)
  for i in range(8):
   a=i*45+4;d.pieslice((cx-R+22,cy-R+22,cx+R-22,cy+R-22),a,a+36,fill=accent)
  d.ellipse((cx-13,cy-13,cx+13,cy+13),fill=bg)
 d.text((718,1080),note,font=ImageFont.truetype(str(bold),29),fill='#242424',anchor='mm')
 d.rounded_rectangle((594,1137,848,1191),radius=26,fill='#1a1a1a')
 d.text((721,1163),sugar,font=ImageFont.truetype(str(bold),30),fill='#fff8e6',anchor='mm')
 # Back label: graphic rhythm, not fabricated nutrition facts.
 for x in (110,1170):
  for j in range(7):
   y=365+j*135
   d.ellipse((x-25,y-25,x+25,y+25),outline=accent,width=5)
 im.convert('RGB').save(D/f'label-{key}.webp','WEBP',quality=92)
