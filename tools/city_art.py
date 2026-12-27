"""Графика второго уровня: город, духи людей, мусор, горожане, мэр и охотник. Лицом вправо, свет слева сверху."""
import math,random
from art import C,B,tree,PALS,hx
from characters import shade,disc

def part(c,pts,pal,O,l=None):
    """Кусок персонажа с объёмом и своим контуром"""
    pts=set(pts)
    if not pts: return
    t=C(c.w,c.h); xs=[x for x,_ in pts]; ys=[y for _,y in pts]; w=max(xs)-min(xs)
    shade(t,pts,pal,min(xs)+w*.32,min(ys)+(max(ys)-min(ys))*.25,l or max(2,w*.3)); t.outline(O); c.blit(t,0,0)
def box(x,y,w,h): return {(i,j) for i in range(round(x),round(x+w)) for j in range(round(y),round(y+h))}
def haze(c,col,t):
    """Подмешивает цвет воздуха: фон становится нежнее и не спорит с персонажами"""
    q=hx(col)
    c.p=[[v and tuple(round(a*(1-t)+b*t) for a,b in zip(v,q)) for v in r] for r in c.p]; return c
def line(x0,y0,x1,y1,r):
    n=int(max(abs(x1-x0),abs(y1-y0)))+1; s=set()
    for k in range(n+1): s|=disc(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n,r)
    return s

# ---- небо и дальний город
def city_sky():
    c=C(427,240); pal=['d3a4b4','dcaeb5','e5b9b6','edc5b8','f3d0bc','f7dbc3','fae5ce','fceedb','fff6e6']; sx,sy=118,74
    for y in range(240):
        for x in range(427):
            d=math.hypot(x-sx,y-sy); t=min(1,y/190)*6.2+2.6*max(0,1-d/120); i=int(t); f=t-i
            if f*16>B[y%4][x%4]+.5: i+=1
            c.p[y][x]=None; c.put(x,y,pal[min(8,i)])
    c.ell(sx,sy,25,25,'fff1d6'); c.ell(sx,sy,22,22,'fffaea')
    return c
def roof(c,r,x,y,w,col,dark):
    k=r.randrange(5)
    if k==0: c.rect(x+w//2,y-14,1,14,dark); c.rect(x+w//2-2,y-9,5,1,dark)
    elif k==1: c.rect(x+w//4,y-5,w//2,5,col); c.rect(x+w//4,y-5,w//2,1,dark)
    elif k==2:                                       # водонапорный бак
        c.rect(x+4,y-4,1,4,dark); c.rect(x+11,y-4,1,4,dark); c.rect(x+3,y-12,10,8,col); c.rect(x+10,y-12,3,8,dark)
        for j in range(4): c.rect(x+4+j,y-13-j,8-2*j,1,dark)
    elif k==3:
        for j in range(w//4): c.rect(x+j,y-1-j,max(1,w-2*j),1,col)
def far_city(w=856):
    r=random.Random(11); c=C(w,240,True)
    for base,col,edge,win,lo,hi in((128,'eebfb4','f5cdbd','f8dcc6',30,92),(156,'e0aca9','ebbcb1','f6d3b8',26,84)):
        x=0
        while x<w:
            n=r.randint(16,34); h=r.randint(lo,hi); y=base+20-h
            c.rect(x,y,n,240-y,col); c.rect(x,y,2,240-y,edge); roof(c,r,x,y,n,col,col)
            for j in range(y+5,base+34,5):
                for i in range(x+4,x+n-3,4):
                    if r.random()<.3: c.put(i,j,win)
            x+=n+r.choice((-3,0,0,2))
    return c

# ---- средний план: высотки. Палитра: тень, стена, свет, окно, окно в тени
TOWERS=[('cd978c','dcaa9a','e9bfab','f9dcae','b98488'),('c9a287','dab899','e8ccae','fbe2b4','b08c80'),('b98f99','caa3a8','dab8b8','f7d6b2','a27c8c'),('c2a99a','d4bfac','e4d3bf','fae0b6','a99086'),('a9a19b','bcb5ab','cfc8bb','f8deb4','918a8c')]
def towers(w=1280):
    r=random.Random(23); c=C(w,240,True); x=0; prev=None
    while x<w-20:
        n=r.randint(40,74); n=min(n,w-x) if w-x-n>=36 else w-x; h=r.choice((92,108,124,138,150,162)); y=206-h; k=r.choice([i for i in range(5) if i!=prev]); prev=k
        d,m,l,lit,dim=TOWERS[k]; gap=r.choice((0,0,3,9)); b=n-gap
        c.rect(x,y,b,240-y,m); c.rect(x,y,3,240-y,l); c.rect(x+b-7,y,7,240-y,d); c.rect(x-1,y-2,b+2,3,l); c.rect(x-1,y+1,b+2,1,d)
        roof(c,r,x+4,y-2,b-8,m,d)
        if h>135:                                    # ступенчатый верх у самых высоких
            u=b//2; ux=x+b//4; c.rect(ux,y-18,u,17,m); c.rect(ux,y-18,2,17,l); c.rect(ux+u-4,y-18,4,17,d); c.rect(ux-1,y-19,u+2,2,l); c.rect(ux+u//2,y-32,1,13,d)
            for i in range(ux+4,ux+u-5,5): c.rect(i,y-13,2,4,lit); c.rect(i,y-6,2,3,dim)
        style=r.randrange(3)
        for j in range(y+7,226,8 if style else 7):
            if style==1: c.rect(x+3,j+5,b-10,1,d)
            for i in range(x+6,x+b-10,6 if style<2 else 8):
                c.rect(i,j,3 if style<2 else 5,4,lit if r.random()<.36 else dim)
        x+=n
    return haze(c,'f3cdbb',.28)

# ---- улица: бесшовный кусок, тротуар с y=190, дорога с y=222
STREET_W=856
def street():
    r=random.Random(5); w=STREET_W; c=C(w,240)
    c.rect(0,190,w,32,'d9c0ae'); c.rect(0,190,w,1,'b99a90')
    for y,s in((197,0),(206,14),(217,5)):
        c.rect(0,y,w,1,'cbaf9f')
    for (y0,y1),off in(((191,197),0),((198,206),12),((207,217),4)):
        for x in range(off,w,24 if y0<198 else 32 if y0<207 else 40): c.rect(x,y0,1,y1-y0,'cbaf9f')
    for _ in range(420): c.rect(r.randrange(w-2),r.randrange(192,217),r.choice((1,2)),1,r.choice(('e4cebc','d0b5a5')))
    c.rect(0,218,w,2,'efddca'); c.rect(0,220,w,3,'b89c94'); c.rect(0,223,w,17,'9a8890')
    for y in range(223,240):
        for x in range(w):
            if y<227 and (227-y)*3>B[y%4][x%4]: c.put(x,y,'8b7a85')
    for _ in range(300): c.put(r.randrange(w),r.randrange(227,239),r.choice(('a5939a','918089')))
    for x in range(20,w,107): c.rect(x,232,42,3,'f0dcc0')
    for x in(190,610): c.ell(x,229,11,2.4,'7d6d79'); c.ell(x,228.5,8,1.4,'8b7a85')
    for x in(400,790):
        for k in range(6): c.rect(x+k*3,220,2,2,'7d6d79')
    return c

# ---- дома переднего плана, стоят на нижнем крае: (ширина, этажи, палитра, магазин)
HOUSES=[(96,3,0,'bakery'),(82,4,1,None),(110,2,2,'cafe'),(74,5,3,None),(104,3,4,'flowers'),(88,4,5,'books'),(120,3,0,None),(78,3,2,None)]
WALLS=[('b9776c','cf9180','e2ad97','f2dcc6','8a5a5c'),('c29a74','d9b68d','ebcfa8','fbecd2','8d6a5a'),('a98290','c09aa2','d6b5b6','f3dfd6','76596c'),('b3a08e','cab9a4','ded0bb','f7ead6','7e6c66'),('8f9b94','a8b3a7','c2cabb','f0ecd9','67706f'),('c48a76','dba58c','edc2a6','fbe6cf','8f5f58')]
def building(i):
    W,floors,p,shop=HOUSES[i]; r=random.Random(40+i); d,m,l,trim,O=WALLS[p]; F=26; H=46+floors*F; c=C(W+8,H+22); X=4; Y=c.h-H
    c.rect(X,Y,W,H,m); c.rect(X,Y,4,H,l); c.rect(X+W-9,Y,9,H,d)
    if p in(0,5):                                    # кирпич
        for y in range(Y+6,c.h,5):
            for x in range(X+5+(y//5%2)*6,X+W-12,12):
                if r.random()<.35: c.rect(x,y,5,2,l if r.random()<.4 else d)
    def window(x,y,lit,balcony):
        c.rect(x-2,y-2,16,20,O); c.rect(x-1,y-1,14,18,trim)
        glass=('ffe9ae','ffd98e') if lit else ('9fb3bd','8497a8')
        c.rect(x,y,12,16,glass[0]); c.rect(x+7,y,5,16,glass[1]); c.rect(x+5,y,1,16,trim); c.rect(x,y+6,12,1,trim)
        if not lit: c.rect(x+1,y+1,3,2,'c9d6d8')
        if lit and r.random()<.5: c.rect(x,y,3,12,'f1b9a4'); c.rect(x+9,y,3,12,'e4a493')
        if balcony:
            c.rect(x-5,y+12,22,2,O); c.rect(x-5,y+19,22,2,O)
            for k in range(-5,18,3): c.rect(x+k,y+13,1,7,O)
            for k in range(-3,14,4): c.rect(x+k,y+10,3,2,r.choice(('8fa07a','a5b088'))); c.put(x+k+1,y+9,r.choice(('e79a94','f6d08e','f3b7b7')))
        else: c.rect(x-3,y+18,18,2,trim); c.rect(x-3,y+20,18,1,d)
    n=(W-14)//25; gap=(W-8-n*12)/(n+1)
    for f in range(floors):
        for k in range(n): window(round(X+gap+k*(12+gap)),Y+13+f*F,r.random()<.42,r.random()<.2)
    # карниз и крыша
    c.rect(X-3,Y,W+6,5,trim); c.rect(X-3,Y+5,W+6,2,d); c.rect(X-3,Y-1,W+6,1,O)
    k=i%4
    if k==0: c.rect(X+12,Y-15,10,14,d); c.rect(X+10,Y-17,14,3,O); c.rect(X+W-30,Y-9,16,8,m); c.rect(X+W-30,Y-9,16,1,O)
    if k==1:
        c.rect(X+W//2-14,Y-13,2,12,O); c.rect(X+W//2+10,Y-13,2,12,O); c.rect(X+W//2-16,Y-21,30,12,m); c.rect(X+W//2+8,Y-21,6,12,d); c.rect(X+W//2-17,Y-22,32,2,O)
    if k==2:
        for j in range(12): c.rect(X+j*2,Y-1-j,W-j*4,1,d if j>9 else 'a4666a' if j%3 else '8f565e')
    if k==3: c.rect(X+W-22,Y-18,1,17,O); c.rect(X+W-27,Y-15,11,1,O); c.rect(X+W-25,Y-11,7,1,O); c.rect(X+10,Y-7,22,6,d)
    # первый этаж
    g=c.h-38; c.rect(X,g-3,W,3,trim); c.rect(X,g,W,1,d)
    c.rect(X,c.h-6,W,6,d); c.rect(X,c.h-6,W,1,O)
    def door(x,h=30):
        c.rect(x-2,c.h-h-2,20,h+2,O); c.rect(x,c.h-h,16,h,'8f5d4e'); c.rect(x,c.h-h,4,h,'a8705c'); c.rect(x+3,c.h-h+3,10,9,'ffe4aa'); c.rect(x+12,c.h-14,2,2,'f3d48e'); c.rect(x-3,c.h-2,22,2,trim)
    if shop:
        door(X+W-28); x0=X+7; w=W-42; c.rect(x0-1,g+10,w+2,23,O); c.rect(x0,g+11,w,21,'ffe9b8'); c.rect(x0,g+24,w,8,'f5cf98')
        for q in range(x0+4,x0+w-5,9):               # витрина
            if shop=='bakery': c.ell(q+3,g+27,3.4,2.4,'c88a55'); c.rect(q+2,g+25,2,1,'e9b77c')
            elif shop=='cafe': c.rect(q+1,g+25,5,5,'f7f0e4'); c.rect(q+6,g+26,1,2,'f7f0e4'); c.rect(q+2,g+22,1,2,'e3cdb8'); c.rect(q+1,g+30,5,1,'b98a70')
            elif shop=='flowers': c.rect(q+1,g+27,5,5,'c27c62'); c.ell(q+3,g+24,3,2.6,'8fa07a'); c.put(q+2,g+23,'f0908c'); c.put(q+4,g+24,'f7d58a'); c.put(q+3,g+22,'f3b7c0')
            else:
                for z,col in enumerate(('b96a60','7f94a2','d9a860')): c.rect(q+z*2,g+24-z%2,2,8+z%2,col)
        a,b={'bakery':('d98a72','fbeedd'),'cafe':('a97484','fbeedd'),'flowers':('8fa58a','fbf3e2'),'books':('8199a6','fbeedd')}[shop]
        for q in range(w+6):
            col=a if q//6%2==0 else b; c.rect(x0-3+q,g+3,1,9,col); c.put(x0-3+q,g+12,col if q%6 not in(0,5) else O); c.put(x0-3+q,g+2,O)
        c.rect(x0-3,g+11,w+6,1,O)
    else:
        door(X+W//2-8); c.rect(X+W//2-13,g+1,26,3,trim); c.rect(X+W//2-13,g+4,26,1,O)
        for x in(X+10,X+W-24):
            c.rect(x-1,g+9,16,16,O); c.rect(x,g+10,14,14,'9fb3bd'); c.rect(x+6,g+10,1,14,trim); c.rect(x+1,g+11,3,2,'c9d6d8')
    c.outline(O); return haze(c,'f6dcc8',.16)

# ---- уличные предметы, стоят на нижнем крае
def lamp():
    c=C(24,92); O='5d4a58'; c.rect(11,14,3,74,'7d6673'); c.rect(11,14,1,74,'9b8490'); c.rect(8,84,9,7,'7d6673'); c.rect(9,60,7,2,O)
    for p in disc(12,9,6,7): c.put(*p,'ffeec0')
    for p in disc(10,7,2.4,3): c.put(*p,'fffbea')
    c.rect(7,15,11,2,O); c.rect(8,1,9,2,O); c.outline(O); return c
def city_tree(k):
    c=C(60,92); tree(c,30,82,72 if k else 78,'round',PALS[k]); O='7a5c58'; c.rect(18,80,25,10,'c98f78'); c.rect(18,80,25,2,'e4b195'); c.rect(37,82,6,8,'a9725f')
    for x in range(20,42,3): c.rect(x,78,2,2,'8a9a72')
    for a,b,w,h in((17,79,1,11),(43,79,1,11),(17,90,27,1)): c.rect(a,b,w,h,O)
    return c
def bench():
    c=C(50,24); O='6b4a48'
    for y in(3,8,14): c.rect(3,y,44,3,'c08a66'); c.rect(3,y,44,1,'dcab82')
    for x in(7,40): c.rect(x,2,3,21,'7d6673')
    c.outline(O); return c
def bin_():
    c=C(24,30); O='4f5a5c'; c.rect(4,8,16,20,'8aa09a'); c.rect(4,8,4,20,'a8bcb2'); c.rect(16,8,4,20,'6f8582')
    for x in(9,13): c.rect(x,12,1,14,'6f8582')
    c.rect(2,5,20,4,'9db2aa'); c.rect(8,1,6,4,'f4ead8'); c.rect(13,2,4,3,'d98a72'); c.outline(O); return c
def hydrant():
    c=C(18,24); O='7a3f40'; c.rect(5,7,8,15,'d9776a'); c.rect(5,7,3,15,'eb9a86'); c.ell(9,6,4.5,3.6,'d9776a'); c.rect(2,11,14,4,'c5655c'); c.rect(3,20,12,3,'c5655c'); c.rect(8,1,2,2,'c5655c'); c.outline(O); return c
def kiosk():
    c=C(72,82); O='6f5360'; c.rect(6,20,60,60,'8fa8a4'); c.rect(6,20,5,60,'b0c4ba'); c.rect(58,20,8,60,'748e8d')
    c.rect(12,30,45,24,O); c.rect(13,31,43,22,'ffe9b8'); c.rect(10,54,50,4,'f1e3cd')
    for k in range(6): c.rect(14+k*7,44,5,9,('d98a72','f7f0e4','8199a6')[k%3]); c.rect(15+k*7,46,3,1,O)
    for k in range(5): c.rect(14+k*9,60,7,10,('f7f0e4','ecd2b4')[k%2]); c.rect(15+k*9,62,5,1,O); c.rect(15+k*9,65,4,1,'b39c98')
    for q in range(66): c.rect(3+q,12,1,10,'d98a72' if q//6%2 else 'fbeedd')
    c.rect(2,10,68,3,'c5746a'); c.rect(16,2,40,8,'f7ead6'); c.outline(O)
    for x in range(20,52,5): c.rect(x,4,3,4,'a9606a')
    return c
def city_hall():
    """Ратуша в конце улицы, 236x200"""
    c=C(236,200); O='7a5560'; w,m,d=('fbeedd','ecd6c0','cfb0a2'); X=118; G=199
    c.rect(14,96,208,104,m); c.rect(14,96,5,104,w); c.rect(214,96,8,104,d); c.rect(10,90,216,7,w); c.rect(10,97,216,2,d)
    for x in(28,52,173,197):
        for y in(108,148): c.rect(x-2,y-2,15,27,O); c.rect(x-1,y-1,13,25,w); c.rect(x,y,11,23,'9fb3bd' if (x+y)%5==0 else 'ffe3a4'); c.rect(x+5,y,1,23,w); c.rect(x,y+9,11,1,w); c.ell(x+5,y-1,6,3,w)
    c.rect(76,104,84,96,w); c.rect(76,104,84,2,d)
    for k in range(24): c.rect(X-46+k*2,103-k,92-k*4,1,m if k>2 else w)
    for p in disc(X,93,5): c.put(*p,'d9a45e')
    for x in(80,98,130,148): c.rect(x,110,9,82,m); c.rect(x,110,3,82,'fff8ec'); c.rect(x+7,110,2,82,d); c.rect(x-2,107,13,4,w); c.rect(x-2,190,13,4,w)
    c.rect(X-9,140,18,54,O); c.rect(X-8,141,16,53,'8f5d4e'); c.rect(X,141,1,53,O); c.rect(X-3,166,2,3,'f3d48e'); c.rect(X+2,166,2,3,'f3d48e'); c.ell(X,140,9,6,'ffe3a4',lambda x,y:y<=140)
    for k in range(3): c.rect(74-k*4,194+k*2,88+k*8,2,w if k%2==0 else d)
    # башня с часами
    c.rect(X-17,34,34,46,m); c.rect(X-17,34,5,46,w); c.rect(X+10,34,7,46,d); c.rect(X-20,31,40,4,w); c.rect(X-20,35,40,1,d)
    for k in range(22): c.rect(X-18+round(k*.82),30-k,36-2*round(k*.82),1,'8f6a78' if k%4 else 'a98290')
    c.rect(X,1,1,9,O); c.rect(X+1,1,8,5,'d98a72')
    for p in disc(X,52,11): c.put(*p,O)
    for p in disc(X,52,9.5): c.put(*p,'fff8e6')
    c.rect(X,45,1,8,O); c.rect(X,52,6,1,O)
    c.outline(O); return c

# ---- духи людей, 48x56: голубоватые; прозрачность задаёт scripts/cityspirits.js
GH=('6f97c6','96bde2','c6e2f6'); GO='3d5f92'; GD='274069'; GW='eaf7ff'
def ghost_body(c,X,Y,r,w,ph,tail):
    """Голова и тело с развевающимся дымным низом"""
    s=set()
    for y in range(Y+r-4,c.h-1):
        t=(y-Y-r+4)/tail; q=w*(1-.25*t)
        for x in range(c.w):
            if abs(x-X+3*t*math.sin(ph+t*3))<=q and y<=Y+r+tail-9+4*math.sin(x*.8+ph): s.add((x,y))
    return s
CITY_SPIRITS=('Clerk','Granny','Builder','Cook','Punk')
def city_spirit(kind,i,throw=False):
    c=C(48,56); ph=2*math.pi*i/8; b=round(math.sin(ph)*1.2); X=23; Y=20+b; P=GH
    if kind=='Granny':                               # пучок
        part(c,disc(X-1,Y-11,4.2,3.6),('b9cfe4','d9e8f4','f4fbff'),GO)
    part(c,ghost_body(c,X,Y,10,11,ph,28),P,GO)
    # руки: опущены вперёд или замахнулись
    up=throw
    for sg in(-1,1):
        x=X+sg*11
        part(c,line(x,Y+15,x+sg*5,Y+(3 if up else 20),2.6)|disc(x+sg*6,Y+(1 if up else 22),3.2),P,GO)
    part(c,disc(X,Y,10,10.5),P,GO)
    f=2
    if kind=='Clerk':
        for k in range(9): c.rect(X-9+k//3,Y-9+k//2,18-2*(k//3),1,GD) if k<3 else None
        c.rect(X-9,Y-8,4,5,GD); c.rect(X-8,Y-10,15,3,GD)
        c.rect(X-1,Y+11,4,3,GD); c.rect(X,Y+14,2,9,GD); c.rect(X-1,Y+20,4,3,GD)
        for sg in(-1,1): c.rect(X+sg*4,Y+10,3,2,GW)
    if kind=='Granny':
        for p in disc(X,Y-3,10,8):
            if p[1]<Y-4 or abs(p[0]-X)>8: c.put(*p,'d9e8f4')
        for p in disc(X,Y+17,8,6):
            if p[1]>Y+10: c.put(*p,'b9cfe4' if (p[0]+p[1])%4 else GO)
    if kind=='Builder':
        part(c,{p for p in disc(X,Y-4,11,9.5) if p[1]<=Y-5},('8fb0cf','c3dcee','f1faff'),GO); c.rect(X-13,Y-5,27,2,'c3dcee'); c.rect(X-13,Y-3,27,1,GO); c.rect(X-1,Y-13,3,8,'f1faff')
        for sg in(-1,1): c.rect(X+sg*6-1,Y+11,3,14,'eaf7ff')
        c.rect(X-9,Y+18,19,2,'eaf7ff')
    if kind=='Cook':
        part(c,disc(X-6,Y-13,5)|disc(X+6,Y-13,5)|disc(X,Y-15,6)|box(X-8,Y-12,17,6),('b9cfe4','e3effa','ffffff'),GO)
        for y in(14,19): c.rect(X-3,Y+y,2,2,GD); c.rect(X+4,Y+y,2,2,GD)
    if kind=='Punk':
        for k in range(-3,4): part(c,line(X+k*2,Y-9+abs(k)//2,X+k*3-2,Y-17+abs(k),1.2),('5b7fb5','7ea6d6','b4d6f0'),GO)
        c.rect(X-7,Y+11,15,2,GD)
        for x in range(X-6,X+8,3): c.put(x,Y+12,GW)
    # лицо: пустые светящиеся глаза, кислый рот
    blink=i==6 and not throw
    for sg in(-1,1):
        x=X+f+sg*4
        if blink: c.rect(x-1,Y,3,1,GD); continue
        for p in disc(x,Y,2.6,3.1): c.put(*p,GD)
        c.rect(x,Y-1,1,2,GW)
        for k in range(4): c.put(x+sg*(k-1),Y-4-(k//2 if throw else -(k//2)),GD)
    if kind=='Granny':
        for sg in(-1,1):
            for p in disc(X+f+sg*4,Y,4)-disc(X+f+sg*4,Y,3.1): c.put(*p,GW)
    if kind=='Cook': c.rect(X+f-5,Y+4,5,2,GD); c.rect(X+f+1,Y+4,5,2,GD)
    if throw: [c.put(*p,GD) for p in disc(X+f,Y+6,2.6,2.2)]
    else:
        c.rect(X+f-2,Y+6,5,1,GD); c.put(X+f-3,Y+7,GD); c.put(X+f+3,Y+7,GD)
    return c

# ---- мусор, 20x20
def trash(k):
    c=C(20,20); O='4a3b42'
    if k=='Can': c.rect(6,4,8,13,'c96f63'); c.rect(6,4,2,13,'e59a88'); c.rect(12,4,2,13,'a3534f'); c.rect(6,3,8,2,'dcdcd6'); c.rect(6,16,8,1,'b4b4b2'); c.rect(7,8,6,4,'f7ead6'); c.rect(7,9,1,2,'e59a88')
    if k=='Banana':
        for a,b,x,y in((10,5,4,14),(10,5,10,16),(10,5,16,13)): [c.put(*p,'f0cd62') for p in line(a,b,x,y,1.7)]
        for x,y in((4,14),(10,16),(16,13)): c.rect(x-1,y,2,2,'8f6b3c')
        c.rect(9,2,2,4,'a8843f'); c.rect(9,7,1,6,'fbe9a0')
    if k=='Bag': [c.put(*p,'6d6676') for p in disc(10,12,7,6)]; [c.put(*p,'8e8798') for p in disc(8,10,3,2.6)]; c.rect(8,3,5,4,'6d6676'); c.rect(8,6,5,1,'e0b05f'); c.rect(13,12,1,4,'544e5e')
    if k=='Bottle': c.rect(7,7,6,11,'86a878'); c.rect(7,7,2,11,'b2cba0'); c.rect(9,2,3,6,'86a878'); c.rect(9,2,3,1,'d9b27c'); c.rect(7,11,6,4,'f4e6cc')
    if k=='Paper': [c.put(*p,'f2ebe0') for p in disc(10,10,6.5,6)]; [c.put(x,y,'c9beb6') for x,y in((7,8),(8,9),(9,9),(12,7),(12,8),(11,12),(12,13),(13,13),(7,13),(8,14),(14,10))]
    if k=='Fish':
        c.rect(5,10,9,1,'f2ebe0'); [c.rect(x,8,1,5,'f2ebe0') for x in(7,9,11)]; [c.put(*p,'f2ebe0') for p in disc(15,10,2.6,3)]; c.put(15,9,O)
        for j in range(3): c.rect(4-j,10-j-1,1,2*j+3,'f2ebe0')
    c.outline(O); return c
TRASH=('Can','Banana','Bag','Bottle','Paper','Fish')

# ---- горожане, 44x64, стоят на нижнем крае: кожа, волосы, верх, низ
SK={'a':('d9a184','efbf9f','fbd7ba'),'b':('b07a5c','c9956f','deb08a'),'c':('8a5a45','a5714f','bd8b66')}
CT={'Postman':('a','8a5a45',('6f86a0','8ba2b8','abc0cf'),('5d6a80','71809a','8c9ab0')),'Baker':('b','6b4a42',('d6c8bc','f1e8dc','ffffff'),('a88474','bf9a86','d3b29c')),
    'Student':('c','4a3538',('c08a4e','dba965','efc88a'),('6d7f92','8496a8','a2b2c0')),'Granny':('a','d9d2d0',('a97f98','c39ab0','dab8c8'),('8f7a92','a58fa8','bba8bd')),
    'Lady':('b','5a3a40',('b9635c','d17e70','e79c88'),('5f5566','766b7e','908597')),'Boy':('a','c98f52',('7f9c74','9cb78c','bacda6'),('8a7360','a38b74','bba58c'))}
CITIZENS=tuple(CT)                                  # живут в городе, остальные работают на заводе
CT.update({'Worker':('b','4a3538',('b8743c','dc9a52','f6c684'),('4f6278','657a90','8a9caf')),'Engineer':('a','8a5a45',('6f8f86','8fb0a4','b8d0c4'),('5f5566','766b7e','908597'))})
WORKERS=('Worker','Engineer')
def person(kind,i):
    c=C(44,64); sk,hair,top,low=CT[kind]; sk=SK[sk]; O='5b4048'; b=round(math.sin(2*math.pi*i/8)*.8); kid=kind=='Boy'; dy=10 if kid else 0; X=19; H=17+dy+b; G=62
    hp=(hair,hair,'%02x%02x%02x'%tuple(min(255,int(hair[k:k+2],16)+28) for k in(0,2,4)))
    if kind=='Lady': part(c,disc(X-3,H+5,9,10),hp,O)
    # ноги, туловище, руки
    if kind in('Granny','Lady'): 
        for s in(-1,1): part(c,box(X+s*4-1,54,3,6),sk,O)
        part(c,{(x,y) for y in range(40,56) for x in range(44) if abs(x-X)<=8+(y-40)*.25},low,O)
    else:
        for s in(-1,1): part(c,box(X+s*4-2,46,5,14),low,O)
    for s in(-1,1): part(c,disc(X+s*4+1,G-1,4,2.2),('4f3c42','66505a','806a72'),O)
    y0=H+10
    part(c,{(x,y) for y in range(y0,49) for x in range(44) if abs(x-X)<=7+min(3,(y-y0)*.8)+(kind=='Baker')},top,O)
    part(c,line(X-9,y0+4,X-11,y0+15,2.4),top,O); part(c,disc(X-11,y0+17,2.3),sk,O)
    part(c,disc(X,H,9,9.5),sk,O)
    part(c,line(X+8,y0+5,X+15,y0+8,2.4),top,O); part(c,disc(X+18,y0+8,2.6),sk,O)
    # причёски и головные уборы
    cap={p for p in disc(X,H-1,10,10) if p[1]<H-3 or (p[0]<X-6 and p[1]<H+2)}
    if kind!='Postman': part(c,cap,hp,O)
    if kind=='Granny': part(c,disc(X-5,H-10,5,4),hp,O); [c.rect(X-7,y0+k*6,16,1,'dab8c8') for k in(1,2)]
    if kind=='Lady': part(c,{p for p in disc(X,H-1,10.5,10.5) if p[1]<H-4 or p[0]<X-6},hp,O); c.rect(X-3,y0,8,2,'fbeedd')
    if kind=='Postman':
        part(c,{p for p in disc(X,H-1,9.6,9) if p[0]<X-6 and p[1]<H+3},hp,O); part(c,{p for p in disc(X,H-5,10,7) if p[1]<=H-5},CT[kind][2],O); c.rect(X-1,H-6,14,2,'5d6a80'); c.rect(X+2,H-10,3,3,'f3d48e')
        for k in range(16): c.rect(X-7+k,y0+1+k,2,2,'8f5d4e')
        part(c,box(X-15,43,11,10),('8f5d4e','a8705c','c08a70'),O); c.rect(X-12,46,5,3,'fbeedd')
    if kind=='Baker':
        part(c,disc(X-5,H-13,4.6)|disc(X+5,H-13,4.6)|disc(X,H-15,5.4)|box(X-7,H-12,15,6),('d6c8bc','f6efe6','ffffff'),O); c.rect(X-5,y0+8,11,14,'fffaf0'); c.rect(X-5,y0+8,11,1,'d6c8bc')
    if kind=='Student':
        part(c,box(X-14,y0+2,5,14),('8a5a5c','a87070','c28a86'),O); c.rect(X-2,y0+1,1,6,'fbeedd'); c.rect(X+3,y0+1,1,6,'fbeedd')
        for a,z in((-7,-8),(-3,-11),(2,-11),(6,-9)): [c.put(*p,hair) for p in disc(X+a,H+z,3)]
    if kind in WORKERS:                              # каски, жилет, чертёж
        hat=('c98a2e','ecb548','ffdc86') if kind=='Worker' else ('d9d2cc','f6f0e8','ffffff')
        part(c,{p for p in disc(X,H-4,11,9) if p[1]<=H-4},hat,O); part(c,box(X-11,H-5,26,3),hat,O); c.rect(X,H-13,3,8,hat[2])
        if kind=='Worker': c.rect(X-4,y0+3,2,18,'fff0b8'); c.rect(X+3,y0+3,2,18,'fff0b8'); c.rect(X-8,y0+13,17,2,'fff0b8')
        else: part(c,line(X-15,y0+8,X-6,y0+19,2),('a3c0cf','d8e8ee','ffffff'),O); c.rect(X-1,y0+1,1,9,'c9483e')
    if kind=='Boy': part(c,{p for p in disc(X,H-4,10,7.5) if p[1]<=H-4},('b9635c','d17e70','e79c88'),O); c.rect(X+2,H-5,12,2,'b9635c'); c.rect(X-1,H-12,2,2,'fbeedd')
    # лицо
    for s in(-1,1):
        x=X+3+s*4
        if i==5: c.rect(x-1,H+1,3,1,O)
        else: c.rect(x,H-1,2,4,'3a2a32'); c.put(x,H-1,'ffffff')
        c.rect(X+3+s*6,H+4,2,1,'e58f84' if sk is not SK['c'] else 'c9776a')
    c.rect(X+1,H+5,5,1,O); c.put(X,H+4,O); c.put(X+6,H+4,O)
    if kind=='Granny':
        for s in(-1,1): [c.put(*p,'8f6b5a') for p in disc(X+3.5+s*4,H+1,3.8)-disc(X+3.5+s*4,H+1,2.8)]
    if kind=='Baker': c.rect(X-1,H+4,4,2,hair); c.rect(X+4,H+4,4,2,hair)
    if kind=='Lady':
        for s in(-1,1): c.put(X+3+s*4+(2 if s>0 else -1),H-2,'3a2a32')
        c.rect(X+2,H+5,3,1,'b9635c')
    return c

# ---- монетка, 6 кадров вращения; на ней призрачек
def coin(i):
    c=C(18,18); w=(7,5.6,3,1.2,3,5.6)[i]; O='8a5a2c'
    for x,y in disc(8.5,8.5,w,7): c.put(x,y,'f2c14e' if ((x-8.5)/w)**2+((y-8.5)/7)**2<.62 else 'd99a35')
    if w>5:
        for p in disc(8.5,8,w*.42,3)|box(9-w*.42,8,w*.84,4): c.put(*p,'fff0b8')
        for s in(-1,1): c.rect(8.5+s*1.6,7,1,2,O)
        c.put(4 if w>6 else 5,5,'fff8dc')
    c.outline(O); return c
def city_goal():
    """Значок ратуши на полоске пути, размер как у path_home"""
    c=C(20,19); O='7a5560'; c.rect(3,10,14,8,'ecd6c0'); c.rect(14,10,3,8,'cfb0a2'); c.rect(8,4,4,7,'fbeedd'); c.rect(2,9,16,1,'fbeedd'); c.rect(9,13,3,5,'8f5d4e'); c.rect(5,12,2,3,'ffe3a4'); c.rect(14,12,2,3,'ffe3a4')
    for j in range(3): c.rect(8+j//2,3-j,4-j,1,'a98290')
    c.outline(O); c.rect(9,6,2,2,'d9a45e'); return c

# ---- босс: дух мэра, 180x160
def mayor(i,angry=False):
    c=C(180,160); X=88; ph=2*math.pi*i/6; P=('4d72a8','6f97c9','9cc3e8'); O='22375f'; b=round(math.sin(ph)*1.5); Y=62+b
    part(c,line(X-42,108+b,X-64,(82 if angry else 128)+b,8)|disc(X-67,(75 if angry else 135)+b,9),P,O)
    s=set()                                          # туловище с дымным низом
    for y in range(84+b,159):
        t=(y-84-b)/74; w=(34+26*min(1,t*2.6))*(1-.22*max(0,t-.45))
        for x in range(180):
            if abs(x-X+6*t*math.sin(ph+t*3))<=w and y<=146+8*math.sin(x*.24+ph)+4*math.sin(x*.6-ph): s.add((x,y))
    part(c,s,P,O,26)
    # лацканы, рубашка, бабочка
    for y in range(92+b,132+b):
        w=int(15*(1-(y-92-b)/42)); c.rect(X+4-w,y,2*w+1,1,'dcecf8')
        for k in range(5): c.put(X+4-w-k,y,'3a5a8e'); c.put(X+4+w+k,y,'3a5a8e')
    # лента через плечо и орден
    for k in range(66):
        x=X-34+k; y=92+b+round(k*.62); 
        for q in range(9):
            if (x,y+q) in s: c.put(x,y+q,'e8c37a' if q in(1,7) else 'c9746c' if q else O)
    for p in disc(X+30,136+b,8): c.put(*p,O)
    for p in disc(X+30,136+b,6.8): c.put(*p,'f0c765')
    for p in disc(X+29,135+b,3): c.put(*p,'fff0b8')
    # руки: трость справа, левая машет в гневе
    for a,q,w,h in((X+66,92,5,58),):
        c.rect(a-1,q+b-1,w+2,h+2,O); c.rect(a,q+b,w,h,'8f6a5a'); c.rect(a,q+b,2,h,'b98d74')
    for p in disc(X+68,88+b,6.5): c.put(*p,O)
    for p in disc(X+68,88+b,5.3): c.put(*p,'f0c765')
    for p in disc(X+66,86+b,2): c.put(*p,'fff0b8')
    part(c,line(X+50,108+b,X+64,114+b,8)|disc(X+68,114+b,9),P,O)
    # голова: щёки, уши, бакенбарды
    for sg in(-1,1): part(c,disc(X+sg*33,Y+4,6,8),P,O)
    part(c,disc(X,Y,32,30)|disc(X-14,Y+16,18,15)|disc(X+16,Y+16,18,15),P,O,18)
    for sg in(-1,1): part(c,disc(X+sg*29,Y+10,6,13)|disc(X+sg*25,Y+20,6,7),('9fb8d2','c9dcee','eef7ff'),O)
    # цилиндр
    hat={(x,y) for y in range(2+b,40+b) for x in range(180) if abs(x-X)<=25+abs(y-20-b)*.16}
    part(c,hat,('263f6c','35558a','4d72a8'),O,14); part(c,disc(X,39+b,42,6),('263f6c','35558a','4d72a8'),O,14)
    for y in range(28+b,34+b): c.rect(X-26,y,53,1,'c9746c' if y>28+b else 'e09a8a')
    # глаза, брови, монокль
    fx=X+5; E='ffd2a0' if angry else 'f2fbff'
    for sg in(-1,1):
        x=fx+sg*12
        for p in disc(x,Y+1,7.5,7 if not angry else 6): c.put(*p,O)
        for p in disc(x,Y+1,6,5.4 if not angry else 4.4): c.put(*p,E)
        for p in disc(x+1,Y+2,2.4,3): c.put(*p,'1a2744' if not angry else 'a83c34')
        for k in range(18):
            t=k/17; yy=Y-(10-7*t if angry else 11-2*math.sin(t*3.1))-1
            c.rect(fx+sg*(22-k),round(yy) if angry else round(yy),2,5,'dcecf8'); c.put(fx+sg*(22-k),round(yy)+5,O)
    for p in disc(fx+12,Y+1,9.6)-disc(fx+12,Y+1,8.2): c.put(*p,'f0c765')
    for k in range(20): c.put(fx+21+k//5,Y+4+k,'f0c765')
    # нос, усы, рот
    part(c,disc(fx,Y+10,6,5),('86abd6','a9cbee','d3e8fb'),O,3)
    if angry:
        for p in disc(fx,Y+25,12,8): c.put(*p,'16233f')
        for p in disc(fx,Y+29,7,3): c.put(*p,'a8545a')
        for k in(-8,-3,2,7): c.rect(fx+k,Y+19,4,3,'f2fbff')
    else: c.rect(fx-7,Y+25,15,2,O); c.rect(fx-9,Y+26,3,2,O); c.rect(fx+7,Y+26,3,2,O)
    m=set()
    for sg in(-1,1):
        m|=disc(fx+sg*8,Y+17,9,4.6)|line(fx+sg*15,Y+17,fx+sg*23,Y+(10 if not angry else 7),2.4)
    part(c,m,('9fb8d2','dcecf8','ffffff'),O,6)
    return c

# ---- охотник за привидениями, 84x84, стоит на нижнем крае
def hunter(i,pose='Stand'):
    c=C(84,84); X=34; O='43333a'; K=('8f7a54','ad966a','c9b487'); SKN=SK['a']; M=('6d6f78','8d9099','b4b8bd'); ph=2*math.pi*i/4
    b=round(abs(math.sin(ph))*1.5) if pose=='Walk' else round(math.sin(ph)) if pose=='Stand' else (i%2); H=24-b
    # ранец-пылесос
    part(c,box(X-26,H+13,15,30)|disc(X-19,H+13,7.4,5)|disc(X-19,H+43,7.4,4),M,O); c.rect(X-25,H+22,13,3,'d98a4a'); c.rect(X-25,H+34,13,3,'d98a4a')
    for p in disc(X-19,H+29,3): c.put(*p,'ff7a5c' if pose=='Suck' and i%2 else '8ee07f')
    c.rect(X-20,H,2,9,O); c.rect(X-22,H-2,6,3,'d98a4a')
    # ноги
    for s in(-1,1):
        q=round(s*5*math.sin(ph)) if pose=='Walk' else 0; l=max(0,round(s*2*math.cos(ph))) if pose=='Walk' else 0
        part(c,line(X+s*6,58,X+s*7+q,74-l,4.2),K,O); part(c,disc(X+s*7+q+2,79-l,7,3.4)|box(X+s*7+q-4,74-l,8,6),('4f3f45','66545a','7f6c72'),O)
    # туловище, ремень
    part(c,{(x,y) for y in range(H+12,63) for x in range(84) if abs(x-X)<=11+4*math.sin((y-H-12)/38*3)},K,O)
    c.rect(X-13,55,27,4,'6b4a3e'); c.rect(X-2,54,6,6,'f0c765'); c.rect(X-8,H+14,3,26,'6b4a3e'); c.rect(X+3,H+20,9,8,'c9b487'); c.rect(X+3,H+20,9,2,'8f7a54')
    # эмблема: перечёркнутый призрак
    for p in disc(X-3,H+27,4.8): c.put(*p,'fbeedd')
    for p in disc(X-3,H+27,2.6): c.put(*p,'7fd8a0')
    for k in range(-4,5): c.put(X-3+k,H+27+k,'c9483e')
    # шланг и раструб
    for k in range(41):
        t=k/40; x=X-14+t*42; y=H+44+13*math.sin(t*math.pi)-t*14
        for p in disc(x,y,2.6): c.put(*p,O if k%4==0 else 'd98a4a')
    n={(x,y) for x in range(X+28,X+49) for y in range(84) if abs(y-(H+29))<=(3 if x<X+38 else 3+(x-X-38)*.75)}
    part(c,n,M,O); c.rect(X+47,H+20,2,19,'2c2430')
    part(c,line(X+10,H+18,X+20,H+30,4.4),K,O); part(c,disc(X+23,H+31,4.2),('6b4a3e','8a6250','a57a66'),O)
    part(c,line(X-4,H+20,X+12,H+34,4.2)|disc(X+30,H+33,3.4),K,O) if pose=='Suck' else None
    # голова: щетина, очки, кепка
    part(c,disc(X+2,H,11,11.5),SKN,O)
    for x,y in disc(X+3,H+6,9,5.4):
        if (x+y)%2 and y>H+3: c.put(x,y,'b98a74')
    c.rect(X+2,H+7,7,1,O); c.put(X+9,H+6,O)
    part(c,{p for p in disc(X+1,H-4,12,9) if p[1]<=H-4},K,O); c.rect(X+4,H-5,15,3,'8f7a54'); c.rect(X+4,H-2,15,1,O)
    c.rect(X-9,H-3,20,2,'6b4a3e')
    for x in(X+3,X+11):
        for p in disc(x,H,4.2): c.put(*p,O)
        for p in disc(x,H,3): c.put(*p,'8fe0c0' if p[0]+p[1]<x+H else '58b094')
    part(c,disc(X+8,H+4,2.4,2),SKN,O)
    return c

def hunter_down(i):
    """Сидит оглушённый: туловище опущено, над головой кружат звёздочки"""
    h=hunter(0,'Stand'); c=C(84,84); c.blit(h,0,13); O='43333a'
    for y in range(76,84): c.p[y]=[None]*84
    for x,q in((40,0),(52,3)): part(c,line(30,77,x+8,79+q//3,3.4)|disc(x+14,78+q//3,3.6,4.6),('8f7a54','ad966a','c9b487'),O)
    for k in range(4):
        a=k*math.pi/2+i*math.pi/8; x=36+18*math.cos(a); y=11+4*math.sin(a)
        c.rect(x-2,y,5,1,'ffe08e'); c.rect(x,y-2,1,5,'ffe08e'); c.put(x,y,'ffffff')
    return c

# ---- ловушка: закрыта и открыта; луч над ней; струя пылесоса
def trap(open_):
    c=C(36,22); O='3b3038'
    c.rect(4,11,28,9,'5f5a66'); c.rect(4,11,28,2,'7f7a88'); c.rect(4,16,28,2,'e0a04e')
    for x in range(4,32,6): c.rect(x,16,3,2,'3b3038')
    if open_:
        for j in range(7): c.rect(3-j//3,10-j,4,1,'8a8492'); c.rect(29+j//3,10-j,4,1,'8a8492')
        c.rect(8,9,20,2,'fff6c8')
    else: c.rect(5,8,26,3,'8a8492'); c.rect(17,8,2,3,O)
    c.rect(28,13,2,2,'ff6a50' if open_ else '8ee07f'); c.outline(O); return c
def trap_light(i):
    c=C(96,120); r=random.Random(i)
    for y in range(120):
        w=9+(119-y)*.32
        for x in range(96):
            d=abs(x-47.5)/w
            if d<=1 and (1-d*.5)*13>B[(y+i*2)%4][x%4]: c.put(x,y,'fffbe2' if d<.45 else 'ffe9a0' if d<.8 else 'f6c877')
    return c
def suction(i):
    """Конус струи: узкий конец у раструба слева, 150x70"""
    c=C(150,70)
    for k in range(7):
        q=((k+i/4)/7)
        x0=6+140*q
        for a in range(70):
            t=a/69*2*math.pi; h=6+27*q; x=x0+math.cos(t)*5; y=35+math.sin(t)*h
            c.put(x,y,'dff6ff' if math.cos(t)>0 else 'a9d3e6'); c.put(x+1,y,'ffffff' if math.cos(t)>.5 else 'a9d3e6')
    r=random.Random(3)
    for _ in range(26):
        q=(r.random()-i/4*.3)%1; y=35+(r.random()-.5)*2*(5+24*q); c.rect(6+138*q,y,3+int(5*q),1,'ffffff')
    return c

def name_plate(w=130):
    c=C(w,62)
    for y in range(1,61):
        for x in range(1,w-1):
            if min(x-1,w-2-x)+min(y-1,60-y)>=4: c.put(x,y,'fff6e4')
    c.outline('5a4148'); return c

# ---- карточки выбора уровня на стартовом экране, 84x52: обычная и выбранная
def level_card(k,active):
    from art import sky
    from characters import house
    c=C(84,52); src=sky() if k=='Forest' else city_sky(); view=C(80,48)
    for y in range(48):
        for x in range(80): view.p[y][x]=src.p[y*3+30][x*3+40]
    if k=='Forest':
        view.rect(0,38,80,10,'a89e71'); view.rect(0,38,80,1,'d8c594')
        for x,h,kind,p in((9,26,'pine',0),(22,30,'round',1),(66,32,'round',2),(76,24,'pine',1)): tree(view,x,41,h,kind,PALS[p])
        h=house(); view.blit(C(1,1),0,0)
        for y in range(34):
            for x in range(34):
                v=h.p[y*6][x*6]
                if v: view.put(28+x,10+y,v)
    else:
        for x,y,w,q in((2,16,13,0),(16,8,12,2),(30,20,15,1),(46,5,13,4),(60,14,18,0)):
            d,m,l,lit,dim=TOWERS[q]; view.rect(x,y,w,40,m); view.rect(x,y,2,40,l); view.rect(x+w-3,y,3,40,d); view.rect(x+w//2,y-4,1,4,d)
            for j in range(y+3,40,4):
                for i in range(x+3,x+w-3,3): view.rect(i,j,2,2,lit if (i*7+j*3)%5<2 else dim)
        view.rect(0,40,80,8,'9a8890'); view.rect(0,40,80,2,'efddca')
        for x in range(4,80,14): view.rect(x,44,7,1,'f0dcc0')
    edge='fff6e4' if active else '5a4148'
    c.rect(1,1,82,50,edge); c.blit(view,2,2)
    for x,y in((1,1),(82,1),(1,50),(82,50)): c.p[y][x]=None
    c.outline('5a4148'); 
    return c if active else haze(c,'8a7080',.3)
