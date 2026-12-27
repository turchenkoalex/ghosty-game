"""Графика пятого уровня: Луна, база инопланетян, сами инопланетяне, силовые поля, лунные зверушки."""
import math,random
from art import C,B
from characters import disc
from city_art import part,box,line,haze,ghost_body
from lab_art import RM
from factory_art import O,YE,RD,DK,ufo,planet,rocket,rocket_part,dither,space,flame,present

FIELD_W=856
MOON=('f6eee4','ded4d4','cabfc8','b5a8b6','9c8ea6'); MO='4a3f60'
wave=lambda x,k,p=0: math.sin(2*math.pi*k*x/FIELD_W+p)
def ground(x): return int(186+wave(x,2,.6)*4+wave(x,5,2)*1.6)

# ---- фон
def far_moon(w=856):
    """Дальние горы и кратеры, сверху прозрачно"""
    c=C(w,240,True)
    for base,amp,col,lit,k,p in((150,26,'5d4a72','75608a',3,.4),(172,18,'7a6690','957fa8',5,1.7)):
        for x in range(w):
            q=2*math.pi*x/w; t=base-amp*abs(math.sin(q*k/2+p))**.8-6*abs(math.sin(q*k*1.5+p*2)); t=int(t)
            for y in range(t,240): c.put(x,y,lit if y<t+3 or ((y-t)<16 and (x+y)%4==0 and math.cos(q*k+p)>0) else col)
    return c
def moon_base(w=1280):
    """База вдалеке: купола, мачты, посадочные огни"""
    r=random.Random(12); c=C(w,240,True); x=30
    while x<w-60:
        k=r.randrange(3); q=r.randint(26,46)
        if k<2:                                      # купол с окнами
            X=x+q; part(c,{p for p in disc(X,206,q,q*1.05) if p[1]<=206},('6f7f9c','98a8bf','ccd8e2'),MO,q*.8)
            for j in range(3):
                for i in range(-q+7,q-6,8):
                    y=196-j*10
                    if (i/(q-5))**2+((206-y)/(q*1.05-5))**2<.9: c.rect(X+i,y,4,4,'ffe08e' if r.random()<.5 else '56607c')
            c.rect(X,206-int(q*1.05)-12,1,12,MO); c.rect(X-1,206-int(q*1.05)-13,3,3,'ff8f7a')
            x+=2*q+r.randint(16,60)
        else:                                        # мачта с тарелкой
            h=r.randint(60,96); c.rect(x+12,206-h,3,h,'56607c'); [c.rect(x+9,206-j,9,1,'6f7f9c') for j in range(6,h,9)]
            part(c,{(a,b) for a,b in disc(x+13,206-h,13,13) if a-x-13+b-206+h<=0},('6f7f9c','98a8bf','ccd8e2'),MO); c.rect(x+12,204-h,4,4,'8ee07f'); x+=r.randint(50,110)
    for x in range(w): c.rect(x,206,1,34,'8b7a9c')
    return haze(c,'7a6690',.34)
def moon_field(seed):
    r=random.Random(seed); c=C(FIELD_W,240,True)
    for x in range(FIELD_W):
        t=ground(x)
        for y in range(t,240):
            v=(y-t)/14; i=int(v); i+=(v-i)*16>B[y%4][x%4]+.5; c.put(x,y,MOON[0] if y<t+2 else MOON[min(4,i+1)])
    for _ in range(26):                              # кратеры
        x=r.randrange(FIELD_W); q=r.randint(6,24); y=r.randint(ground(x)+8,234)
        for p in disc(x,y,q,q*.34): c.put(*p,'8b7a9c')
        for p in disc(x+1,y+1,q*.86,q*.25): c.put(*p,'a898b0')
        c.rect(x-q*.6,y+int(q*.34),int(q*1.2),1,MOON[0])
    for _ in range(170):
        x,y=r.randrange(FIELD_W),0; y=r.randint(ground(x)+5,238); c.rect(x,y,r.choice((1,2)),1,r.choice((MOON[0],'8b7a9c')))
    return c

# ---- предметы, стоят на нижнем крае
def rock():
    c=C(58,36); part(c,{(x,y) for x,y in disc(24,30,21,23)|disc(42,32,14,15) if y<35},('9c8ea6','cabfc8','f0e8e4'),MO)
    for x,y,q in((18,22,4),(30,16,2.6),(43,27,3)): [c.put(*p,'a898b0') for p in disc(x,y,q,q*.8)]
    return c
def crystals():
    c=C(52,56)
    for x,h,s,pal in((14,30,-.28,('5f8fb0','8fc4d8','d6f2f6')),(38,34,.26,('8f6fb0','b89ad6','e6d6f6')),(26,50,.02,('6f9fc0','a3dce8','eafcff'))):
        part(c,{(round(x+s*(54-y)+d),y) for y in range(55-h,55) for d in range(-7,8) if abs(d)<=min(6,(y-54+h)*.7)},pal,MO); c.rect(x+s*h*.5-1,55-h*.7,1,int(h*.4),'ffffff')
    return c
def beacon():
    c=C(30,60); part(c,box(12,16,5,42),RM,O); part(c,box(5,53,20,6),DK,O); part(c,disc(14,11,8,8),RD,O); [c.put(*p,'ffe08e') for p in disc(12,9,3)]
    for y in range(22,52,8): c.rect(12,y,5,3,'d06a58')
    return c
def pod():
    """Яйцо-капсула инопланетян"""
    c=C(48,58); part(c,{p for p in disc(24,32,18,24)},('6f5f9c','9a86c4','cdbdec'),MO); part(c,disc(25,30,10,13),('4fa89a','7fd8c8','d8fff4'),MO)
    for s in(-1,1): part(c,line(24+s*14,48,24+s*19,56,2),DK,O)
    [c.put(*p,MO) for x in(21,29) for p in disc(x,29,2,3)]; return c
def mound():
    """Нора лунного червя, закрывает его основание, 80x26"""
    c=C(80,26); part(c,{(x,y) for x,y in disc(40,24,37,20) if y<25},('9c8ea6','c4b8c4','f0e8e4'),MO,30)
    for p in disc(40,9,21,5): c.put(*p,MO)
    for p in disc(40,10,18,3.4): c.put(*p,'2f2742')
    return c

# ---- инопланетяне 72x72, лицом вправо; Act: атака
ALIENS=('Hopper','Blaster','Saucer','Jelly')
def eye(c,x,y,r,act,O_=O):
    for p in disc(x,y,r+1): c.put(*p,O_)
    for p in disc(x,y,r): c.put(*p,'fffbe8' if not act else 'ffd27a')
    for p in disc(x+r*.3,y,r*.5): c.put(*p,'2a2030' if not act else 'c22f3a')
    c.put(x+r*.3-1,y-1,'ffffff')
    if act:
        for k in range(int(r*2+3)): c.rect(x-r-1+k,y-r-1+k*.45,1,2,O_)
def alien(kind,i,act=False):
    c=C(72,72); ph=math.pi*i/2; b=round(math.sin(ph))
    if kind=='Hopper':                               # одноглазый прыгун на ногах-пружинах
        P=('b8862f','e8c04c','fff09a'); y=(36 if act else 30)+b
        for s in(-1,1):
            x=36+s*13
            for j in range(4):
                q=y+16+j*(66-y-16)/4; c.rect(x-5,q,11,2,O); c.rect(x-4,q,9,1,'a3adb8')
            part(c,disc(x+2,67,8,3.4),P,O)
        part(c,disc(36,y,21,19)|disc(36,y+8,23,12),P,O,16)
        for x,q in((22,y+9),(27,y+15),(50,y+14)): [c.put(*p,'b8862f') for p in disc(x,q,2.4)]
        part(c,line(30,y-17,25,y-25,1.4)|disc(24,y-27,3),P,O); part(c,line(43,y-17,48,y-25,1.4)|disc(49,y-27,3),P,O)
        eye(c,39,y-3,9,act); c.rect(32,y+12,15,2 if not act else 5,O)
        if act: [c.rect(33+k*4,y+12,2,2,'ffffff') for k in range(4)]
    if kind=='Blaster':                              # трёхглазый стрелок
        P=('b8622f','e08c48','ffc07a'); y=28+b
        for s in(-1,1): part(c,line(34+s*8,50,34+s*9+(2*s if i%2 else 0),66,3),P,O); part(c,disc(36+s*10,67,6,3),DK,O)
        part(c,box(22,40,25,16)|disc(34,42,12,8),('5a5f86','7f86b0','b4bbe0'),O,16); part(c,line(24,44,17,56,3),P,O)
        part(c,disc(34,y,19,15)|disc(34,y+7,15,10),P,O,14)
        for x,h in((22,17),(34,21),(46,17)): part(c,line(x,y-9,x,y-h,1.3),P,O); eye(c,x,y-h-1,4.6,act)
        c.rect(30,y+7,14,2,O); 
        if act: c.rect(31,y+8,12,4,O); [c.rect(32+k*4,y+8,2,2,'ffffff') for k in range(3)]
        g=44 if act else 48; part(c,line(44,44,53,g+2,3),P,O); part(c,box(50,g-4,15,7),('a83f78','d8649c','ffa6cc'),O); part(c,box(53,g+2,5,7),DK,O); part(c,disc(66,g-1,3.4,5),('a83f78','ff8fc4','ffe0f0') if act else RM,O)
    if kind=='Saucer':                               # маленькая тарелка с пилотом
        y=36+b
        for p in disc(36,y-6,17,18):
            if p[1]<y: c.put(*p,'a9d8d4' if sum(p)%2 else 'c4e8e0')
        part(c,disc(36,y-8,10,10)|disc(36,y,9,6),('8f7a35','c4b04a','f0e08a'),O); part(c,line(36,y-17,36,y-22,1)|disc(36,y-23,2.4),('8f7a35','c4b04a','f0e08a'),O)
        for s in(-1,1): eye(c,37+s*5,y-8,3.4,act)
        part(c,disc(36,y+5,33,9),('8a4f68','bf7a94','ecb4c4'),O,22)
        for k in range(5): [c.put(*p,('ffe08e','8ee07f')[(k+i)%2] if not act else ('ff5a4e','ffe08e')[(k+i)%2]) for p in disc(14+k*11,y+5+(0 if k in(0,4) else 2),2.6)]
        part(c,disc(36,y+15,10,3.6),DK,O); [c.put(*p,'ff9ad0' if act else 'd8fff0') for p in disc(36,y+16,7,1.6)]
    if kind=='Jelly':                                # космическая медуза
        P=('4a86b8','72bce0','c4f0ff') if not act else ('a86ab8','dc94e0','ffe0ff'); y=28+b
        for k in range(5):
            x=17+k*9; pts=set()
            for j in range(24): pts|=disc(x+3*math.sin(ph+j*.35+k),y+10+j,2.4*(1-j/30))
            part(c,pts,P,'2f4a78')
        part(c,{p for p in disc(36,y+4,27,24) if p[1]<=y+9}|disc(36,y+9,27,4),P,'2f4a78',20)
        for x,q,z in((22,y-6,3),(34,y-13,4),(49,y-7,3)): [c.put(*p,'ffe8a0' if act else 'eafcff') for p in disc(x,q,z)]
        for s in(-1,1): eye(c,38+s*9,y+1,5,act,'2f4a78')
        c.rect(35,y+8,8,2,'2f4a78')
    return c
def worm(i,act=False):
    """Лунный червь 48x140, растёт из норы; act: пасть открыта"""
    c=C(48,140); P=('9a5470','cf8098','f8c0c4'); mo='5a2c48'; sw=lambda y:3*math.sin(y*.05+math.pi*i/2)
    for y in range(134,36,-13): part(c,disc(24+sw(y),y,15,10),P,mo,12); c.rect(24+sw(y)-8,y+4,15,1,'9a5470')
    X=24+sw(26); part(c,disc(X,26,19,19),P,mo,15)
    if act:
        [c.put(*p,mo) for p in disc(X,17,14,11)]; [c.put(*p,'e2404e') for p in disc(X,20,9,6)]
        for k in range(7): a=math.pi*2*k/7; x,y=X+12*math.cos(a),17+9*math.sin(a); c.rect(x-1,y-1,3,3,'fffbe8')
        for s in(-1,1): eye(c,X+s*13,33,4,True,mo)
    else:
        for s in(-1,1): eye(c,X+s*8,22,5,False,mo)
        c.rect(X-5,32,11,2,mo)
    return c
def pulse(i):
    """Разряд медузы, 100x100, на сцене растягивается"""
    c=C(100,100)
    for y in range(100):
        for x in range(100):
            d=math.hypot(x-49.5,y-49.5); a=math.atan2(y-49.5,x-49.5); r=43+3*math.sin(a*9+i*2)
            if abs(d-r)<2.4: c.put(x,y,'ffe0ff' if abs(d-r)<1 else 'dc94e0')
            elif d<r and (r-d)<13 and (r-d)/13*16<16-B[y%4][x%4]-3: c.put(x,y,'b77ad0')
    return c
def plasma(i):
    c=C(28,28); r=(7,8,7.6,8.4)[i]
    for col,q in(('8a2f6a',r+1.6),('e0559c',r),('ff9ad0',r*.68),('fff0f8',r*.36)):
        for p in disc(14,14,q): c.put(*p,col)
    for k in range(3): a=i*.8+k*2.1; c.rect(14+11*math.cos(a),14+11*math.sin(a),2,2,'ff9ad0')
    return c

# ---- силовое поле и генератор
def barrier(i):
    c=C(24,240)
    for y in range(240):
        for x in range(24):
            d=abs(x-11.5-2*math.sin(y*.09+i*1.57)); w=8.5
            if d<w and (d<2 or (w-d)*2>B[y%4][x%4]): c.put(x,y,'fff0f8' if d<1.2 else 'ff9ad0' if d<3.4 else 'c05aa8')
    return c
def generator(state,i=0):
    """state 0: работает, 1: разбит; 44x60"""
    c=C(44,60); part(c,box(6,46,32,12),DK,O); part(c,box(13,28,18,19),('6f5f9c','9a86c4','cdbdec'),O); [c.rect(15,y,14,1,'6f5f9c') for y in(33,38,43)]
    if state:
        part(c,{p for p in disc(22,20,12) if p[1]>20+abs(p[0]-22)%5},('6f7f9c','98a8bf','ccd8e2'),O); part(c,line(22,28,31,12,1.5),DK,O)
        for x,y in((12,12),(34,18),(24,4)): c.rect(x,y,3,3,'ffb45e')
        return c
    part(c,disc(22,17,14),('a83f78','e0559c','ffa6cc'),O); [c.put(*p,'fff0f8') for p in disc(22,17,5+i%2*2)]
    for k in range(4): a=k*1.57+i*.4; c.rect(22+10*math.cos(a),17+10*math.sin(a),2,2,'ffe0f0')
    for s in(-1,1): part(c,line(22+s*13,46,22+s*17,30,1.6)|disc(22+s*17,28,2.6),RM,O)
    return c

# ---- лунные зверушки: стоят, протягивают лапу с подарком; размер как у горожан, 44x64
CRITTERS={'MoonHare':('b8b0c8','e0dae8','ffffff'),'MoonMouse':('8f86a8','b8aecc','dcd4ea')}
def critter(kind,i):
    c=C(44,64); P=CRITTERS[kind]; b=round(math.sin(2*math.pi*i/8)*.8); X=19; H=28+b; q='5a4f74'
    if kind=='MoonHare':
        for s in(-1,1): part(c,line(X+s*4,H-8,X+s*6+(1 if i%4<2 else 0),H-23,2.8),P,q); part(c,line(X+s*4,H-11,X+s*6,H-20,1),('f0a8b8',)*3,'f0a8b8')
    else:
        for s in(-1,1): part(c,disc(X+s*10,H-10,7),P,q); [c.put(*p,'f0a8b8') for p in disc(X+s*10,H-10,3.6)]
        part(c,line(X-9,56,X-16,48,1.2),P,q)
    for s in(-1,1): part(c,disc(X+s*5+1,61,5,2.6),P,q)
    part(c,disc(X,50,11,11),('5f8fb0','8fc4d8','d6f2f6') if kind=='MoonHare' else ('c98a2e','ecb548','ffdc86'),q); c.rect(X-3,47,7,5,'fff6e4'); c.rect(X-1,48,3,3,'e2404e')
    part(c,line(X-9,45,X-12,54,2.4),P,q); part(c,disc(X,H,12,11),P,q)
    for p in disc(X,H-1,15,15)-disc(X,H-1,14,14): c.put(*p,'cfeef4')      # прозрачный шлем
    c.rect(X-9,H-9,2,4,'ffffff'); c.rect(X-7,H-11,3,2,'ffffff')
    part(c,line(X+8,44,X+16,45,2.4),P,q)
    for s in(-1,1):
        x=X+3+s*5
        if i==5: c.rect(x-1,H,3,1,q)
        else: c.rect(x-1,H-3,3,5,'2a2030'); c.put(x,H-3,'ffffff')
        c.rect(x+s*2,H+4,2,1,'f0a8b8')
    c.rect(X+2,H+3,3,2,'e58fa8'); c.rect(X+2,H+6,3,1,q)
    return c

# ---- босс: экипаж тарелки 64x64 и разбитая тарелка
IP=('b06a9c','d48fc0','f2c0e0')
def invader(kind,i,pose=''):
    """Bip с ранцем и бластером, Bup толстый попрыгун; pose: '', 'Act', 'Sad'"""
    c=C(64,64); ph=math.pi*i/2; b=round(math.sin(ph)); X=32; fat=kind=='Bup'; act=pose=='Act'; sad=pose=='Sad'; y=(24 if fat else 22)+b+(9 if sad else 0)
    if not fat: part(c,box(X-19,y+12,9,18),RM,O); part(c,disc(X-15,y+31,4,3),DK,O)
    if not fat and not sad: part(c,{(x,z) for z in range(y+34,y+41+i%2*3) for x in range(64) if abs(x-X+15)<=(y+44-z)*.4},('ff9a4e','ffe08e','fffbe8'),'e2564a')
    w=17 if fat else 11
    for s in(-1,1): part(c,line(X+s*(w-6),y+30,X+s*(w-4)+(s*7 if sad else 0),y+(33 if sad else 36),3),IP,O)
    part(c,disc(X,y+20,w,13),('5a5f86','7f86b0','b4bbe0') if not fat else ('8f7a35','c4b04a','f0e08a'),O); c.rect(X-3,y+16,7,5,'fff6e4'); c.rect(X-1,y+17,3,3,'8ee07f')
    part(c,disc(X,y,17 if fat else 15,14)|disc(X,y+7,12,7),IP,O,12)
    for s in(-1,1): z=5 if sad else 0; part(c,line(X+s*6,y-12,X+s*(11+z),y-20+z*2,1)|disc(X+s*(11+z),y-21+z*2,2.6),IP,O)
    for s in(-1,1):
        for p in disc(X+2+s*6.5,y,4.6,6): c.put(*p,O)
        c.rect(X+1+s*6.5,y-4,2,3,'ffffff')
        if act: [c.put(X+2+s*6.5+k*s,y-6-k//2,O) or c.put(X+2+s*6.5+k*s,y-7-k//2,O) for k in range(-3,5)]
        if sad: c.rect(X+1+s*6.5,y+7,2,3,'a3dce8')
    if sad: c.rect(X-1,y+10,7,1,O); c.put(X-2,y+11,O); c.put(X+6,y+11,O)
    elif act: [c.put(*p,O) for p in disc(X+2,y+10,4,2.6)]; [c.put(*p,'e2404e') for p in disc(X+2,y+11,2,1)]
    else: c.rect(X,y+9,5,1,O); c.put(X-1,y+8,O); c.put(X+5,y+8,O)
    if fat or sad: 
        for s in(-1,1): part(c,line(X+s*(w-2),y+16,X+s*(w+5),y+(26 if sad else 14 if act else 22),2.6),IP,O)
    else: part(c,line(X+9,y+16,X+17,y+19,2.6),IP,O); part(c,box(X+15,y+14,13,6),('a83f78','d8649c','ffa6cc'),O); part(c,disc(X+29,y+17,2.6,4),('a83f78','ff8fc4','ffe0f0') if act else RM,O)
    return c
def empty_ufo(i,broken=False):
    """Тарелка без экипажа; broken: упала и дымит"""
    c=C(130,76); X=65
    for p in disc(X,30,30,27):
        if p[1]<=34 and not (broken and (p[0]*3+p[1]*5)%31<14 and p[1]<18): c.put(*p,'a9d8d4' if sum(p)%2 else 'c4e8e0')
    part(c,disc(X,46,60,14),('6f7f9c','98a8bf','ccd8e2'),O,34); part(c,disc(X,41,42,7),('8a7aa8','ab9ac6','d2c6e6'),O)
    for k in range(7):
        x=X-48+k*16; y=48+round(5*math.cos((k-3)*.42)); [c.put(*p,O) for p in disc(x,y,3.4)]; [c.put(*p,'56607c' if broken and (k+i)%3 else 'ffe08e') for p in disc(x,y,2.4)]
    part(c,disc(X,59,18,5),DK,O)
    if broken:
        for x0,y0,d in((40,38,1),(88,44,-1),(66,50,1)):
            for q in range(9): c.rect(x0+q*d+(q%3)*2,y0+q,2,1,O)
        part(c,disc(26,47,7,5),DK,O); part(c,line(100,40,112,30,1.6),RM,O)
    return c
def capsule(i):
    """Стеклянная капсула для братишки, 60x74; внутри прозрачно"""
    c=C(60,74); X=30
    for p in disc(X,34,25,30):
        d=((p[0]-X)/25)**2+((p[1]-34)/30)**2
        if d>.86: c.put(*p,'cfeef4')
        elif sum(p)%4==0 and p[0]%2==0: c.put(*p,'a9d8d4')
    for k in range(9): c.rect(X-16+k//3,20+k,2,1,'ffffff')
    part(c,box(6,58,48,14),('6f5f9c','9a86c4','cdbdec'),O,20); part(c,box(20,1,20,7),('6f5f9c','9a86c4','cdbdec'),O)
    for k in range(4): c.rect(12+k*11,64,4,4,('ff9ad0','8ee07f')[(k+i)%2])
    return c

# ---- ракета с двумя пассажирами
def crew_rocket():
    c=rocket(6); X=42
    for p in disc(X,63,9): c.put(*p,'a3dce8')
    for x,y,r in((X-3,62,5),(X+4,66,4)):
        for p in disc(x,y,r): c.put(*p,'82e6a0')
        [c.put(*p,'baf9c0') for p in disc(x-1,y-2,1.6)]
        for s in(-1,2): c.rect(x+s,y-1,1,2,'12302b')
        c.rect(x,y+2,2,1,'12302b')
    return c

# ---- значок на полоске пути и карточка уровня
def moon_goal():
    c=C(20,19)
    for p in disc(10,11,7): c.put(*p,'ded4d4')
    for x,y,r in((7,9,1.6),(12,13,2),(12,8,1)): [c.put(*p,'b5a8b6') for p in disc(x,y,r)]
    c.rect(6,3,9,2,'98a8bf'); c.rect(8,1,5,2,'c4e8e0'); c.outline(MO); return c
def moon_card(active):
    c=C(84,52); view=C(80,48); s=space()
    for y in range(48):
        for x in range(80): view.p[y][x]=s.p[y*4+20][x*4+30]
    shrink=lambda k,n,ox,oy:[view.put(ox+x,oy+y,k.p[y*n][x*n]) for y in range(k.h//n) for x in range(k.w//n) if k.p[y*n][x*n]]
    shrink(planet('Earth'),6,46,1)
    for x in range(80):
        t=int(36+2.4*math.sin(x*.12))
        for y in range(t,48): view.put(x,y,MOON[0] if y==t else MOON[1] if y<t+5 else MOON[2])
    for x,y,q in((20,43,5),(56,44,7)): [view.put(*p,'a898b0') for p in disc(x,y,q,1.8)]
    shrink(ufo(0),3,12,6); shrink(alien('Hopper',0),3,42,18)
    edge='fff6e4' if active else '5a4148'; c.rect(1,1,82,50,edge); c.blit(view,2,2)
    for x,y in((1,1),(82,1),(1,50),(82,50)): c.p[y][x]=None
    c.outline('5a4148'); return c if active else haze(c,'8a7080',.3)
def narrow(c,w=72):
    """Карточка уже: пять уровней в ряд. Рамка остаётся, картинка теряет края"""
    cut=(c.w-w)//2; n=C(w,c.h); n.p=[r[:3]+r[3+cut:c.w-3-cut]+r[-3:] for r in c.p]; return n

# ---- затмение
def sun():
    c=C(96,96)
    for y in range(96):
        for x in range(96):
            r=math.hypot(x-47.5,y-47.5)
            if r<26: c.put(x,y,'fffdf0' if r<21 else 'fff0b8')
            elif r<47 and (47-r)/21*11>B[y%4][x%4]: c.put(x,y,'ffdf94')
    return c
def corona(i):
    """Сияние вокруг Земли, 300x300: середину закрывает сама Земля"""
    c=C(300,300)
    for y in range(300):
        for x in range(300):
            r=math.hypot(x-149.5,y-149.5); a=math.atan2(y-149.5,x-149.5)
            w=34+9*math.sin(a*5+i*math.pi/2)+7*math.sin(a*9-i*math.pi/2)
            k=1-(r-82)/w
            if r>80 and k>0 and k*17>B[y%4][x%4]+.5: c.put(x,y,'fff0c0' if r<87 else 'ffb066' if r<95 else 'f0683e' if r<108 else 'b03a44')
    return c
