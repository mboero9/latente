#!/usr/bin/env python3
"""Editorial image for Mexico GP 2026 OFFICIAL STARTING GRID after sanctions.
Source: https://www.formula1.com/en/results/2026/races/1298/mexico/starting-grid
Not a photograph of the race; original Latente graphic. This never labels the
unadjusted qualifying order as the official race starting grid.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random

W,H=1080,1350
DEST=Path("frontend/public/instagram/editorial/f1-mexico-grilla-oficial-20261101.jpg")
DEST.parent.mkdir(parents=True,exist_ok=True)
result=[
 ("1","LEWIS HAMILTON","FERRARI","1:16.514","#ee3234"),
 ("2","GEORGE RUSSELL","MERCEDES","1:16.523","#40d9d4"),
 ("3","CHARLES LECLERC","FERRARI","1:16.633","#ee3234"),
 ("4","KIMI ANTONELLI","MERCEDES","1:16.707","#40d9d4"),
 ("5","MAX VERSTAPPEN","RED BULL","1:16.692","#3e83da"),
 ("6","LANDO NORRIS","McLAREN","1:16.824","#f58b22"),
 ("7","ISACK HADJAR","RED BULL","1:16.900","#3e83da"),
 ("8","ARVID LINDBLAD","RACING BULLS","1:17.117","#9cb8ff"),
 ("9","PIERRE GASLY","ALPINE","1:17.153","#fb83ac"),
 ("10","NICO HULKENBERG","AUDI","1:17.306","#c0cbd9"),
]
def font(size,bold=True):
 paths=[
  "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
 ] if bold else [
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
 ]
 for p in paths:
  if Path(p).exists():return ImageFont.truetype(p,size)
 return ImageFont.load_default()
def hexcolor(s): return tuple(int(s[i:i+2],16) for i in (1,3,5))
base=Image.new("RGB",(W,H))
px=base.load()
for y in range(H):
 for x in range(W):
  flare=(max(0,1-abs(y-270)/520)*max(0,1-abs(x-840)/750))
  horizon=(max(0,1-abs(y-1210)/290))
  px[x,y]=(int(7+18*flare+21*horizon),int(15+9*flare+6*horizon),int(30+17*flare+18*horizon))
draw=ImageDraw.Draw(base)
random.seed(41)
# Stadium perspective, sparks, track and racing lights.
for j in range(19):
 y=100+j*24
 draw.line([(0,y),(W,y-165)],fill=(20+j,55+j*2,100+j*3),width=1)
for j in range(50):
 x=random.randrange(0,W);y=random.randrange(70,470)
 rad=random.choice([1,1,2,3])
 draw.ellipse((x-rad,y-rad,x+rad,y+rad),fill=(max(50,random.randrange(90,170)),125,195))
draw.polygon([(0,380),(1080,300),(1080,450),(0,585)],fill=(13,31,54))
draw.line((0,435,1080,355),fill="#28c6f4",width=8)
draw.line((0,444,1080,363),fill="#e70d2a",width=2)
# Mexican flag top left
for i,c in enumerate(["#00834e","#f3f4f8","#cf1529"]):
 draw.rectangle((60+i*17,42,77+i*17,75),fill=c)
draw.text((128,34),"latente.",font=font(49),fill="#37d4ef",stroke_width=1,stroke_fill="#062231")
draw.text((847,31),"F1",font=font(92),fill="#ef263a",stroke_width=1,stroke_fill="#ff6673")
draw.text((60,131),"F1 · GP DE MÉXICO · 1 NOV 2026 · 17:00 ARG",font=font(26),fill="#d4e4f3")
draw.text((56,169),"GRILLA DE LARGADA",font=font(71),fill="#f4f8ff",stroke_width=3,stroke_fill="#182c49")
draw.text((56,248),"OFICIAL · ACTUALIZADA",font=font(58),fill="#ff344c",stroke_width=3,stroke_fill="#47121e")
# Hero panel 3D
draw.rounded_rectangle((51,360,1031,536),radius=28,fill=(25,39,60),outline="#24c7e8",width=5)
draw.rounded_rectangle((58,365,1024,531),radius=25,outline="#f53347",width=2)
draw.rectangle((70,392,79,512),fill="#e31531")
draw.text((105,379),"POLE POSITION",font=font(30),fill="#ffbe43")
draw.text((100,415),"LEWIS HAMILTON",font=font(57),fill="#ffffff")
draw.text((102,487),"FERRARI · #44",font=font(27),fill="#ff8486")
draw.rounded_rectangle((693,406,1007,502),radius=17,fill="#9e1827")
draw.text((705,428),"1:16.514",font=font(44),fill="#ffffff")
draw.text((60,565),"TOP 10 · POSICIONES DE SALIDA",font=font(33),fill="#9ee8ff")
# rows grid
start=621
for i,(p,name,team,timing,color) in enumerate(result):
 y=start+i*57
 draw.rounded_rectangle((53,y,1027,y+53),radius=12,fill=(25,41,64),outline=(42,97,133),width=2)
 draw.rounded_rectangle((57,y+3,121,y+49),radius=9,fill="#a8182b")
 draw.text((70,y+8),p,font=font(31),fill="#ffffff")
 draw.rectangle((129,y+10,136,y+43),fill=hexcolor(color))
 draw.text((148,y+11),name,font=font(29),fill="#ffffff")
 draw.text((606,y+18),team,font=font(17),fill="#b6d7eb")
 draw.text((828,y+12),timing,font=font(25),fill="#f3f7fc")
# bottom footer banner and details
draw.rounded_rectangle((51,1203,1028,1270),radius=14,fill=(127,25,36),outline="#f86c73",width=3)
draw.text((71,1217),"SEGUÍ LA CARRERA EN LATENTE.CFD",font=font(32),fill="#ffffff")
draw.text((65,1285),"Lawson: sale desde boxes · Verstappen: -1 puesto · Bottas: P21",font=font(19),fill="#58e5f7")
draw.text((65,1316),"Fuente: Formula1.com · Grilla oficial con sanciones · Ilustración Latente",font=font(15),fill="#a6c0d5")
base.save(DEST,format="JPEG",quality=91,optimize=True,subsampling=0)
print(f"{DEST} size={DEST.stat().st_size} dimensions={W}x{H}")
