"""Графика магазина: наряды призрака, пузырь, прилавок-мухомор, товары и карточки."""
import math
from art import C,life,RAYS
from characters import disc,keycap
from city_art import part,box,line,coin
from lab_art import net

INK='5a4148'; CREAM='fff6e4'
OUTFITS=('scarf','glasses','wizard','cap','crown')

# ---- наряды: 72x72, призрак (48x48) стоит в середине; 16 кадров, как у Ghost, голова качается вместе с ним
PAD=12; BOB=(0,1,1,1,0,-1,-1,-1)
def outfit(kind,i):
    c=C(72,72); O='2f2338'; b=PAD+BOB[i%8]; X=PAD+25; at=lambda pts:{(x+PAD,y+b) for x,y in pts}
    if kind=='scarf':
        blue=('4a6d9e','6f95c4','a5c4e4'); cap=lambda x,y:((x-35)/10.5)**2+((y-34)/10)**2<=1
        w=math.sin(2*math.pi*i/8)*1.6
        tail={(x,y) for x in range(0,13) for y in range(20,42) if abs(y-(28.5+w*(12-x)/12+(12-x)*.35))<=2.2+(12-x)*.06}
        band={(x,y) for x in range(9,40) for y in range(20,32) if abs(y-(24.6+2*math.sin(math.pi*(x-9)/30)))<=2.3 and not cap(x,y)}
        part(c,at(tail),blue,O); part(c,at(band),blue,O)
        for x,y in at(tail):
            if (x-PAD)%5==1: c.put(x,y,CREAM)
        for x,y in at(band):
            if (x-PAD)%7<2: c.put(x,y,CREAM)
        part(c,at(disc(13,27,3.2)),blue,O)
    if kind=='glasses':
        lens=lambda x0,x1:{(x,y) for x in range(x0,x1+1) for y in range(14,20) if not(y==19 and x in(x0,x1))}
        both=lens(21,27)|lens(31,36)
        for p in at(box(12,15,9,1)|box(28,15,3,1)): c.put(*p,O)
        part(c,at(both),('5b3f6b',)*3,O)
        for x,y in both: c.put(x+PAD,y+b,('3d3157','3d3157','5b3f6b','8a4f78','c4697c','ee9a78')[y-14])
        for x in(22,32):
            for k in range(3): c.rect(PAD+x+2-k,b+15+k,2 if k<2 else 1,1,'fff6e4')
    if kind=='wizard':
        purple=('4f4180','7461a8','a08fd0')
        cone={(x,y) for y in range(-11,8) for x in range(0,48) if abs(x-(25-((8-y)/19)**2*7))<=(y+12)*.52}
        part(c,at(cone),purple,O); part(c,at(disc(25,7.5,17,2.9)),purple,O)
        for x,y in at({(x,y) for x,y in cone if 3<=y<=5}): c.put(x,y,'f0c765')
        for x,y in((22,-2),(28,0),(20,-7)): c.rect(PAD+x-1,b+y,3,1,'ffe9a8'); c.rect(PAD+x,b+y-1,1,3,'ffe9a8')
    if kind=='cap':
        khaki=('8f7a54','ad966a','c9b487')
        part(c,at({p for p in disc(25,8,14.5,10) if p[1]<=8}),khaki,O); part(c,at(box(30,6,17,3)),khaki,O)
        c.rect(PAD+12,b+7,20,2,'6b4a3e')
        for q in(19,27): part(c,at(disc(q,3,3.4)),('58b094','6fcaa8','b9f0da'),O)
    if kind=='crown':
        gold=('c98a2e','f2c14e','fff0b8')
        part(c,at({(x,y) for x in range(14,38) for y in range(-7,9) if y>=2-6.5*abs(math.cos((x-14)/23*math.pi*2))}),gold,O)
        c.rect(PAD+14,b+7,24,1,'c98a2e')
        for x,q in((17,'e2404e'),(25,'6fcaa8'),(33,'e2404e')): c.rect(PAD+x,b+3,3,3,q); c.put(PAD+x,b+3,'ffffff')
    return c

def shield(i):
    """Пузырь вокруг призрака: ободок и блики, середина прозрачная"""
    c=C(64,64); r=29+(i%2)*.7
    for y in range(64):
        for x in range(64):
            d=math.hypot(x-31.5,y-31.5); a=math.atan2(y-31.5,x-31.5)
            if r-1.6<d<=r: c.put(x,y,'d8f6ff' if math.sin(a*2+i*math.pi/2)>-.2 else '8fd0ea')
            elif r-4<d<=r-1.6 and (x+y)%2 and math.sin(a*2+i*math.pi/2)>.3: c.put(x,y,'b6e8f8')
    for p in disc(17,16,4,2.4): c.put(*p,'ffffff')
    c.rect(12,22,2,4,'ffffff'); return c

def plush(i):
    """Плюшевый призрак, 30x32: швы, глаза-пуговицы, заплатка и бант"""
    c=C(30,32); O='6b4a5a'; b=(0,0,1,1)[i%4]; X=15
    body={(x,y) for y in range(3,29) for x in range(30) if abs(x-X)<=(10*math.sqrt(max(0,1-((y-13)/10.5)**2)) if y<13 else 10) and y<=26+(1.6 if (x-X+10)//4%2 else 0)}
    part(c,{(x,y+b) for x,y in body},('d9b8c4','f3dbe0','fff4f2'),O)
    for s in(-1,1): part(c,disc(X+s*11,18+b+(i%2)*s,2.6),('d9b8c4','f3dbe0','fff4f2'),O)
    for y in range(6,26,3): c.put(X-6,y+b,'c79aa9')
    for s in(-1,1):
        for p in disc(X+1+s*4,12+b,1.9): c.put(*p,'4a3540')
        c.put(X+s*4,11+b,'fff6e4')
    c.rect(X,16+b,3,1,O); c.rect(X+3,20+b,5,5,'8fd0ea'); c.rect(X+3,20+b,5,1,'6fa8c8')
    for s in(-1,1): part(c,disc(X-4+s*2.6,4+b,2.2,1.8),('b04440','e2606c','ff9aa0'),O)
    return c

def pet_gift():
    """Грибок в лапках плюшевого друга, 12x12"""
    c=C(12,12); c.rect(4,6,4,4,'fff0d0'); c.rect(6,6,2,4,'dcb890'); c.ell(5.5,5,4.6,4,'e2404e',lambda x,y:y<=6); c.rect(3,2,3,2,'ff7866'); c.outline('701f33')
    for x,y in((5,3),(6,3),(3,5),(8,4)): c.put(x,y,'ffffff')
    return c

# ---- товары на карточках, 40x30
def goods(kind):
    c=C(40,30)
    if kind=='slots':
        from slots_art import slots_icon
        return slots_icon()
    if kind=='plush': c.blit(plush(0),5,-1); return c
    if kind in OUTFITS:
        o=outfit(kind,0); pts=[(x,y) for y in range(72) for x in range(72) if o.p[y][x]]
        x0,y0=min(x for x,_ in pts),min(y for _,y in pts); w=max(x for x,_ in pts)-x0+1; h=max(y for _,y in pts)-y0+1
        for x,y in pts: c.put(x-x0+(40-w)//2,y-y0+(30-h)//2,o.p[y][x])
        return c
    if kind=='quick':
        c.blit(life(),17,6)
        for y,w in((9,10),(14,14),(19,10)): c.rect(15-w,y,w,2,'6fcf8a')
    if kind=='wide' or kind in RAYS:
        side,ray,light,core=RAYS.get(kind,('3fae68','5fd47e','a8f7a8','f0fff0')); r=8 if kind=='wide' else 5
        for y in range(6,24):
            for x in range(16,40):
                d=abs(y-14.5)
                if d<=r: c.put(x,y,core if d<r*.3 else light if d<r*.62 else ray)
        c.blit(life(),2,6)
    if kind=='life':
        c.blit(life(),6,7)
        part(c,box(28,9,4,12)|box(24,13,12,4),('3fa868','6fcf8a','b8f3bc'),INK)
    if kind=='bubble':
        for x,y in disc(20,15,12):
            d=math.hypot(x-20,y-15); c.put(x,y,'6fb6d6' if d>10.8 else 'd8f6ff' if d>8.6 or (x+y)%2 else 'b6e8f8')
        for p in disc(15,10,3,2): c.put(*p,'ffffff')
    if kind=='agile':
        n=net(0)
        for y in range(0,36):
            for x in range(0,36):
                if n.p[y][x]: c.put(x/1.5+2,y/1.5+3,'7a6a5c')
        part(c,line(17,21,30,9,1.6)|line(24,8,31,8,1.6)|line(31,8,31,15,1.6),('3fa868','6fcf8a','b8f3bc'),INK)
    return c

def plate(w,h,fill=CREAM,edge=INK,cut=3):
    c=C(w,h)
    for y in range(1,h-1):
        for x in range(1,w-1):
            if min(x-1,w-2-x)+min(y-1,h-2-y)>=cut: c.put(x,y,fill)
    c.outline(edge); return c
def card(active):
    c=plate(44,38,'ffe9b8' if active else 'f3e2c8','c9483e' if active else 'b89a86')
    c.rect(4,27,36,1,'e0b878' if active else 'd9c3a6'); return c
def shop_panel():
    c=plate(255,226,cut=4)
    for x in range(12,243,4): c.rect(x,171,2,1,'d9c3a6')
    return c
def button(w,active):
    c=plate(w,19,'6fcf8a' if active else 'd9cdbd','2f6b52' if active else '9a8890')
    c.rect(4,1,w-8,1,'b8f3bc' if active else 'ebe2d5'); c.rect(4,16,w-8,1,'4aa86c' if active else 'c2b3a4'); return c

def pause_icon():
    c=plate(18,18); c.rect(6,5,2,8,INK); c.rect(10,5,2,8,INK); return c

def awning(c,x,y,w,h=9):
    for i in range(w):
        k=i//8%2; c.rect(x+i,y,1,h-1+(i%8 in(2,3,4,5)),CREAM if k else 'cf5c54')
    c.rect(x,y,w,1,'e88a7c')
def shop_sign(active):
    """Вывеска-кнопка на стартовом экране, 90x34"""
    c=C(90,34); c.rect(4,9,82,23,'ffe9b8' if active else CREAM); awning(c,1,1,88); c.outline('c9483e' if active else INK); c.blit(coin(0),6,12); return c

# ---- прилавок, 150x162: задняя часть (за продавцом) и передняя
def stall_back():
    c=C(150,162); O=INK
    c.rect(16,40,118,72,'7d5a4e')
    for y in range(40,112,9): c.rect(16,y,118,1,'6b4a42')
    for y in(66,):
        c.rect(18,y,114,3,'a9775a'); c.rect(18,y,114,1,'c99a74')
        for x,q in((24,'8ee07f'),(36,'f0c765'),(48,'b18fd8'),(108,'e88a7c'),(120,'8fd0ea')):
            part(c,box(x,y-9,7,9),(q,q,'fff6e4'),O); c.rect(x+1,y-11,5,2,'a9775a')
    for x in(12,132): part(c,box(x,38,7,122),('8a6250','a9775a','c99a74'),O)
    return c
def stall_front():
    c=C(150,162); O=INK
    roof={p for p in disc(75,42,72,38) if p[1]<=40}; part(c,roof,('b04440','cf5c54','e88a7c'),O,46)
    for x,y,r in((30,28,6),(58,14,5),(88,24,8),(118,30,5.5),(73,33,4),(105,11,3.5)):
        for p in disc(x,y,r,r*.75): c.put(*p,'fff3dc')
    awning(c,6,40,138,10)
    part(c,box(6,106,138,7),('a9775a','c99a74','e8c49a'),O,60); part(c,box(10,114,130,44),('8a6250','a9775a','b98866'),O,30)
    for x in range(26,140,16): c.rect(x,115,1,42,'8a6250')
    p=plate(58,22); c.blit(p,46,125); c.blit(coin(0),51,127); c.blit(life(),80,127)
    c.blit(life(),20,89); part(c,box(108,93,14,13),('8fd0ea','b6e8f8','ffffff'),O); c.rect(110,91,10,2,'a9775a')
    for x,y in((110,101),(114,99),(117,102)): c.rect(x,y,3,3,'f2c14e')
    return c
