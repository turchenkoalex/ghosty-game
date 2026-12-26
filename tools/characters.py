"""Персонажи и дом: семья призрака, лесные жители, грибки-угощения, облачко речи."""
import math
from art import C

def shade(c,pts,pal,lx,ly,lr):
    s=set(pts)
    for x,y in s:
        c.put(x,y,pal[0] if (x+3,y+2) not in s else pal[2] if (x-lx)**2+(y-ly)**2<lr*lr else pal[1])
def disc(cx,cy,rx,ry=None):
    ry=ry or rx
    return {(x,y) for y in range(int(cy-ry)-1,int(cy+ry)+2) for x in range(int(cx-rx)-1,int(cx+rx)+2) if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1}

# ---- семья призрака, 48x48, лицом вправо
GP={'grandpa':('5fae86','8fd8a2','bdf0bf'),'mom':('46b58c','7fe0ae','b4f7cc'),'kid':('3fae78','82e6a0','baf9c0')}
def family(kind,i):
    c=C(48,48); ph=2*math.pi*i/8; k=.62 if kind=='kid' else 1; ox,oy=(25,18) if k==1 else (25,27)
    pts=set(disc(ox,oy,13.3*k))
    for j in range(40):
        t=j/39
        pts|=disc(ox-19*k*t**1.5, oy+k*(2+20*t-3*max(0,t-.7)*6*t+1.6*t*(math.sin(ph-2.5*t)+math.sin(2.5*t))), k*(12.8*(1-t)**.75+1))
    shade(c,pts,GP[kind],ox-5*k,oy-5*k,7.2*k); c.outline('174a3e')
    c.rect(ox-8*k,oy-9*k,3,1,'e6ffe0'); c.rect(ox-9*k,oy-8*k,1,3,'e6ffe0')
    D='12302b'; blink=i==5
    if kind=='kid':
        for x in(24,30): c.rect(x,26,2,1 if blink else 4,D); blink or c.put(x+1,26,'ffffff')
        c.rect(26,31,3,2,D); c.rect(27,32,1,1,'ff9fae'); c.rect(21,30,2,1,'ff9fae'); c.rect(32,30,2,1,'ff9fae')
        for hx in(18,33):
            for p in disc(hx,34 if i%4<2 else 32,2.6): c.put(*p,'174a3e')
            for p in disc(hx,34 if i%4<2 else 32,1.6): c.put(*p,GP[kind][2])
    else:
        for x in(23,32):
            if blink: c.rect(x,18,3,1,D)
            else: c.rect(x,15,3,6,D); c.rect(x+1,15,1,2,'ffffff'); c.put(x+2,16,'ffffff')
    if kind=='grandpa':
        for cx in(24,33):
            for p in disc(cx,17.5,5.1)-disc(cx,17.5,4.1): c.put(*p,'5a4148')
        c.rect(28,16,2,1,'5a4148'); c.rect(15,16,5,1,'5a4148')
        for x in(21,31): c.rect(x,10,6,2,'f4f0e8'); c.rect(x,11,1,1,'cfc8c4')
        b={p for p in disc(28,27,8.5,9.5) if p[1]>=24}|disc(24.5,24,4.5,2.4)|disc(32,24,4.5,2.4)
        for x,y in b:
            c.put(x,y,'f4f0e8')
        for x,y in b:
            if any((x+a,y+d) not in b for a,d in((1,0),(-1,0),(0,1),(0,-1))): c.put(x,y,'b9b1b0')
        for x,y in((25,29),(25,30),(28,31),(28,32),(31,28),(31,29),(27,26),(27,27)): c.put(x,y,'d6cfca')
        # палочка с изогнутой ручкой
        for a,b_,w,h in((41,25,3,22),(38,22,5,3),(36,24,3,3)): c.rect(a-1,b_-1,w+2,h+2,'4a2d28')
        for a,b_,w,h in((41,25,3,22),(38,22,5,3),(36,24,3,3)): c.rect(a,b_,w,h,'a9714c')
        c.rect(41,26,1,20,'c98f62')
        for p in disc(42,32,4): c.put(*p,'174a3e')
        for p in disc(42,32,3): c.put(*p,GP[kind][2])
    if kind=='mom':
        for x,s in((22,-1),(35,1)): c.put(x,15,D); c.put(x+s,14,D)
        c.rect(27,22,3,1,D); c.put(26,21,D); c.put(30,21,D); c.rect(20,22,2,1,'ff9fae'); c.rect(35,22,2,1,'ff9fae')
        for a in range(5): 
            for p in disc(17+3*math.cos(a*1.257),7+3*math.sin(a*1.257),1.9): c.put(*p,'f3a3b5')
        c.rect(16,6,3,3,'ffe39a')
        for hx in(26,32):
            for p in disc(hx,30,3.2): c.put(*p,'174a3e')
            for p in disc(hx,30,2.2): c.put(*p,GP[kind][2])
    return c

# ---- лесные жители, 52x62, стоят на нижнем крае
AN={'Bear':('8a5f48','a9795a','c2946f','5d3f35','e3c39d','7fa08a'),'Fox':('b96d48','d8895a','eba674','7d4535','f8e6cd','7c94ae'),
    'Wolf':('737789','8f93a3','aeb1bd','4a4c5e','e4e2e2','c97b6b'),'Hare':('b7a08d','d6c2ae','eadbc8','7f6259','fbf0e0','8fae7e'),
    'Raccoon':('7c7276','9a8f92','b7adad','4a4147','ece4dc','d2a55c')}
def resident(kind,i,evil=False):
    c=C(52,62); q=AN[kind]; pal=q[:3]; O=q[3]; LT=q[4]; X=24; b=round(math.sin(2*math.pi*i/8)*.9); H=23+b
    def part(pts,p=pal,l=None):
        t=C(c.w,c.h); xs=[x for x,_ in pts]; ys=[y for _,y in pts]
        shade(t,pts,p,min(xs)+(max(xs)-min(xs))*.32,min(ys)+(max(ys)-min(ys))*.28,(max(xs)-min(xs))*.3); t.outline(O); c.blit(t,0,0)
    # хвост
    if kind in('Fox','Wolf','Raccoon'):
        tail=disc(9,46,4.5,8)|disc(7,40,4,5)|disc(12,51,5,4); part(tail)
        for x,y in tail:
            if kind=='Raccoon' and (y//3)%2: c.put(x,y,'5a5056')
            if kind=='Fox' and y<39+(x%2): c.put(x,y,LT)
    if kind=='Hare': part(disc(12,51,4))
    # уши
    for s in(-1,1):
        if kind in('Bear','Raccoon'): part(disc(X+s*9,H-9,4.4)); [c.put(*p,LT if kind=='Bear' else '5a5056') for p in disc(X+s*9,H-8.5,2.2)]
        elif kind=='Hare': part(disc(X+s*5,H-15,3.2,9)); [c.put(*p,'e5b0a8') for p in disc(X+s*5,H-14,1.3,6)]
        else:
            e={(X+s*9+k,H-17+j) for j in range(12) for k in range(-(j//2),j//2+1)}; part(e)
            for j in range(4,10): c.rect(X+s*9-(j-3)//3,H-17+j,1+2*((j-3)//3),1,'6b4a45' if kind=='Fox' else 'c9a3a3')
    for s in(-1,1): part(disc(X+s*7,58,5,2.8))
    part(disc(X,45,13.5 if kind=='Bear' else 11.5,12.5))
    for p in disc(X,47,8,8.5): c.put(*p,LT)
    part(disc(X-12,44,3.3,6))
    part(disc(X,H,13.5,11))
    # мордочка
    if kind in('Fox','Wolf'):
        for s in(-1,1): [c.put(*p,LT) for p in disc(X+s*6,H+5,6,4.2) if p in disc(X,H,13,10.4)]
    if kind=='Raccoon':
        for s in(-1,1): [c.put(*p,'5a5056') for p in disc(X+s*7,H,5.4,4)]; c.rect(X+s*7-3,H-6,6,2,LT)
    [c.put(*p,LT) for p in disc(X,H+4.5,5.5,4)]
    c.rect(X-2,H+2,4,2,'43303a'); c.put(X-1,H+2,'8a6f78')
    c.rect(X-3,H+6,1,1,'43303a');c.rect(X-2,H+7,4,1,'43303a');c.rect(X+2,H+6,1,1,'43303a')
    if kind=='Hare': c.rect(X-1,H+8,2,2,'ffffff')
    for s in(-1,1):
        x=X+s*7-2
        if i==6: c.rect(x,H,4,1,'33262e'); continue
        if evil:
            c.rect(x-1,H-4,6,7,'1f5a2c'); c.rect(x,H-3,4,5,'5cf24e'); c.rect(x+1,H-3,2,5,'c8ff9a'); c.rect(x+1,H-2,1,3,'174a1e')
        else: c.rect(x,H-3,3,5,'33262e'); c.rect(x,H-3,2,2,'ffffff')
    if not evil:
        for s in(-1,1): c.rect(X+s*11-1,H+3,3,1,'e89a93')
    # шарфик и лапа с угощением
    [c.put(*p,q[5]) for p in disc(X,35+b,9,2.4)]; c.rect(X+3,36+b,4,7,q[5]); c.rect(X-7,36+b,12,1,O); c.rect(X+3,43+b,4,1,O)
    part(disc(X+14,41+b,5.5,3)); return c

def offer(poison):
    from art import life
    c=life()
    if poison:
        m={'e2404e':'58b436','ff7866':'9be04c','701f33':'25502a','ffffff':'eaffb8','fff0d0':'dfe9bd','dcb890':'a9bd82'}
        m={tuple(int(a[k:k+2],16) for k in(0,2,4)):b for a,b in m.items()}
        for y in range(18):
            for x in range(18):
                if c.p[y][x] in m: c.put(x,y,m[c.p[y][x]])
    return c

# ---- дом-мухомор, 204x204, земля у нижнего края
def house():
    c=C(204,204); X=102; G=196; O='6e3f3d'
    c.ell(X+6,G+1,62,6,'908a62')
    stem=set()
    for y in range(96,G+1):
        h=39+11*((y-96)/100)**2+(3 if y>G-4 else 0); stem|={(x,y) for x in range(int(X-h),int(X+h)+1)}
    c2=C(204,204)
    for x,y in stem: c2.put(x,y,'d3b795' if x>X+26 else 'fbeed6' if x<X-22 else 'efdcbf')
    c2.outline(O); c.blit(c2,0,0)
    for x,y,h in((70,150,9),(134,158,8),(76,182,6),(130,118,6)): c.rect(x,y,1,h,'dcc4a2')
    # труба
    t=C(204,204); t.rect(146,22,14,34,'b98a70'); t.rect(143,17,20,6,'cfa182'); t.rect(154,23,6,33,'9c705c'); t.outline(O); c.blit(t,0,0)
    # шляпка
    under=disc(X,101,94,13); u=C(204,204)
    for x,y in under: u.put(x,y,'cfae90' if (x-X)%7==0 or y<98 else 'ecd3b4')
    u.outline(O); c.blit(u,0,0)
    for x in range(X-38,X+39): c.rect(x,106,1,5-abs(x-X)//12,'c9a98b')
    cap={p for p in disc(X,98,94,84) if p[1]<=98+5*math.cos((p[0]-X)/94*1.57)}
    k=C(204,204)
    for x,y in cap: k.put(x,y,'b34a4c' if ((x-X+14)/94)**2+((y-104)/88)**2>.86 else 'e07a66' if ((x-X+34)/42)**2+((y-50)/24)**2<1 else 'cf5c54')
    k.outline(O)
    for x,y,r in((58,50,11),(38,82,8),(146,72,12),(100,26,8),(172,92,7),(76,90,6),(128,40,5),(122,94,7),(20,98,5)):
        for p in disc(x,y,r*1.15,r*.9):
            if p in cap: k.put(*p,'fff3dc' if p[0]<x+r*.4 else 'ecd3b8')
    c.blit(k,0,0)
    def window(x,y,r):
        for p in disc(x,y,r+3): c.put(*p,O)
        for p in disc(x,y,r+2): c.put(*p,'a9714c')
        for p in disc(x,y,r): c.put(*p,'fff0b0' if p[0]+p[1]<x+y-2 else 'ffd986')
        c.rect(x-1,y-r,2,2*r+1,'8a5a42'); c.rect(x-r,y-1,2*r+1,2,'8a5a42')
    window(X,64,11); window(72,132,8); window(133,132,8)
    # овальная дверь, порог, фонарик
    for p in disc(X,166,20,31): c.put(*p,O)
    for p in disc(X,166,18.5,29.5): c.put(*p,'cfa182')
    for p in disc(X,166,16,27): c.put(*p,'8f5640' if (p[0]-X)%8==0 else 'a9694c' if p[0]>X-5 else 'bd7c5a')
    for p in disc(X,152,5): c.put(*p,O)
    for p in disc(X,152,4): c.put(*p,'ffe08e')
    c.rect(X+9,168,3,3,'ffd986'); c.rect(X-24,G-3,48,6,O); c.rect(X-23,G-2,46,4,'b9a89a'); c.rect(X-23,G-2,46,1,'d8cabb')
    return c

def bubble():
    c=C(160,50); r={(x,y) for y in range(1,49) for x in range(1,159) if min(x-1,158-x)+min(y-1,48-y)>=3}
    for p in r: c.put(*p,'fff6e4')
    c.outline('5a4148'); return c
def bubble_tail():
    c=C(16,9)
    for y in range(8):
        for x in range(1+y,15-y): c.put(x,y,'fff6e4')
    for y in range(1,8): c.put(y,y,'5a4148'); c.put(15-y,y,'5a4148')
    c.rect(7,8,2,1,'5a4148'); return c
def heart():
    c=C(11,10)
    for x in range(1,10):
        for y in range(1,9):
            u=(x-5)/3.9; v=-(y-4.2)/3.9
            if (u*u+v*v-.75)**3-u*u*v**3<=0: c.put(x,y,'f08a9a')
    c.outline('a34a5e'); c.rect(3,3,2,1,'ffd2d8'); return c

# ---- полоска пути: дорожка, призрак и дом
def path_bar():
    c=C(142,7); c.rect(1,1,140,5,'5a4760'); c.outline('2f2338'); return c
def path_fill():
    c=C(8,3); c.rect(0,0,8,3,'8fe6a4'); c.rect(0,0,8,1,'d2ffd0'); return c
def path_ghost():
    c=C(18,16); shade(c,disc(10,7,5.5)|disc(7,11,4,3)|disc(4,12,2.5,1.6),GP['kid'],8,5,3); c.outline('174a3e')
    for x in(9,13): c.rect(x,5,1,3,'12302b')
    return c
def path_home():
    c=C(20,19); c.rect(6,9,8,9,'fbeed6'); c.rect(12,9,2,9,'d3b795'); c.rect(8,13,4,5,'a9694c')
    c.ell(10,9,8.6,8,'cf5c54',lambda x,y:y<=9); c.outline('6e3f3d')
    for x,y in((6,4),(12,3),(14,7),(4,7),(9,7)): c.rect(x,y,2,2,'fff3dc')
    return c

# ---- босс: огромный дух оленя, 196x160, лицом вправо; остальные духи сидят на нём (SEATS в scripts/boss.js)
def boss(i,angry=False):
    c=C(196,160); X=98; ph=2*math.pi*i/6; O='141b17'; pal=('2c372e','415041','57684f'); L2='75866a'; br=math.sin(ph)
    def blob(pts,p,lx,ly,lr):
        t=C(c.w,c.h); shade(t,pts,p,lx,ly,lr); t.outline(O); c.blit(t,0,0)
    # рога: ветви из сужающихся мазков
    A=C(c.w,c.h)
    for sg in(-1,1):
        for pts,r0,r1 in((((11,62),(26,50),(46,40),(62,24),(66,5)),4.4,1.6),(((27,50),(24,34),(29,19)),3,1.3),(((46,40),(41,23),(45,8)),2.9,1.3),(((59,29),(75,23),(88,10)),2.8,1.2),(((20,55),(40,56),(54,48)),2.6,1.2)):
            n=len(pts)-1
            for k in range(n*24+1):
                q=min(k//24,n-1); t=k/24-q; a,b=pts[q],pts[q+1]; r=r0+(r1-r0)*k/(n*24)
                x=X+sg*(a[0]+(b[0]-a[0])*t); y=a[1]+(b[1]-a[1])*t
                for px,py in disc(x,y,r): A.put(px,py,'d9c7a2' if px-x<-r*.2 and py-y<r*.4 else 'a08c69' if px-x>r*.45 else 'c0ac86')
    A.outline(O); c.blit(A,0,0)
    # тело с рваным дымным краем
    body=disc(X,126,58,22)|disc(X,108,30,26)
    for y in range(126,158):
        t=(y-126)/31
        for x in range(8,188):
            if abs(x-X+4*t*math.sin(ph+t*3))<=58-10*t and y<=146+7*math.sin(x*.27+ph)+4*math.sin(x*.61-ph): body.add((x,y))
    blob(body,pal,X-34,112,18)
    # светлая грива на груди
    for k in range(-5,6):
        h=15-abs(k)*1.4+br
        for q in range(int(h)): w=max(0,3-q//4); c.rect(X+k*7-w,122-abs(k)+q,2*w+1,1,L2 if k%2 else pal[2])
    # чужие глаза в теле
    for x,y,k in((X-45,126,'ffcf7a'),(X+42,130,'f0a08a'),(X-28,140,'f0a08a'),(X+25,142,'ffcf7a')):
        if (i+x)%6: c.rect(x-5,y,4,2,k); c.rect(x+2,y,4,2,k)
    # длинные уши
    for sg in(-1,1):
        e=set()
        for u in range(0,36):
            r=int(7*math.sin(math.pi*min(1,(u+8)/43)))
            for v in range(-r,r+1): e.add((X+sg*(24+u),round(68+u*.1+v+2*br*u/35)))
        blob(e,pal,X+sg*34,64,6)
        for u in range(9,28): c.rect(X+sg*(24+u),round(67+u*.1+2*br*u/35),1,4,'8a6a62')
    # узкая голова, сходящаяся к длинной морде
    d=4 if angry else 0
    head=set()
    for y in range(48,124+d):
        t=(y-48)/75
        w=29*math.sqrt(max(0,1-((y-70)/22)**2)) if y<70 else 29-13*min(1,(y-70)/30) if y<100 else 16+2*math.sin((y-100)/12*math.pi) if y<112 else 17*math.sqrt(max(0,1-((y-112)/(12+d))**2))
        for x in range(round(X-w),round(X+w)+1): head.add((x,y))
    blob(head,pal,X-13,60,14)
    for y in range(60,100):                          # светлая спинка носа
        w=int(4+(y-60)*.12); c.rect(X-w,y,2*w+1,1,pal[2])
    # пасть с клыками
    my=111; h=10+d if angry else 5
    for x,y in disc(X,my,13,h):
        if y>=my: c.put(x,y,'160d12' if y<my+h*.55 else '8e3a48')
    for k in(-10,-5,0,5,10):
        n=6 if abs(k)==5 else 3
        for q in range(n+(2 if angry else 0)): w=max(0,(n-q)//3); c.rect(X+k-w,my+q,2*w+1,1,'f4e6d4')
    # нос
    for p in disc(X,102,11,6.5): c.put(*p,'1a1418')
    c.rect(X-6,98,6,2,'5d5058'); c.rect(X-7,103,3,2,'000000'); c.rect(X+5,103,3,2,'000000')
    # глаза и брови
    E,P=('ff5f48','fff0b0') if angry else ('ffb45e','fff6d8')
    for sg in(-1,1):
        cx=X+sg*16
        for x,y in disc(cx,74,9,6.5):
            if y-74>=-5+abs(x-(cx+sg*9))*.35: c.put(x,y,E if ((x-cx)/6.2)**2+((y-75)/4.2)**2>1 else P)
        c.ell(cx+1,75,2.1,4,'2a1220')
        for k in range(18): c.rect(cx+sg*(k-9),73-int(k*.45),2,4,O)
    for x,y in((X,53),(X-6,56),(X+6,56),(X,60)): c.rect(x-1,y,3,3,L2)
    return c
def orb(i):
    c=C(20,20); r=6.2; s=disc(11,11,r)
    for j in range(8): s|=disc(11-j*.9,11-j*.7+math.sin(i*1.6+j)*1.2,max(.8,r-j*.8))
    shade(c,s,('4a2f5c','74508a','a57fb8'),9,8,3); c.outline('1f1430')
    for x in(9,14): c.rect(x,9,2,3,'ffcf7a')
    c.rect(10,14,4,1,'1f1430'); return c

# ---- стартовый экран: клавиши и панель
GLYPH={'W':'10001 10001 10101 10101 01010','A':'01110 10001 11111 10001 10001','S':'01111 10000 01110 00001 11110','D':'11110 10001 10001 10001 11110',
       'E':'11111 10000 11110 10000 11111','Q':'01110 10001 10001 10011 01111'}
def keycap(k):
    w={'Space':46,'Mouse':16}.get(k,16); h=20 if k=='Mouse' else 17; c=C(w,h); ink='5a4148'
    if k=='Mouse':
        s=disc(7.5,7,6.5,6)|disc(7.5,12,6.5,6.5)
        for p in s: c.put(*p,'fffaf0')
        for x,y in s:
            if x<7 and y<9: c.put(x,y,'8fe6a4')
        c.outline(ink); c.rect(7,1,1,8,ink); c.rect(1,9,13,1,ink); return c
    c.rect(1,1,w-2,h-2,'d9c3a6'); c.rect(1,1,w-2,h-5,'fffaf0'); c.outline(ink)
    for x,y in((0,0),(w-1,0),(0,h-1),(w-1,h-1)): c.p[y][x]=None
    if k=='Space': c.rect(12,9,22,2,ink); c.rect(12,7,2,3,ink); c.rect(32,7,2,3,ink)
    else:
        for y,row in enumerate(GLYPH[k].split()):
            for x,v in enumerate(row):
                if v=='1': c.put(5+x,5+y,ink)
    return c
def panel():
    c=C(256,86); 
    for y in range(1,85):
        for x in range(1,255):
            if min(x-1,254-x)+min(y-1,84-y)>=4: c.put(x,y,'fff6e4')
    c.outline('5a4148')
    for x in(85,170):
        for y in range(12,74,4): c.rect(x,y,1,2,'d9c3a6')
    return c

# ---- вороны: мельче духов, 30x24, лицом вправо; и значок-предупреждение
def crow(i):
    c=C(30,24); ph=2*math.pi*i/6; f=math.sin(ph); by=13-round(f); pal=('1d1a2b','332f47','4c4866'); O='100e1a'
    body=disc(14,by,8,4.2)|disc(21,by-2,4.2,3.8)
    for k in range(8):                               # рваный дымный хвост
        for y in range(-2,3-(k%3)): body.add((7-k,by+y//(1+k//4)+(k%2)))
    shade(c,body,pal,17,by-4,6)
    if f>.3 or f<-.3:                                # крыло: широкое у плеча, острое к концу
        n=10 if f>0 else 8; d=-1 if f>0 else 1
        for k in range(n):
            x0=round(17-k*.9); w=max(2,round(9*(1-k/n)))
            for x in range(x0-w,x0+1): c.put(x,by+d*(k+1),pal[2] if x>x0-2 else pal[0] if x<x0-w+2 else pal[1])
    else: c.rect(8,by-2,10,2,pal[2]); c.rect(6,by,9,1,pal[0])
    c.outline(O)
    c.rect(25,by-2,3,2,'e0a74e'); c.put(28,by-1,'e0a74e'); c.rect(25,by,2,1,'a86f34')
    c.rect(21,by-4,3,2,'ff7a55'); c.put(23,by-3,'fff0b0')
    return c
def crow_sign():
    c=C(16,16); s=disc(8,7.5,6.5,6.5)|{(x,y) for x in range(0,3) for y in range(7,9)}
    for p in s: c.put(*p,'d9654a')
    for x,y in s:
        if x<8 and y<5: c.put(x,y,'ee8a66')
    c.outline('4a2530'); c.rect(7,3,2,6,'fff6e4'); c.rect(7,10,2,2,'fff6e4'); return c
