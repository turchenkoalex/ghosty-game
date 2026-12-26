"""Пиксельная графика фона, деревьев, духов и эффектов. Рисуется кодом, без зависимостей."""
import zlib,struct,math,random,functools
R=random.Random(7)
@functools.lru_cache(None)
def hx(s): return tuple(int(s[i:i+2],16) for i in(0,2,4))
B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]
class C:
    def __init__(s,w,h,wrap=False): s.w,s.h,s.wrap=w,h,wrap; s.p=[[None]*w for _ in range(h)]
    def put(s,x,y,c):
        x=int(x);y=int(y)
        if s.wrap: x%=s.w
        if 0<=x<s.w and 0<=y<s.h: s.p[y][x]=hx(c) if isinstance(c,str) else c
    def ell(s,cx,cy,rx,ry,c,cond=None):
        for y in range(math.floor(cy-ry),math.ceil(cy+ry)+1):
            for x in range(math.floor(cx-rx),math.ceil(cx+rx)+1):
                if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1 and (not cond or cond(x,y)): s.put(x,y,c)
    def rect(s,x,y,w,h,c):
        for j in range(h):
            for i in range(w): s.put(x+i,y+j,c)
    def blit(s,o,ox,oy):
        for y in range(o.h):
            for x in range(o.w):
                if o.p[y][x]: s.put(x+ox,y+oy,o.p[y][x])
    def outline(s,c):
        e={(x+a,y+b) for y,r in enumerate(s.p) for x,v in enumerate(r) if v for a,b in((1,0),(-1,0),(0,1),(0,-1)) if 0<=x+a<s.w and 0<=y+b<s.h and s.p[y+b][x+a] is None}
        for x,y in e: s.put(x,y,c)
    def save(s,fn):
        raw=b''.join(b'\0'+b''.join(bytes(c)+b'\xff' if c else b'\0\0\0\0' for c in r) for r in s.p)
        ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
        open(fn,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',s.w,s.h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
# ---- sky + sun
def sky():
    c=C(427,240); pal=['b3a3b8','bfa7b8','ccadb5','d8b4b1','e3bdaf','ebc8b0','f1d3b4','f6deba','f9e7c6']
    sx,sy=96,126
    for y in range(240):
        for x in range(427):
            t=min(1,y/150)**1.1*7
            d=math.hypot(x-sx,(y-sy)*1.05); t+=2.4*max(0,1-d/105)
            i=int(t); f=t-i
            if f*16>B[y%4][x%4]+.5: i+=1
            c.put(x,y,pal[min(8,i)])
    c.ell(sx,sy,27,27,'fbeccb'); c.ell(sx,sy,23,23,'fdf0cf'); c.ell(sx,sy,21,21,'fff6de')
    return c
def cloud(w,h,seed):
    r=random.Random(seed); c=C(w,h); base=h-3
    bl=[]; n=5
    for i in range(n):
        u=(i+.5)/n; rr=(h*.5-2)*(.5+.5*math.sin(math.pi*u))*r.uniform(.85,1.05)
        bl.append((rr+3+u*(w-2*rr-6),base-rr*.8,rr*1.25,rr))
    for col,dx,dy,k in(('dcb5b0',0,0,1),('ecccbd',-1,-1,.93),('f8e2cd',-2,-3,.76)):
        for a,b,rx,ry in bl: c.ell(a+dx,b+dy,rx*k,ry*k,col,lambda x,y:y<=base-(0 if k==1 else 2))
    c.rect(8,base-1,w-16,2,'dcb5b0')
    return c
PALS=[('6f7462','858a70','a09f7c','c9b88d','7d6156'),('7b7560','948a6b','b09f79','d4bb8d','7b5c52'),('867062','a5826c','c29a7b','dfb893','75574f')]
def tree(c,x,y,h,kind,p,far=False):
    d,m,l,hl,tr=p; 
    if kind=='pine':
        w=h*.3; c.rect(x-1,y-int(h*.2),3,int(h*.2)+1,tr)
        for k in range(4):
            top=y-h+k*h*.2; bot=top+h*.33; ww=w*(.42+.2*k)
            for yy in range(int(top),int(bot)+1):
                q=(yy-top)/(bot-top)*ww
                for xx in range(int(x-q),int(x+q)+1):
                    u=(xx-x)/(ww+1)
                    c.put(xx,yy,d if u>.25 or yy>=int(bot) else l if u<-.45 and yy<bot-1 else m)
    else:
        tw=max(2,int(h*.08)); c.rect(x-tw//2,y-int(h*.5),tw,int(h*.5)+1,tr)
        c.rect(x-tw//2-1,y-1,tw+2,2,tr)
        r=h*.2; bl=[(R.uniform(-1,1)*h*.2,-h*.62+R.uniform(-.7,1)*h*.16,r*R.uniform(.8,1.1)) for _ in range(7)]+[(0,-h*.78,r)]
        for a,b,q in bl: c.ell(x+a,y+b,q,q*.9,d)
        for a,b,q in bl: c.ell(x+a-q*.15,y+b-q*.18,q*.82,q*.72,m)
        for a,b,q in bl[::2]+bl[-1:]: c.ell(x+a-q*.35,y+b-q*.4,q*.45,q*.36,l)
        for a,b,q in bl[::2]+bl[-1:]:
            if not far: c.rect(int(x+a-q*.6),int(y+b-q*.62),max(2,int(q*.4)),1,hl)
def mix(p,q,t): return tuple('%02x%02x%02x'%tuple(round(a*(1-t)+b*t) for a,b in zip(hx(c),hx(q))) for c in p)
def tuft(c,x,y,cols=('8a8a63','b3a874','a39a6b')):
    for d,h in((-2,3),(0,5),(2,3),(1,4)):
        k=R.choice(cols); 
        for j in range(h): c.put(x+d+(1 if d>0 and j>1 else -1 if d<0 and j>1 else 0),y-j,k)

def wave(x,w,k,p=0): return math.sin(2*math.pi*k*x/w+p)
# ---- бесшовные по горизонтали куски фона (ширина кратна 4 из-за дизеринга)
def hills(w=856):
    c=C(w,240,True); r=lambda x,s:wave(x,w,3,s)*6+wave(x,w,7,s*2)*2.2+wave(x,w,1,s*3)*7
    for x in range(w):
        a=int(141+r(x,1)*.8); b=int(154+r(x,4)*.6)
        for y in range(a,240): c.put(x,y,'dcb6a8' if y<a+2 else 'cfa8a2')
        for y in range(b,240): c.put(x,y,'c0a598' if y<b+2 else 'b3998f')
    for x in range(w):
        if R.random()<.24:
            b=int(154+r(x,4)*.6); h=R.randint(5,10)
            if R.random()<.5:
                for j in range(h): c.rect(x-j//3,b-h+j+2,1+2*(j//3),1,'a68e88')
            else: c.ell(x,b-h*.4,h*.42,h*.5,'a68e88')
    return c
def back_trees(w=1280):
    c=C(w,240,True); g=lambda x,o:int(o+wave(x,w,3)*3+wave(x,w,9)*1.5)
    for row,(o,lo,hi,step,t) in enumerate(((168,24,40,9,.45),(179,38,62,19,.12))):
        for x in range(w):
            for y in range(g(x,o),240): c.put(x,y,('b7a68c','a59a76')[row] if y>g(x,o)+1 else ('c9b597','bfae85')[row])
        x=4
        while x<w-4:
            h=R.randint(lo,hi); tree(c,x,g(x,o)+2,h,R.choice(['pine','round','round']),mix(R.choice(PALS),'cfaca0',t),row==0)
            x+=int(step*R.uniform(.7,1.6))
    return c
FIELD_W=856
def ground(x): return int(181+wave(x,FIELD_W,2,1)*4+wave(x,FIELD_W,5)*1.5)
def field():
    w=FIELD_W; c=C(w,240); pal=['c3b384','b5a87a','a89e71','9c9469','908a62']
    for x in range(w):
        t=ground(x)
        for y in range(t,240):
            v=(y-t)/14; i=int(v)
            if (v-i)*16>B[y%4][x%4]+.5: i+=1
            c.put(x,y,'d8c594' if y<t+2 else pal[min(4,i)])
    for x in range(3,w-3,3):
        if R.random()<.7: tuft(c,x,ground(x)+1,('c3b384','d8c594','b5a87a'))
    for _ in range(330):
        x=R.randint(4,w-5); tuft(c,x,R.randint(ground(x)+8,238))
    for _ in range(110):
        x=R.randint(4,w-5); y=R.randint(ground(x)+8,234); k=R.choice(['f3dcc4','e3ae9f','d9bcc4','f0d49a'])
        c.rect(x-1,y,3,1,k); c.rect(x,y-1,1,3,k); c.put(x,y,'c98f6b'); c.rect(x,y+2,1,3,'858560')
    return c
def front_tree(h,kind,pal):
    """Крупное дерево: холст с корнями у нижнего края (отступ 4)."""
    w=int(h*(.96 if kind=='round' else .7)); w+=w%2; c=C(w,h+16); y=h+11
    c.ell(w//2+4,y+1,h*.18,3,'908a62'); tree(c,w//2,y,h,kind,PALS[pal]); return c
# ---- интерфейс и эффекты
def life():
    c=C(18,18)
    c.rect(7,9,5,7,'fff0d0'); c.rect(10,9,2,7,'dcb890')
    c.ell(9,9,7.6,7,'e2404e',lambda x,y:y<=10); c.ell(7,7,4,4,'ff7866',lambda x,y:y<=9)
    c.outline('701f33')
    for x,y in((8,4),(9,4),(8,5),(9,5),(4,8),(5,8),(13,7),(13,8),(14,8)): c.put(x,y,'ffffff')
    return c
def beam(i,w=300):
    c=C(w,18); ph=math.pi*i/2
    for x in range(w):
        h=5+1.2*math.sin(x*.35+ph)+.9*math.sin(x*.13-ph)
        h=min(h,2+x*.6,(w-x)*.45)
        for y in range(18):
            d=abs(y-8.5)
            if d<=h+1: c.put(x,y,'f6ffec' if d<=h-4 else 'c6ffb4' if d<=h-2 else '7be87f' if d<=h else '3fae68')
    return c
def glow(i):
    c=C(28,28); r=9+(i%2)*2
    c.ell(13.5,13.5,r,r,'7be87f'); c.ell(13.5,13.5,r-2.5,r-2.5,'c6ffb4'); c.ell(13.5,13.5,r-5,r-5,'f6ffec')
    for k in range(8):
        a=k*math.pi/4+i*.4
        for q in range(int(r),int(r)+3): c.put(13.5+math.cos(a)*q,13.5+math.sin(a)*q,'c6ffb4')
    return c
# цвета луча из магазина: контур, основной, светлый, сердцевина
RAYS={'pink':('c9507f','ff8fb8','ffd0e2','fff6fa'),'gold':('c98a2e','ffc93c','ffe99a','fffbe8'),'blue':('3a7fc4','6fc4ff','c0ecff','f4fcff')}
def tint(c,ray):
    """Копия луча, вспышки или искры в другом цвете"""
    m=dict(zip(map(hx,('3fae68','7be87f','c6ffb4','f6ffec')),map(hx,RAYS[ray]))); n=C(c.w,c.h); n.p=[[m.get(v,v) for v in r] for r in c.p]; return n
def spark():
    c=C(6,6); c.rect(2,0,2,6,'7be87f'); c.rect(0,2,6,2,'7be87f'); c.rect(2,2,2,2,'f6ffec'); return c
# ---- злые духи животных, 40x44, лицом вправо
SP={'wolf':dict(o='2f2338',d='4b3857',m='654d70',l='80668a',e='ffcf7a'),'hare':dict(o='3a2029',d='63394a',m='824f5e',l='a06c76',e='ffe0a0'),'bat':dict(o='231c2e',d='43365a',m='5d4b78',l='7a6796',e='ff9a92'),'boar':dict(o='33211f',d='5f3d33',m='7d5344',l='9a6d58',e='ffd070'),
    'deer':dict(o='262c24',d='46513f',m='5f6b52',l='7f8c6e',e='ffc0a0'),'raven':dict(o='12161d',d='29313e',m='3b4656',l='5a687e',e='ff8a5c'),'owl':dict(o='22293a',d='3a4660',m='52617c',l='70809a',e='ffb066')}
def spirit(kind,i):
    q=SP[kind]; ph=2*math.pi*i/8; c=C(40,44); X=20; Y=22; bob=round(math.sin(ph)*1.2)
    s=set()
    def E(cx,cy,rx,ry):
        for y in range(44):
            for x in range(40):
                if ((x-cx)/rx)**2+((y-cy)/ry)**2<=1: s.add((x,y))
    E(X,Y,12.5,10.5)
    for y in range(Y,40):
        t=(y-Y)/17; w=12.5-3*t+0*y
        for x in range(40):
            if abs(x-X+2.2*t*math.sin(ph+t*2))<=w and y<=36+3*math.sin(x*.95+ph): s.add((x,y))
    if kind=='wolf':
        for sg in(-1,1):
            for j in range(12):
                for k in range(-(j//3)-1,j//3+2): s.add((X+sg*8+sg*(-j//6)+k,Y-19+j))
        for sg in(-1,1):
            for j in range(4): s.add((X+sg*(12+j//2),Y+3-j)); s.add((X+sg*13,Y+4))
    if kind=='hare':
        E(X-6,Y-13,2.9,8); E(X+6,Y-11,2.9,6); E(X+10,Y-15,4,2.4)
    if kind=='owl':
        for sg in(-1,1):
            for j in range(9):
                for k in range(j//2+1): s.add((X+sg*(12-k),Y-15+j))
    if kind=='bat':
        flap=round(math.sin(ph)*3)
        for sg in(-1,1):
            for j in range(11):
                for k in range(j//2+1): s.add((X+sg*(9-k//2+(k%2)),Y-17+j))
            for u in range(10,19):
                t=(u-10)/9; top=Y-1-t*8+flap*t; bot=Y+9-t*5-3*abs(math.sin(t*math.pi*2))+flap*t
                for y in range(int(top),int(bot)+1): s.add((X+sg*u,y))
    if kind=='boar':
        for sg in(-1,1):
            for j in range(6):
                for k in range(j+1): s.add((X+sg*(12-k),Y-12+j))
        for k in range(-6,7):
            for j in range(3+(k%3)*2): s.add((X+k,Y-9-j))
    if kind=='deer':
        for sg in(-1,1): E(X+sg*13,Y-5,4,2)
    if kind=='raven':
        for k in range(-5,6):
            for j in range(4+(k*7%5)): s.add((X+k-j//2,Y-9-j))
    for x,y in s:
        inn=lambda a,b:(x+a,y+b) in s
        col=q['d'] if not inn(3,2) or y>34 else q['l'] if (x-15)**2+(y-17)**2<30 else q['m']
        c.put(x,y,col)
    if kind=='deer':
        for sg in(-1,1):
            for a,b,a2,b2 in((5,-9,9,-14),(9,-14,8,-20),(9,-14,15,-18),(6,-11,3,-16)):
                for n in range(9): c.rect(X+sg*round(a+(a2-a)*n/8),Y+round(b+(b2-b)*n/8),2,2,'cbb592')
    c.outline(q['o'])
    f=2; blink=i==6
    if kind=='owl':
        for sg in(-1,1):
            cx=X+f+sg*5.5; c.ell(cx,Y,5,5,q['l'])
            if blink: c.rect(int(cx)-2,Y,5,1,q['o'])
            else: c.ell(cx,Y,3.4,3.4,q['e']); c.rect(int(cx),Y-1,2,3,q['o'])
            for k in range(6): c.put(X+f+sg*(3+k),Y-4-k//2,q['o'])
        for j in range(4): c.rect(X+f-1+j//2,Y+3+j,3-2*(j//2) if j<3 else 1,1,'e0a868')
        for a,b in((-5,10),(-1,11),(3,10),(-3,13),(1,13)): c.rect(X+a,Y+b,2,1,q['l'])
    else:
        for sg in(-1,1):
            for j in range(5):
                for k in range(6):
                    # slanted angry eyes, low at the nose
                    cut=k*.6
                    if j+0>=3-cut-.6 and j<4 and not(j==3 and k in(0,5)): c.put(X+f+sg*(3+k)-(1 if sg<0 else 0),Y-3+j,q['o'] if blink and j!=2 else q['e'])
            if not blink: c.rect(X+f+sg*5-(1 if sg<0 else 0),Y-1,1,2,q['o'])
        c.rect(X+f-1,Y+3,2,1,q['o'])
        if kind=='wolf':
            c.rect(X+f-5,Y+5,10,2,q['o'])
            for k in(-4,3): c.rect(X+f+k,Y+5,1,3,'f4e6d4')
            for k in(-1,0): c.put(X+f+k,Y+5,'f4e6d4')
        elif kind=='bat':
            c.rect(X+f-4,Y+5,8,1,q['o']); c.rect(X+f-3,Y+6,1,2,'f4e6d4'); c.rect(X+f+2,Y+6,1,2,'f4e6d4')
        elif kind=='boar':
            c.ell(X+f,Y+5,5.5,3.6,'c08f78'); c.rect(X+f-3,Y+4,2,2,q['o']); c.rect(X+f+1,Y+4,2,2,q['o'])
            for k in(-8,6): c.rect(X+f+k,Y+4,2,4,'f4e6d4'); c.rect(X+f+k+(0 if k<0 else 1),Y+2,1,2,'f4e6d4')
        elif kind=='deer':
            c.ell(X+f,Y+5,4.5,3.4,q['l']); c.rect(X+f-2,Y+3,4,2,q['o']); c.rect(X+f-2,Y+7,4,1,q['o'])
        elif kind=='raven':
            for j in range(8): c.rect(X+f-3+j//2,Y+2+j,7-j//2*2 if j<6 else 1,1,'d9b36a' if j<3 else 'b98d4c')
            c.rect(X+f-3,Y+5,6,1,q['o'])
        else:
            c.rect(X+f-4,Y+5,8,1,q['o']); c.rect(X+f-1,Y+5,1,4,'f4e6d4'); c.rect(X+f+1,Y+5,1,4,'f4e6d4'); c.ell(X-6,Y-13,.9,5,'c08a88'); c.ell(X+6,Y-11,.9,3.5,'c08a88')
    n=C(40,44); n.blit(c,0,bob); return n

# ---- погода
def storm_cloud(seed):
    r=random.Random(seed); c=C(180,56)
    bl=[(18+i*18+r.uniform(-4,4),22+r.uniform(-5,8),r.uniform(17,24),r.uniform(13,19)) for i in range(9)]
    c.rect(6,0,168,22,'3d3f56')
    for col,dy,k in(('343449',0,1),('3d3f56',-4,.93),('4b4e68',-9,.75)):
        for a,b,rx,ry in bl: c.ell(a,b+dy,rx*k,ry*k,col)
    return c
def rain(w=214,h=240):
    """Бесшовная плитка: капли заворачиваются через края"""
    r=random.Random(3); c=C(w,h)
    for i in range(95):
        x,y,n=r.randrange(w),r.randrange(h),r.choice((5,7,10)); col=r.choice(('a9bdd6','c6d6e8','8ea3c0'))
        for k in range(n): c.put((x-round(k*170/760))%w,(y+k)%h,col)
    return c
def bolt(seed):
    r=random.Random(seed); c=C(70,150)
    def branch(x,y,end,w,drift):
        while y<end:
            nx=max(4,min(65,x+r.uniform(-9,9)+drift)); ny=min(end,y+r.uniform(7,14)); n=int((ny-y)*3)
            for k in range(n+1):
                X=x+(nx-x)*k/n; Y=y+(ny-y)*k/n; c.rect(round(X)-w//2,round(Y),w,1,'fffbe6' if w>1 else 'd8dcff')
            x,y=nx,ny
            if w>1 and r.random()<.35: branch(x,y,min(end,y+r.uniform(22,45)),1,r.choice((-5,5)))
    branch(35,0,148,3,0); c.outline('b3b8f0'); return c
def sun_rays():
    c=C(220,220)
    for y in range(220):
        for x in range(220):
            dx,dy=x-109.5,y-109.5; d=math.hypot(dx,dy); a=(math.atan2(dy,dx)/(2*math.pi)*12)%1
            if 30<d<108 and abs(a-.5)<.17 and (d-30)/78*16<B[y%4][x%4]+1: c.put(x,y,'fff3cf')
    return c
def rainbow():
    c=C(330,170)
    for y in range(170):
        for x in range(330):
            d=math.hypot(x-164.5,(y-166)); k=int((162-d)/5)
            if 0<=k<7 and d<=162: c.put(x,y,('e88f86','f0b183','f5dd92','a9d79a','8fcfd0','93abdc','b59ad6')[k])
    return c
