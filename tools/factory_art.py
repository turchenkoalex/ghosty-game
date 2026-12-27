"""Графика четвёртого уровня: завод, злые машины, директор с бухгалтершей, инопланетяне, ракета и космос."""
import math,random
from art import C,B,tint
from characters import disc,family
from city_art import part,box,line,haze,ghost_body,trap_light,GD,GW
from lab_art import RM,OR,crates,barrel

HALL_W=856; FLOOR=196                                # пол начинается с этой строки
O='3a3036'; YE=('c98a2e','ecb548','ffdc86'); RD=('a8483f','d06a58','f09a80'); GR=('5f7d62','7f9f78','aac49a'); BL=('4d6f8c','6f93ad','a3c0cf'); DK=('3f3a45','575160','7a7384')

def dither(c,x0,y0,w,h,pal,top,size):
    for y in range(y0,y0+h):
        for x in range(x0,x0+w):
            t=max(0,min(len(pal)-1.01,(y-top)/size*(len(pal)-1))); i=int(t); c.put(x,y,pal[i+((t-i)*16>B[y%4][x%4]+.5)])
def gear(x,y,r,a=0,n=8):
    """Точки шестерни с дыркой"""
    s=set(disc(x,y,r))
    for k in range(n):
        q=a+k*2*math.pi/n; s|=line(x+r*math.cos(q),y+r*math.sin(q),x+(r+r*.28)*math.cos(q),y+(r+r*.28)*math.sin(q),max(1,r*.18))
    return s-disc(x,y,r*.34)
def stripes(c,x,y,w,h):
    for i in range(w):
        for j in range(h): c.put(x+i,y+j,'ecb548' if (i+j)//5%2 else O)

# ---- дальний завод: трубы, цеха с пилообразной крышей, дым; сверху прозрачно
def far_works(w=1280):
    r=random.Random(41); c=C(w,240,True)
    for d,col,hi,win in((0,'c79a94','d8b0a4','f3d4b4'),(1,'a97c84','be948f','f9d6a0')):
        x=0
        while x<w:
            k=r.randrange(3); n=r.randint(70,120); h=r.randint(46,74)-d*8; y=206-h
            if k==0:                                 # трубы с дымом
                for j in range(r.choice((1,2,3))):
                    X=x+10+j*24; H=r.randint(104,146)-d*22; T=206-H
                    for q in range(4):
                        for p in disc(X+6+q*11+r.randint(-2,2),T-7-q*7,6+q*2.4,4+q*1.5): c.put(*p,('f0d2c4','eccbbd','f3d9c8','f3d9c8')[q])
                    for yy in range(T,210):
                        g=(yy-T)//40; c.rect(X-g,yy,12+2*g,1,col); c.rect(X-g,yy,3,1,hi)
                    c.rect(X-1,T,14,3,hi); c.rect(X,T+12,12,4,'d98a74')
                n=84
            if k==1:                                 # цех с зубьями крыши
                c.rect(x,y,n,h+8,col); c.rect(x,y,2,h+8,hi)
                for q in range(0,n-20,24):
                    for j in range(16): c.rect(x+q,y-16+j,int(j*1.5)+1,1,hi if j<2 else col); c.rect(x+q,y-16+j,2,1,hi)
                for q in range(x+8,x+n-10,14): c.rect(q,y+12,8,12,win); c.rect(q+4,y+12,1,12,col)
            if k==2:                                 # кран и бак
                c.rect(x+20,206-120,5,124,col); c.rect(x+4,206-120,78,4,col); c.rect(x+4,206-120,78,1,hi); c.rect(x+70,206-116,1,30,col); c.rect(x+66,206-86,9,6,hi)
                for q in range(6): c.rect(x+26+q*9,206-117+q%2,1,2,hi)
                for p in disc(x+60,184,20,24): c.put(*p,col)
                for p in disc(x+53,176,6,10): c.put(*p,hi)
            x+=n+r.randint(4,30)
        c.rect(0,206,w,34,col)
    return c

# ---- цех: кирпич с большими окнами, фермы под потолком; сквозь стёкла виден дальний завод
def hall(seed):
    r=random.Random(seed); w=HALL_W; c=C(w,240); m,l,d,s=('b08878','c49c88','9a7268','85625c') if seed==1 else ('8f8a90','a5a0a2','7c7680','6a6470')
    c.rect(0,0,w,240,m)
    if seed==1:
        for y in range(0,FLOOR,8):
            c.rect(0,y,w,1,s)
            for x in range(8*(y//8%2),w,16):
                c.rect(x,y,1,8,s); k=r.random()
                if k<.28: c.rect(x+1,y+1,15,7,l if k<.14 else d)
    else:                                            # гофрированный металл
        for x in range(0,w,8): c.rect(x,0,2,FLOOR,l); c.rect(x+6,0,2,FLOOR,d)
        for y in(70,140):
            c.rect(0,y,w,2,s)
            for x in range(4,w,16): c.rect(x,y+3,2,2,l)
    for cx,W in((150,92),(428,76),(706,92)):         # окна из мелких стёкол
        c.rect(cx-W-5,46,2*W+10,96,'5c4a52'); c.rect(cx-W-5,46,2*W+10,2,'8a7078')
        for y in range(50,138):
            for x in range(cx-W,cx+W):
                if (x-cx+W)%23>1 and (y-50)%22>1: c.p[y][x]=None
        for k in range(5):                           # пыльные и целые стёкла
            i,j=r.randrange(2*W//23),r.randrange(4)
            for y in range(j*22+52,j*22+72):
                for x in range(cx-W+i*23+2,min(cx+W,cx-W+i*23+23)):
                    if (x+y)%2: c.put(x,y,'e9c9b4')
        c.rect(cx-W-8,142,2*W+16,5,'c9a692'); c.rect(cx-W-8,147,2*W+16,2,s)
    for x in(12,290,568,844):                        # колонны и пятна света
        c.rect(x-9,20,18,FLOOR-20,'6d5f6c'); c.rect(x-9,20,4,FLOOR-20,'8d7d8a'); c.rect(x+5,20,4,FLOOR-20,'574a57'); c.rect(x-12,FLOOR-10,24,10,'574a57'); c.rect(x-12,FLOOR-10,24,2,'8d7d8a')
        for y in range(34,FLOOR-14,14): c.rect(x-3,y,2,2,'a596a0'); c.rect(x+1,y,2,2,'a596a0')
    c.rect(0,0,w,9,'574a57'); c.rect(0,9,w,2,'3a3036'); c.rect(0,24,w,5,'6d5f6c'); c.rect(0,24,w,1,'8d7d8a'); c.rect(0,29,w,1,'3a3036')
    for x in range(0,w,28):                          # раскосы фермы
        for k in range(14): c.rect(x+k,11+k,3,1,'6d5f6c'); c.rect(x+27-k,11+k,3,1,'6d5f6c')
    for x in(220,498,776) if seed==1 else (80,360,640):   # шестерни на стене
        for a,b,q in((x,170,13),(x+21,160,8)): part(c,gear(a,b,q,.2),('806860','8f766c','a38a7e'),'6d5a60')
    stripes(c,0,FLOOR-3,w,3); c.rect(0,FLOOR,w,44,'857a80'); c.rect(0,FLOOR,w,2,'a89c9e')
    for y,q in((207,0),(222,40)):
        c.rect(0,y,w,1,'6f656c')
        for x in range(q,w,80): c.rect(x,y+1,1,15,'6f656c')
    for _ in range(200): c.rect(r.randrange(w-3),r.randrange(FLOOR+3,239),2,1,r.choice(('a89c9e','6f656c')))
    for _ in range(7):                               # масляные лужи
        for p in disc(r.randrange(20,w-20),r.randrange(212,234),r.randint(6,13),2): c.put(*p,'5f5560')
    return c

def factory_gate():
    """Проём из двора в цех и из цеха на площадку, 110x240"""
    c=C(110,240); c.rect(3,0,104,FLOOR+2,'a5665a'); c.rect(3,0,5,FLOOR+2,'c9887a'); c.rect(99,0,8,FLOOR+2,'84504c')
    for y in range(0,FLOOR,8):
        c.rect(3,y,104,1,'8a544e')
        for x in range(3+8*(y//8%2),107,16): c.rect(x,y,1,8,'8a544e')
    for y in range(50,FLOOR+2):
        for x in range(20,90):
            if y>58 or 20+(58-y)<x<89-(58-y): c.p[y][x]=None
    stripes(c,15,50,5,FLOOR-50); stripes(c,90,50,5,FLOOR-50)
    c.rect(22,10,66,32,O); c.rect(24,12,62,28,'fbe6bf')
    for a,b,q in((44,26,8),(63,26,6)): part(c,gear(a,b,q,.3),RD,O)
    return c

def yard():
    """Двор со стартовой площадкой, сверху прозрачно; площадка вокруг x=691"""
    r=random.Random(9); w=HALL_W; c=C(w,240); c.rect(0,FLOOR,w,44,'b9a28e'); c.rect(0,FLOOR,w,2,'dcc6ac')
    for x in range(0,w,72): c.rect(x,FLOOR+2,1,42,'9c8778')
    for y in(210,226): c.rect(0,y,w,1,'9c8778')
    for _ in range(170): c.rect(r.randrange(w-3),r.randrange(FLOOR+3,239),2,1,r.choice(('dcc6ac','9c8778')))
    for x in range(0,w,34):                          # забор
        c.rect(x,142,4,54,'8a6f70'); c.rect(x,142,1,54,'ab8e8a')
    for y in(150,172,190): c.rect(0,y,w,2,'8a6f70')
    for x in range(0,w,6):
        for y in range(152,190,6): c.put(x+(y//6%2)*3,y,'a88b88'); c.put(x+(y//6%2)*3+1,y+1,'a88b88')
    X=691                                            # вышка и плита
    c.rect(X+54,24,20,FLOOR-24,'b0584c'); 
    for y in range(28,FLOOR-4,14):
        for x in range(X+57,X+71):
            for j in range(12):
                if abs((x-X-57)-j*14/12)>1.4 and abs((X+70-x)-j*14/12)>1.4: c.p[y+j][x]=None
    c.rect(X+54,24,2,FLOOR-24,'dc8c74'); c.rect(X+52,20,24,5,'dc8c74'); c.rect(X+62,8,3,12,'b0584c'); c.rect(X+61,5,5,4,'ff6a50')
    for y in(66,122): c.rect(X+32,y,24,4,'b0584c'); c.rect(X+32,y,24,1,'dc8c74')
    c.rect(X-58,FLOOR-2,116,10,'7d6f78'); c.rect(X-58,FLOOR-2,116,2,'a596a0'); stripes(c,X-58,FLOOR+8,116,4)
    return c

def shutter(open_):
    """Ворота между цехами, 44x176; лампа над деталью"""
    c=C(44,176); c.rect(3,1,38,174,'8d7f8a')
    for y in range(4,150,9): c.rect(3,y,38,7,'a7989f'); c.rect(3,y,38,1,'c9bbbd'); c.rect(3,y+7,38,2,'6f626d')
    stripes(c,3,150,38,20); c.rect(3,170,38,5,'574a57')
    c.rect(9,70,26,30,O)
    for p in disc(21.5,85,9.5): c.put(*p,'6fcf8a' if open_ else 'e2564a')
    for p in disc(18.5,82,3): c.put(*p,'d8ffd8' if open_ else 'ffc0a8')
    c.outline(O); return c

# ---- предметы, стоят на нижнем крае
def press():
    c=C(70,92); part(c,box(4,82,62,9),DK,O); part(c,box(6,10,9,73)|box(55,10,9,73),YE,O,20); part(c,box(4,3,62,14),YE,O,18)
    part(c,box(29,17,12,24),RM,O); part(c,box(18,40,34,12),RM,O); part(c,box(20,72,30,10),DK,O); c.rect(24,68,22,4,'dc8c62')
    for p in disc(60,28,3): c.put(*p,'ff6a50')
    return c
def gears():
    c=C(70,54); part(c,gear(24,30,17,.1,10),('8d6a50','ad8564','cda884'),O); part(c,gear(51,36,12,.3),RM,O); part(c,gear(48,14,7,.2),YE,O); return c
def boiler():
    c=C(64,86); part(c,box(12,24,40,56)|disc(32,24,20,12),('a5664c','c98662','e8b088'),O,16)
    for y in(34,52,70): c.rect(12,y,41,2,'8a5644')
    for p in disc(32,43,6): c.put(*p,'fbe6bf')
    c.rect(32,39,1,5,'c9483e'); part(c,box(26,2,9,12),DK,O); c.rect(24,60,16,8,O); c.rect(26,62,12,4,'ffb45e'); part(c,box(14,79,8,6)|box(42,79,8,6),DK,O); return c

# ---- детали ракеты 40x40 и сама ракета 84x150; кадр n: собрано n деталей, 7: призрак внутри
PARTS=('Engine','Fins','Tank','Hull','Window','Nose')
RW=('b9aeb4','e6dcd8','fffaf2')
def ghost_face(c,x,y):
    for p in disc(x,y,6): c.put(*p,'82e6a0')
    for p in disc(x-2,y-2,2.4): c.put(*p,'baf9c0')
    for s in(-2,2): c.rect(x+s,y-1,1,3,'12302b')
    c.rect(x-1,y+3,3,1,'12302b')
def rocket(n):
    c=C(84,150); X=42
    if n>=1: part(c,{(x,y) for y in range(124,143) for x in range(84) if abs(x-X)<=8+(y-124)*.5},DK,O); part(c,box(X-12,118,25,8),RM,O)
    if n>=2:
        for s in(-1,1): part(c,{(X+s*q,y) for q in range(17,37) for y in range(84,142) if 84+(q-17)*1.5<=y<=128+(q-17)*.7},RD,O)
    body=lambda a,b:{(x,y) for y in range(a,b) for x in range(84) if abs(x-X)<=20-max(0,(y-100)/20)*3-max(0,(56-y)/20)*3}
    if n>=3: part(c,body(86,120),('b8743c','dc9a52','f6c684'),O,14); c.rect(X-18,96,37,2,'9c6034'); c.rect(X-17,108,35,2,'9c6034')
    if n>=4: part(c,body(44,88),RW,O,14); c.rect(X-19,80,39,4,'d06a58')
    if n>=5:
        part(c,disc(X,63,11),YE,O)
        for p in disc(X,63,8): c.put(*p,'4d6f8c' if n<7 else 'a3dce8')
        if n>=7: ghost_face(c,X,64)
        for k in range(4): c.put(X-5+k,59-k//2,'ffffff')
    if n>=6: part(c,{(x,y) for y in range(8,46) for x in range(84) if abs(x-X)<=17.5*math.sqrt(max(0,(y-7)/38))},RD,O,9); c.rect(X,2,1,7,O); part(c,disc(X,3,2),YE,O)
    return c
def rocket_part(k):
    c=C(40,40)
    if k=='Engine':
        part(c,{(x,y) for y in range(20,37) for x in range(40) if abs(x-20)<=6+(y-20)*.55},DK,O); part(c,box(9,6,23,14),RM,O); c.rect(12,10,17,2,'dc8c62'); c.rect(12,14,17,2,'dc8c62')
        for p in disc(20,29,3): c.put(*p,'ffb45e')
    if k=='Fins':
        for s in(-1,1): part(c,{(20+s*q,y) for q in range(3,18) for y in range(4,38) if 4+(q-3)*1.4<=y<=28+(q-3)*.6},RD,O)
    if k=='Tank':
        part(c,box(9,9,22,22)|disc(20,9,11,5)|disc(20,31,11,5),('b8743c','dc9a52','f6c684'),O,9); c.rect(9,14,23,2,'9c6034'); c.rect(9,25,23,2,'9c6034'); c.rect(17,18,6,5,'fbe6bf')
    if k=='Hull': part(c,box(6,4,28,32),RW,O,10); c.rect(6,30,28,3,'d06a58'); [c.rect(x,y,2,2,'9c9098') for x in(9,29) for y in(7,24)]
    if k=='Window':
        part(c,disc(20,20,15),YE,O)
        for p in disc(20,20,10.5): c.put(*p,'6fa8bc')
        for q in range(7): c.rect(13+q,18-q//2,2,1,'ffffff')
        for a in range(6): c.rect(20+12.6*math.cos(a*1.047),20+12.6*math.sin(a*1.047),2,2,'8a5a2c')
    if k=='Nose': part(c,{(x,y) for y in range(7,36) for x in range(40) if abs(x-20)<=14*math.sqrt(max(0,(y-6)/29))},RD,O,8); c.rect(6,33,29,3,'fbe6bf'); c.rect(20,2,1,6,O)
    return c
def part_plate():
    c=C(142,24); c.rect(1,1,140,22,'5a4760'); c.outline('2f2338')
    for i in range(6): c.rect(3+i*23,3,21,18,'6d5a74')
    return c
def halo(i):
    """Сияние вокруг детали, 64x64"""
    c=C(64,64)
    for y in range(64):
        for x in range(64):
            d=math.hypot(x-31.5,y-31.5); a=math.atan2(y-31.5,x-31.5)
            if 18<d<30 and math.cos(a*8+i*math.pi/2)>.3 and (30-d)/12*14>B[y%4][x%4]: c.put(x,y,'fff0b0')
    return c
def flame(i):
    c=C(40,56); h=(44,52,47,54)[i]
    for col,k in(('e2564a',1),('ff9a4e',.72),('ffe08e',.45),('fffbe8',.2)):
        for y in range(int(h*k)+2):
            t=y/(h*k+2); w=15*k**.6*(1-t)**.6*(1+.12*math.sin(y*.9+i*2))
            for x in range(40):
                if abs(x-19.5-math.sin(y*.3+i)*t*2)<=w: c.put(x,y,col)
    return c
def smoke(i):
    c=C(36,36); part(c,(disc(18,18,13),disc(12,20,9)|disc(23,16,10)|disc(20,24,8),disc(13,15,9)|disc(23,21,10))[i],('c9b4ae','e6d4ca','fbeee2'),'a8928f'); return c
def ignite(i):
    """Кнопка зажигания, 150x46"""
    c=C(150,46); c.rect(2,1,146,44,'574a57'); stripes(c,2,1,146,5); stripes(c,2,40,146,5); y=2 if i else 0
    c.rect(10,9+y,130,28,'8a2f34'); c.rect(10,9+y,130,24,'e2564a' if not i else 'ff7a5c'); c.rect(10,9+y,130,2,'ffb09a'); c.outline(O); return c

# ---- злые машины 72x72, лицом вправо; Act: атака
MACHINES=('Car','Tractor','Roller','Crane','Saw','Welder')
def machine(kind,i,act=False):
    c=C(72,72); G=70; ph=2*math.pi*i/4; b=i%2; eye='ff6a50' if act else 'ffe9a8'
    def look(x,y,r=5,gap=12):                        # сердитые фары
        for q in(x,x+gap):
            for p in disc(q,y,r+1): c.put(*p,O)
            for p in disc(q,y,r): c.put(*p,eye)
            for p in disc(q+1,y+1,r*.45): c.put(*p,O)
        for k in range(r*2): c.rect(x-r+k,y-r-1+k//2,1,2,O); c.rect(x+gap+r-k,y-r-1+k//2,1,2,O)
    def wheel(x,r):
        part(c,disc(x,G-r,r),DK,O); part(c,disc(x,G-r,r*.45),RM,O); c.rect(x+r*.65*math.cos(ph),G-r+r*.65*math.sin(ph),2,2,'a596a0')
    def teeth(x,y,w):
        c.rect(x,y,w,7,O)
        for k in range(0,w-2,4): c.rect(x+1+k,y+1,3,2+(1 if act else 0),'fff6e4'); c.rect(x+1+k,y+5,3,1,'fff6e4')
    if kind=='Car':
        y=30-b; part(c,box(16,y-4,30,18)|line(16,y+12,22,y-3,3),RD,O); c.rect(21,y,9,9,'a3c0cf'); c.rect(33,y,10,9,'a3c0cf'); c.rect(21,y,9,2,'e6f2f2'); c.rect(33,y,10,2,'e6f2f2')
        part(c,box(6,y+11,60,20)|disc(62,y+21,5,9),RD,O,18); wheel(18,10); wheel(40,10); look(50,y+15,4,11); teeth(48,y+22,19)
    if kind=='Tractor':
        y=26-b; part(c,box(10,y-14,24,30),GR,O); c.rect(14,y-10,16,14,'a3c0cf'); c.rect(14,y-10,16,2,'e6f2f2'); part(c,box(26,y+4,34,24),GR,O,12)
        part(c,box(46,y-10,5,14),DK,O); c.rect(46,y-13-b,5,2,'c9b4ae'); look(44,y+10,4,11); teeth(40,y+20,20); wheel(20,18); wheel(52,10)
        a=-14 if act else 0; part(c,line(54,50,63,48+a,2),YE,O); part(c,{(x,q) for q in range(40+a,57+a) for x in range(60,72) if x>=60+abs(q-48-a)*.4},YE,O)
    if kind=='Roller':
        y=22-b; part(c,box(8,y-8,26,28),YE,O); part(c,box(4,y+16,46,18),YE,O,14); part(c,box(40,y-2,6,18),DK,O)
        look(17,y+1,4,11); teeth(13,y+9,18); wheel(15,13); part(c,disc(53,G-17,17),RM,O,11); part(c,disc(53,G-17,5),YE,O)
        for k in range(3): c.rect(53+12*math.cos(ph+k*2.1),G-17+12*math.sin(ph+k*2.1),2,2,'575160')
    if kind=='Crane':                                # крюк, трос рисуется отдельно
        part(c,box(30,0,12,8),DK,O); part(c,disc(36,20,17,14),YE,O,10); stripes(c,24,30,24,3); look(31,18,4,11)
        part(c,line(36,33,36,42,2.4)|{p for p in disc(35,53,13)-disc(35,53,7.6) if not(p[0]<34 and p[1]<53)}|line(23,52,22,46,2),RM,O)
        if act: teeth(27,25,18)
    if kind=='Saw':
        a=ph/3.2; 
        teeth_=set(disc(36,44,18))
        for k in range(12):                          # острые зубья, загнуты по ходу
            q=a+k*math.pi/6
            for t in range(9): teeth_|=disc(36+(17+t)*math.cos(q+t*.035),44+(17+t)*math.sin(q+t*.035),max(.6,3.4-t*.36))
        part(c,teeth_,RM,O,10); [c.put(*p,'7a8492') for p in disc(36,44,13.5)-disc(36,44,12.5)]
        for sg in(-1,1): w=10 if b else 5; part(c,line(36+sg*8,16,36+sg*17,9,1.6),DK,O); c.rect(36+sg*18-w,5,2*w+1,2,'e6ebec')
        part(c,disc(36,28,15,12),OR,O); look(33,27,4,11); act and teeth(29,33,18)
    if kind=='Welder':
        y=26+b; part(c,line(36,y-12,36,y-17,1.6),DK,O); w=17 if b else 9; c.rect(36-w,y-20,2*w+1,2,'e6ebec')
        part(c,box(20,y-10,32,26)|disc(36,y+15,15,6),BL,O,12); c.rect(24,y-6,25,13,O); c.rect(25,y-5,23,11,'2f3f4c'); look(33,y,3,9)
        part(c,line(46,y+14,58,y+20,2.6),DK,O); c.rect(58,y+19,8,3,'dc8c62')
        for k in range(5 if act else 2):
            q=k*1.26+i; r=6 if act else 3; c.rect(67+r*math.cos(q)*.6,y+20+r*math.sin(q),2,2,'fff6b0')
    return c
def shot(k,i):
    c=C(28,28)
    if k=='Puff': part(c,disc(9,17,(5,6,6.5,6)[i])|disc(19,17,(5,5.5,6.5,6)[i])|disc(14,10+i%2,7),('c9b4ae','e6d4ca','fffaf2'),'a8786c'); return c
    for a in range(8):
        r=(11,7)[(a+i)%2]
        for p in line(14,14,14+r*math.cos(a*.785+i*.3),14+r*math.sin(a*.785+i*.3),1): c.put(*p,'ff9a4e')
    for p in disc(14,14,5.6): c.put(*p,'ffe08e')
    for p in disc(14,14,3): c.put(*p,'fffbe8')
    return c
def scrap(k):
    """Гайка и шестерёнка: ими кидаются, как мусором"""
    c=C(20,20)
    if k=='Nut': part(c,{(x,y) for x in range(20) for y in range(20) if abs(y-10)<=7 and abs(x-10)+abs(y-10)*.55<=8.4}-disc(10,10,3.4),RM,O)
    else: part(c,gear(10,10,6.4,.2,7),YE,O)
    return c

# ---- директор 180x160 и бухгалтерша 84x84
PD=('6a76a8','8d9ccb','bcc8ec'); DO='2c2f58'
def director(i,angry=False):
    c=C(180,160); X=88; ph=2*math.pi*i/6; b=round(math.sin(ph)*1.5); Y=58+b
    part(c,line(X-44,104+b,X-62,(78 if angry else 126)+b,9)|disc(X-65,(70 if angry else 134)+b,10),PD,DO)
    s=set()
    for y in range(82+b,159):
        t=(y-82-b)/76; w=(38+24*min(1,t*2.4))*(1-.2*max(0,t-.45))
        for x in range(180):
            if abs(x-X+6*t*math.sin(ph+t*3))<=w and y<=146+8*math.sin(x*.24+ph)+4*math.sin(x*.6-ph): s.add((x,y))
    part(c,s,PD,DO,28)
    for y in range(90+b,136+b):                      # пиджак, рубашка, красный галстук
        w=int(17*(1-(y-90-b)/46)); c.rect(X+4-w,y,2*w+1,1,'eef0fb')
        for k in range(6): c.put(X+4-w-k,y,'454c80'); c.put(X+4+w+k,y,'454c80')
    part(c,{(x,y) for y in range(92+b,136+b) for x in range(180) if abs(x-X-4)<=(3+abs(y-96-b)*.4 if y<100+b else 3+min(5,(y-100-b)*.16)-max(0,y-130-b))},RD,DO)
    c.rect(X+26,112+b,18,3,'454c80'); c.rect(X+30,104+b,2,8,'f0c765'); c.rect(X+35,104+b,2,8,'eef0fb')       # карман с ручками
    part(c,line(X+48,104+b,X+62,(92 if angry else 108)+b,9),PD,DO); hy=(86 if angry else 106)+b       # рупор
    part(c,{(x,y) for x in range(X+58,min(180,X+88)) for y in range(160) if abs(y-hy)<=4+max(0,x-X-64)*.55},YE,DO); part(c,disc(X+64,hy+5,8),PD,DO)
    for sg in(-1,1): part(c,disc(X+sg*33,Y+6,6,8),PD,DO)
    part(c,disc(X,Y+2,32,29)|disc(X-14,Y+18,18,14)|disc(X+16,Y+18,18,14),PD,DO,18)
    part(c,{p for p in disc(X,Y-10,36,27) if p[1]<=Y-12},('d9d2cc','f6f0e8','ffffff'),DO,14); part(c,box(X-40,Y-13,84,5),('d9d2cc','f6f0e8','ffffff'),DO)     # белая каска
    c.rect(X-4,Y-36,9,23,'ffffff'); part(c,gear(X+2,Y-22,6,.2),RD,DO)
    for sg in(-1,1):                                 # глаза, брови
        x=X+6+sg*12
        for p in disc(x,Y+3,6.4,7.4 if angry else 6): c.put(*p,DO)
        for p in disc(x,Y+3,4.8,5.8 if angry else 4.4): c.put(*p,'fff2b8' if not angry else 'ffb08a')
        c.rect(x-1,Y+2,3,4,DO)
        for k in range(15): c.rect(x+sg*(k-6),Y-4-k//(2 if angry else 4),1,4,'3b4070')
    part(c,disc(X+6,Y+13,6,4.6),('8d9ccb','bcc8ec','dfe6fb'),DO)
    if angry:
        for p in disc(X+6,Y+24,12,6): c.put(*p,DO)
        c.rect(X-3,Y+19,18,3,'ffffff')
    else: c.rect(X-4,Y+23,20,2,DO); c.rect(X-6,Y+25,3,2,DO); c.rect(X+15,Y+25,3,2,DO)
    for sg in(-1,1): part(c,line(X+6,Y+18,X+6+sg*14,Y+20,2.6),('454c80','5d659c','7d86bc'),DO)    # усы
    return c
PA=('9a7fb0','bfa6d2','e2d2ee'); AO='4a3560'
def accountant(i,pose='Count'):
    """Бухгалтерша: пышная, с копной рыжих кудрей, очками, бусами и счётами; 84x84"""
    c=C(84,84); ph=2*math.pi*i/8; b=round(math.sin(ph)*1.3); X=38; Y=32+b; HR=('9c4a34','c46a42','e8966a')
    if pose=='Lunch': Y=40
    def curls(pts,r):                                # копна из отдельных завитков
        for k,(x,y) in enumerate(pts):
            q=r+(k%3)*.7; part(c,disc(x,y,q),HR,'5c2a28',q*.5)
            for a in range(5): c.put(x+q*.45*math.cos(a*1.1+k),y+q*.45*math.sin(a*1.1+k),HR[0])
    sway=lambda k:math.sin(ph+k)*.7
    curls([(X+sway(k)+21*math.cos(t),Y-3+17*math.sin(t)) for k,t in enumerate((2.5,2.95,3.4,3.85,4.3,4.75,5.2,5.65,6.1,.25,.65))]+[(X-22+sway(1),Y+12),(X+22+sway(2),Y+11),(X-19,Y+19)],6)
    body=set()                                       # круглое тело с дымным низом
    for y in range(Y+8,83):
        t=(y-Y-8)/40; w=13+13*math.sin(min(1,t*1.25)*math.pi*.62)
        for x in range(84):
            if abs(x-X+3*t*math.sin(ph+t*3))<=w and y<=Y+43+4*math.sin(x*.7+ph): body.add((x,y))
    part(c,body,PA,AO,12)
    for x,y in body:                                 # платье в горошек
        if y>Y+20 and (x-X)%8<2 and (y-Y+(4 if (x-X)//8%2 else 0))%8<2: c.put(x,y,'f6eaf8')
    for k in range(-3,5): [c.put(*p,'fff0b8') for p in disc(X+1+k*3.4,Y+18-abs(k-.5)*.9,1.4)]        # бусы
    up=pose=='Toss'
    part(c,line(X-21,Y+21,X-27,Y+(8 if up else 30),4),PA,AO); part(c,line(X+20,Y+21,X+27,Y+(10 if up else 25),4),PA,AO)
    if up: part(c,box(X+22,Y-8,14,16),('d9cfc8','fbf4ea','ffffff'),AO); [c.rect(X+24,Y-5+k*3,10,1,'a08aa8') for k in range(4)]
    else:                                            # счёты
        part(c,box(X+22,Y+19,21,17),('8a5a40','b07a54','d2a078'),AO); c.rect(X+24,Y+21,17,13,'fbe6bf')
        for k in range(3): c.rect(X+24,Y+23+k*4,17,1,'8a5a40'); [c.rect(X+25+(q*3+(6 if (q+k+i//2)%4>1 else 0))%15,Y+22+k*4,2,3,('d06a58','6f93ad','7f9f78')[k]) for q in range(4)]
    part(c,disc(X,Y+2,14,12.5)|disc(X-7,Y+8,7,6)|disc(X+8,Y+8,7,6),PA,AO,7)        # щёки
    curls([(X-12+sway(3),Y-8),(X-5+sway(4),Y-11),(X+3+sway(5),Y-12),(X+11+sway(6),Y-8)],4.6)
    for sg in(-1,1):
        x=X+3+sg*6
        for p in disc(x,Y+2,5.4,4.8): c.put(*p,'a8483f')
        for p in disc(x,Y+2,4.2,3.6): c.put(*p,'ffffff')
        c.rect(x+sg*4,Y-3,3,2,'a8483f'); c.rect(x+sg*6,Y-4,2,2,'a8483f')            # очки «кошачий глаз»
        if pose=='Lunch': [c.put(x+k,Y+2+k,AO) or c.put(x+k,Y+2-k,AO) for k in(-2,-1,0,1,2)]
        else: c.rect(x+(i//2%2),Y+1,2,3,AO)
        c.rect(X+3+sg*11-1,Y+8,3,2,'e58fa8')
    if up: [c.put(*p,'c9405a') for p in disc(X+3,Y+10,3.6,3)]; [c.put(*p,AO) for p in disc(X+3,Y+10,2.2,1.6)]
    else: c.rect(X,Y+9,7,2,'c9405a'); c.rect(X+1,Y+8,2,1,'c9405a'); c.rect(X+4,Y+8,2,1,'c9405a'); c.rect(X+2,Y+11,3,1,'c9405a')
    if pose=='Lunch':
        for k in range(4):
            a=k*math.pi/2+i*math.pi/8; x,y=X+24*math.cos(a),Y-26+4*math.sin(a); c.rect(x-2,y,5,1,'ffe08e'); c.rect(x,y-2,1,5,'ffe08e')
    return c

# ---- инопланетяне и подарок
def ufo(i,kid=False):
    c=C(130,76); X=65; b=0
    for p in disc(X,30,30,27):
        if p[1]<=34: c.put(*p,'a9d8d4' if (p[0]+p[1])%2 else 'c4e8e0')
    for p in disc(X-13,15,5,7): c.put(*p,'f2fffb')
    for x,h in((X-15,0),(X+15,1)) if not kid else ((X-19,0),(X+19,1)):              # двое с усиками
        y=25+(i//2+h)%2; part(c,disc(x,y,8,8.5)|disc(x,y+8,6,5),('b06a9c','d48fc0','f2c0e0'),O)
        for s in(-1,1): part(c,line(x+s*3,y-7,x+s*6,y-13,.7)|disc(x+s*6,y-14,1.6),('b06a9c','d48fc0','f2c0e0'),O)
        for s in(-1,1): [c.put(*p,O) for p in disc(x+s*3.4,y,2.4,3.2)]; c.put(x+s*3.4,y-1,'ffffff')
        c.rect(x-2,y+5,5,1,O)
    if kid: ghost_face(c,X,27)
    part(c,disc(X,46,60,14),('6f7f9c','98a8bf','ccd8e2'),O,34); part(c,disc(X,41,42,7),('8a7aa8','ab9ac6','d2c6e6'),O)
    for k in range(7):
        x=X-48+k*16; y=48+round(5*math.cos((k-3)*.42)); q=('ffe08e','ff8f7a','8ee07f')[(k+i)%3]
        for p in disc(x,y,3.4): c.put(*p,O)
        for p in disc(x,y,2.4): c.put(*p,q)
    part(c,disc(X,59,18,5),DK,O); [c.put(*p,'d8fff0') for p in disc(X,61,13,2)]
    return c
def ufo_beam(i):
    c=trap_light(i); from art import hx
    m={hx('fffbe2'):hx('f2fffb'),hx('ffe9a0'):hx('b8f3e0'),hx('f6c877'):hx('7fd8c8')}
    c.p=[[v and m.get(v,v) for v in r] for r in c.p[::-1]]; return c      # из тарелки вниз, расширяясь
def present():
    c=C(28,28); part(c,box(4,11,20,15),BL,O); part(c,box(2,8,24,6),BL,O); c.rect(12,8,4,18,'f0c765'); c.rect(12,8,1,18,'fff0b8')
    part(c,disc(9.5,5,4.4,2.8)|disc(18,5,4.4,2.8),YE,O); return c

# ---- космос
def space():
    r=random.Random(77); c=C(427,240); dither(c,0,0,427,240,('2a2448','332b56','3f3361','503c6a','6a4a72'),0,240)
    for _ in range(150):
        x,y=r.randrange(427),r.randrange(240); c.put(x,y,r.choice(('b9a8d0','e6d8f0','fff6e4')))
    for _ in range(16):
        x,y=r.randrange(4,423),r.randrange(4,236); c.rect(x-1,y,3,1,'e6d8f0'); c.rect(x,y-1,1,3,'e6d8f0'); c.put(x,y,'ffffff')
    return c
def star():
    c=C(2,12); [c.put(x,y,'fff6e4' if y>5 else 'b9a8d0') for x in range(1 ) for y in range(12)]; return c
def planet(k):
    if k=='EarthNight':          # ночная сторона во время затмения: огни городов и красная кромка
        c=C(180,180); d=disc(90,90,84)
        for x,y in d:
            r=math.hypot(x-89.5,y-89.5); q=(r-68)/16*15
            c.put(x,y,'ffb070' if r>82.4 else 'e2563e' if r>80.5 else '8a2f3c' if q>B[y%4][x%4] else '1c1830')
        for x,y,a,b in((60,60,26,18),(78,82,16,22),(120,104,28,17),(104,48,14,8),(62,132,16,8)):
            for p in disc(x,y,a,b)&disc(90,90,68): c.put(*p,'292240')
            for i in range(int(a*.6)):
                t=i*2.4; k=(i/(a*.6))**.5*.8; c.put(int(x+a*k*math.cos(t)),int(y+b*k*math.sin(t)),('ffd98a','f0a860')[i%2])
        return c
    if k=='Earth':
        c=C(180,180); part(c,disc(90,90,84),('4a7f9c','6fb0c4','a8dce0'),'2f3f5c',50)
        d=disc(90,90,82)
        for x,y,a,b in((60,60,26,18),(78,82,16,22),(120,104,28,17),(104,48,14,8),(62,132,16,8)):
            for p in disc(x,y,a,b)&d: c.put(*p,'8fb87c' if (p[0]-x)/a+(p[1]-y)/b<.5 else '6f9a68')
        for x,y,a in((44,92,22),(112,70,26),(96,140,30),(140,84,14)):
            for p in disc(x,y,a,4)&d: c.put(*p,'fbf4ea')
        return c
    c=C(120,120); part(c,disc(60,60,55),('a89cb0','d2c8cc','f6eee4'),'4a3f60',34); d=disc(60,60,53)
    for x,y,q in((40,42,10),(76,36,7),(66,70,14),(34,78,6),(90,74,8),(54,98,7)):
        for p in disc(x,y,q,q*.85)&d: c.put(*p,'b8acb8')
        for p in disc(x+1,y+1,q*.8,q*.65)&d: c.put(*p,'c6bac2')
    return c
def factory_goal():
    """Значок ракеты на полоске пути"""
    c=C(20,19); c.rect(8,5,5,10,'e6dcd8'); c.rect(9,2,3,3,'d06a58'); c.rect(5,11,3,5,'d06a58'); c.rect(13,11,3,5,'d06a58'); c.rect(9,15,3,3,'ffb45e'); c.rect(9,7,3,3,'6fa8bc'); c.outline(O); return c
def factory_card(active):
    from art import sky
    c=C(84,52); view=C(80,48); s=sky(); f=far_works()
    for y in range(48):
        for x in range(80): view.p[y][x]=f.p[y*4+44][(x*4+40)%1280] or s.p[y*4][x*3+40]
    view.rect(0,42,80,6,'b9a28e'); view.rect(0,42,80,1,'dcc6ac'); k=rocket(7); m=machine('Car',0,True)
    for y in range(50):
        for x in range(28):
            v=k.p[y*3][x*3]
            if v and y<45: view.put(46+x,-2+y,v)
    for y in range(24):
        for x in range(24):
            v=m.p[y*3][x*3]
            if v: view.put(12+x,21+y,v)
    edge='fff6e4' if active else '5a4148'; c.rect(1,1,82,50,edge); c.blit(view,2,2)
    for x,y in((1,1),(82,1),(1,50),(82,50)): c.p[y][x]=None
    c.outline('5a4148'); return c if active else haze(c,'8a7080',.3)
