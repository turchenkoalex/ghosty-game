"""Графика однорукого бандита: автомат с прозрачными окнами, барабан, ручка, картинки на барабанах."""
import math
from art import C
from characters import disc
from city_art import part,box,line
from shop_art import plate,INK
from factory_art import present,ghost_face

SYMBOLS=('Mushroom','Coin','Ghost','Star','Gift')
O='43303a'; GOLD=('c98a2e','f2c14e','fff0b8'); RED=('a03c3c','cf5c54','ee8f7c')
HOLES=(24,67,110); HOLE_Y=44; HOLE_W=36; HOLE_H=56      # окна барабанов в картинке автомата

def symbol(k):
    c=C(32,32)
    if k=='Mushroom':
        part(c,box(11,17,11,11)|disc(16,27,6.5,3),('d3b795','fbeed6','fffaf0'),'701f33'); part(c,{p for p in disc(16,16,13,12) if p[1]<=18},('b32c40','e2404e','ff7866'),'701f33',7)
        for x,y,r in((10,11,2.4),(18,8,2.8),(23,14,2.2),(15,15,1.8)): [c.put(*p,'ffffff') for p in disc(x,y,r)]
    if k=='Coin':
        part(c,disc(16,16,13),GOLD,'8a5a2c',7); [c.put(*p,'c98a2e') for p in disc(16,16,10)-disc(16,16,9)]; [c.put(*p,'fff0b8') for p in disc(16,14,4.6,5)|box(12,14,9,7)]
        for s in(-2,2): c.rect(16+s,13,1,3,'8a5a2c')
        for x in(13,17): c.put(x,21,'c98a2e')
    if k=='Ghost':
        part(c,disc(16,13,11,10.5)|{(x,y) for y in range(13,29) for x in range(5,28) if y<=25+2.4*math.sin(x*1.15)},('3fae78','82e6a0','baf9c0'),'174a3e',6)
        for x in(12,20): c.rect(x-1,11,3,5,'12302b'); c.rect(x,11,1,2,'ffffff'); c.rect(x-3 if x<16 else x+2,17,2,1,'ff9fae')
        c.rect(15,18,3,1,'12302b')
    if k=='Star':
        pts=[(16+(14 if i%2==0 else 6)*math.sin(i*math.pi/5),17-(14 if i%2==0 else 6)*math.cos(i*math.pi/5)) for i in range(10)]
        def inside(x,y):
            n=False
            for (a,b),(q,r) in zip(pts,pts[1:]+pts[:1]):
                if (b>y)!=(r>y) and x<(q-a)*(y-b)/(r-b)+a: n=not n
            return n
        part(c,{(x,y) for x in range(32) for y in range(32) if inside(x+.01,y+.01)},('e0a030','ffd95e','fff6c0'),'8a5a2c',7)
        for x in(13,18): c.rect(x,15,1,3,'8a5a2c')
    if k=='Gift': c.blit(present(),2,2)
    return c

def machine_front(i):
    """Автомат 170x155, лампочки мигают через кадр"""
    c=C(170,155); X=85
    part(c,{(x,y) for x in range(170) for y in range(4,46) if ((x-X)/70)**2+((y-46)/40)**2<=1},GOLD,O,40)
    part(c,{(x,y) for x in range(170) for y in range(10,46) if ((x-X)/62)**2+((y-46)/34)**2<=1},RED,O,30)
    part(c,box(8,34,154,112),RED,O,40); part(c,box(3,140,164,12),GOLD,O,40); c.rect(8,34,154,2,'ee8f7c')
    for a,y in((X-30,24),(X,18),(X+30,24)): s=symbol('Star' if a==X else 'Coin'); [c.put(a-8+x//2,y-8+z//2,s.p[z][x]) for z in range(0,32,2) for x in range(0,32,2) if s.p[z][x]]
    part(c,box(16,38,138,68),GOLD,O,34)
    for h in HOLES:
        c.rect(h-2,HOLE_Y-2,HOLE_W+4,HOLE_H+4,O)
        for y in range(HOLE_Y,HOLE_Y+HOLE_H):
            for x in range(h,h+HOLE_W): c.p[y][x]=None
    for s in(-1,1):                                  # стрелки у линии выигрыша
        for k in range(5): c.rect(X+s*(67-k)-(0 if s>0 else 0),72-4+k,1,9-2*k,'e2404e')
    for k in range(13):                              # лампочки по краю
        for y in(37,107): [c.put(*p,'fffbe0' if (k+i+(y>50))%2 else 'e8925a') for p in disc(17+k*11.4,y,2)]
    part(c,box(124,113,28,20),GOLD,O); c.rect(136,116,4,13,O); c.rect(128,121,5,4,'fff0b8')           # щель для монетки
    c.rect(22,114,88,20,O); c.rect(24,116,84,16,'5a3038'); c.rect(24,116,84,3,'43242c'); part(c,box(20,131,92,6),GOLD,O,20)   # лоток
    return c
def machine_back():
    c=C(130,62); c.rect(0,0,130,62,'fff6e4')
    for y in range(62):                              # барабаны выпуклые: у краёв темнее
        d=abs(y-31)
        if d>17: c.rect(0,y,130,1,'f3e2c8' if d<24 else 'e0c8ac')
    return c
def lever(i):
    """Ручка 34x110, кадры сверху вниз; шар в точке LEVER_KNOB[i]"""
    c=C(34,110); x,y=KNOB[i]; part(c,box(0,48,9,18),GOLD,O); part(c,line(8,57,x,y,2.2),('7a8492','a3adb8','e6ebec'),O); part(c,disc(x,y,8),('b32c40','e2404e','ff9a8c'),O,4); return c
KNOB=((22,11),(25,33),(25,57),(25,78),(22,98))

def pay_panel():
    c=plate(112,172,cut=4)
    for y in range(6): c.rect(8,28+y*23,96,1,'e0cdb4')
    return c
def slots_icon():
    """Значок автомата на карточке магазина, 40x30"""
    c=C(40,30); part(c,box(5,3,26,24),RED,INK,8); c.rect(8,7,20,11,INK)
    for k,q in enumerate(('e2404e','ffd95e','82e6a0')): c.rect(9+k*6,8,6,9,'fff6e4'); [c.put(*p,q) for p in disc(11.5+k*6,12,2)]
    c.rect(10,21,16,3,INK); part(c,line(32,16,35,7,1),('a3adb8',)*3,INK); part(c,disc(35,6,2.6),('b32c40','e2404e','ff9a8c'),INK); return c
