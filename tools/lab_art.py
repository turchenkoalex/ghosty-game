"""Графика третьего уровня: подвал и лаборатория, роботы, пленники, пульт. Лицом вправо, свет слева сверху."""
import math,random
from art import C,B
from characters import shade,disc
from city_art import part,box,line,haze

WALL_W=856; FLOOR=196                                # пол начинается с этой строки
# ---- дальний зал за арками и окнами: приглушённый, с баками
def far_hall(w=1280):
    r=random.Random(31); c=C(w,240,True); pal=['54405a','5e4763','694f6a','765a70','856778']
    for y in range(240):
        for x in range(w):
            t=min(3.99,y/240*4); i=int(t); c.put(x,y,pal[i+((t-i)*16>B[y%4][x%4]+.5)])
    x=20
    while x<w-60:
        k=r.randrange(4); n=r.randint(34,52); h=r.randint(80,130)
        if k==0:                                     # бак со светящейся жидкостью
            y=214-h; col,hi=r.choice((('c98a86','e5b0a0'),('c9a070','e6c795'),('a583ab','c7a7c8')))
            c.rect(x,y,n,h,'4a3850'); c.rect(x+3,y+10,n-6,h-20,col); c.rect(x+5,y+12,4,h-24,hi); c.rect(x-2,y,n+4,8,'8a6c7c'); c.rect(x-2,214-10,n+4,12,'8a6c7c'); c.rect(x-2,y,n+4,2,'a58696')
            for _ in range(9): c.ell(x+r.randint(12,n-7),y+r.randint(16,h-14),1.5,1.5,hi)
        elif k==1:                                   # шкафы с лампочками
            y=214-h; c.rect(x,y,n,h,'66506c'); c.rect(x,y,3,h,'806685'); c.rect(x+n-5,y,5,h,'54405a')
            for j in range(y+8,206,9):
                c.rect(x+6,j,n-14,1,'4a3850')
                for i in range(x+8,x+n-9,5):
                    if r.random()<.5: c.rect(i,j+3,2,2,r.choice(('f3c98a','e59a86','a9c7b4')))
        elif k==2:                                   # колонна
            c.rect(x,0,16,240,'6d5470'); c.rect(x,0,4,240,'866a86'); c.rect(x+12,0,4,240,'5a4560'); c.rect(x-3,20,22,6,'866a86')
        else:                                        # труба с вентилем
            c.rect(x+8,0,9,240,'7a5f78'); c.rect(x+8,0,3,240,'957892')
            for j in(60,120,180): c.rect(x+6,j,13,5,'957892')
            for p in disc(x+12,98,9)-disc(x+12,98,6): c.put(*p,'c98a72')
            c.rect(x+4,98,17,1,'c98a72'); c.rect(x+12,90,1,17,'c98a72')
        x+=n+r.randint(26,60)
    for y0 in(26,40): c.rect(0,y0,w,6,'7a5f78'); c.rect(0,y0,w,2,'957892')
    return c

def basement(seed):
    """Кирпичная стена с арками, прозрачными насквозь"""
    r=random.Random(seed); w=WALL_W; c=C(w,240); m,l,d,s='9c7672','b18a80','866266','74545c'
    c.rect(0,0,w,240,m)
    for y in range(0,FLOOR,8):
        c.rect(0,y,w,1,s)
        for x in range(8*(y//8%2),w,16):
            c.rect(x,y,1,8,s); k=r.random()
            if k<.3: c.rect(x+1,y+1,15,7,l if k<.15 else d)
            c.rect(x+1,y+1,14,1,l)
    for y in range(120,FLOOR):                       # низ стены сырой и темнее
        for x in range(w):
            if c.p[y][x] and (y-120)/90*16>B[y%4][x%4]+2: c.put(x,y,'7f5d62')
    for cx in(130,410,700):                          # арки
        W=66
        for y in range(52,FLOOR):
            for x in range(cx-W-8,cx+W+9):
                a=((x-cx)/W)**2+((min(y,104)-104)/50)**2; b=((x-cx)/(W+8))**2+((min(y,104)-104)/58)**2
                if a<=1: c.p[y][x]=None
                elif b<=1: c.put(x,y,'c9a08c' if (int(math.atan2(y-104,x-cx)*9) if y<104 else y//9)%2 else 'b58c7e')
                elif b<=1.04: c.put(x,y,s)
    c.rect(0,0,w,10,'5a4450'); c.rect(0,10,w,2,'463540')
    for y,h,a,b in((14,8,'b8806a','d6a088'),(25,5,'7f8f93','a3b1ae')):  # трубы
        c.rect(0,y,w,h,a); c.rect(0,y,w,2,b); c.rect(0,y+h,w,1,'5a4450')
        for x in range(60+y*5,w,170): c.rect(x,y-1,6,h+2,b); c.rect(x+6,y-1,1,h+2,'5a4450')
    for x in(270,556,20):                            # лампа и пятно света
        c.rect(x,31,1,18,'463540'); c.rect(x-7,49,15,4,'5f7d78'); c.rect(x-4,46,9,3,'5f7d78'); c.rect(x-4,53,9,3,'fff0c0')
        for y in range(56,150):
            for q in range(-int((y-56)*.42)-5,int((y-56)*.42)+6):
                if 0<=x+q<w and c.p[y][x+q] and (150-y)/94*7>B[y%4][(x+q)%4]: 
                    v=c.p[y][x+q]; c.p[y][x+q]=tuple(min(255,int(a+(b-a)*.3)) for a,b in zip(v,(255,226,170)))
    floor(c,r,'8a727a','a08890','75606a'); return c
def floor(c,r,m,l,d):
    w=c.w; c.rect(0,FLOOR,w,44,m); c.rect(0,FLOOR,w,2,l)
    for y,s in((206,0),(220,26),(236,8)):
        c.rect(0,y,w,1,d)
        for x in range(s,w,54): c.rect(x,y+1,1,14,d)
    for _ in range(260): c.rect(r.randrange(w-2),r.randrange(FLOOR+3,239),2,1,r.choice((l,d)))
def lab_wall(seed):
    """Светлые панели с большими окнами в зал"""
    r=random.Random(seed); w=WALL_W; c=C(w,240); m,l,d,t='e0cdc6','f0e2d8','cbb3b2','a78ba0'
    c.rect(0,0,w,240,m)
    for x in range(0,w,107): c.rect(x,0,2,FLOOR,d); c.rect(x+2,0,2,FLOOR,l)
    for y in(48,148): c.rect(0,y,w,1,d); c.rect(0,y+1,w,1,l)
    for cx,W in((140,84),(428,70),(716,84)):         # окна
        c.rect(cx-W-5,60,2*W+10,82,t); c.rect(cx-W-5,60,2*W+10,2,'c4acbc'); c.rect(cx-W-3,140,2*W+6,3,'c4acbc')
        for y in range(65,137):
            for x in range(cx-W,cx+W): c.p[y][x]=None
        for x in(cx-W//3,cx+W//3): c.rect(x-1,65,3,72,t)
        for k in(0,7):                               # блик на стекле
            for y in range(65,137): c.put(cx-W+30+k-(y-65)//3,y,'b79cae')
    c.rect(0,156,w,10,'d99a86'); c.rect(0,156,w,2,'ecb8a0'); c.rect(0,164,w,2,'b87c74')   # цветная полоса
    c.rect(0,186,w,10,t); c.rect(0,186,w,1,'c4acbc')
    c.rect(0,0,w,14,'b79fae'); c.rect(0,14,w,2,'8f7590')
    for x in range(54,w,214):                        # световые панели
        c.rect(x,14,92,5,'8f7590'); c.rect(x+3,16,86,4,'fff8e2')
        for y in range(20,56):
            for q in range(x-4-(y-20)//3,x+97+(y-20)//3):
                if 0<=q<w and c.p[y][q] and (56-y)/36*11>B[y%4][q%4]: c.put(q,y,'f6eadb')
    for x in(286,576):                               # вентиляция
        c.rect(x-14,28,28,14,t)
        for k in range(4): c.rect(x-12,30+k*3,24,1,'7d6480')
    floor(c,r,'c4adb0','dccac8','ab9299'); return c
def gate():
    """Проём между подвалом и лабораторией, 96x240"""
    c=C(96,240); c.rect(4,0,88,FLOOR+2,'7d6878'); c.rect(4,0,6,FLOOR+2,'9c8696'); c.rect(84,0,8,FLOOR+2,'655262')
    for y in range(0,FLOOR,12):
        for x in range(12): c.rect(4+x,y+(x%12)//2,1,6,'e0a85e'); c.rect(80+x,y+(x%12)//2,1,6,'e0a85e')
    for y in range(44,FLOOR+2):
        for x in range(20,76):
            if y>52 or 20+(52-y)<x<75-(52-y): c.p[y][x]=None
    c.rect(28,16,40,18,'4a3850'); c.rect(30,18,36,14,'fff0c0')
    for k in range(3):                               # стрелки к выходу
        for j in range(5): c.rect(34+k*10+(j if j<3 else 4-j),20+j*2,3,2,'c9705e')
    return c

# ---- клетка 120x104: нутро, решётка отдельно; стоит на полу
def cell():
    c=C(120,104); c.rect(2,2,116,101,'8d7486'); c.rect(2,2,116,3,'ab92a2'); c.rect(2,2,3,101,'ab92a2'); c.rect(113,2,5,101,'6f586c')
    for y in range(12,99):
        for x in range(9,111):
            t=y/104*2.4; i=int(t); c.put(x,y,('4a3a52','564460','62506c','6d5a74')[i+((t-i)*16>B[y%4][x%4]+.5)])
    c.rect(9,95,102,4,'7f6a80')
    c.rect(16,18,24,17,'392c40'); c.rect(18,20,20,13,'f0b58e')    # монитор с кривой
    for k in range(18): c.put(19+k,26+(0,0,-3,4,0,0)[k%6],'9c4a4a')
    c.rect(84,16,18,30,'7f98a0'); c.rect(84,16,4,30,'a3b8b8'); c.rect(88,24,10,14,'e8a08c'); c.rect(88,29,10,9,'c9706a')
    for y in range(46,95): c.put(92+round(2*math.sin(y*.3)),y,'c9706a')
    c.outline('43333f'); return c
def bars():
    c=C(108,92)
    for x in(3,20,37,68,85,102): c.rect(x,0,3,92,'9aa3ae'); c.rect(x,0,1,92,'ccd2d6'); c.rect(x+2,0,1,92,'6c7480')   # в середине просвет: видно лицо
    for y in(6,82): c.rect(0,y,108,5,'868f9b'); c.rect(0,y,108,1,'ccd2d6')
    c.outline('43333f'); return c

# ---- пленники 48x52: Кind — под опытами, KindFree — свободный и весёлый
PR={'Sunny':('d9a045','f3c767','fde6a0','6b4420'),'Rose':('cf7f98','eba5b4','fbd0d6','6b3047'),'Lilac':('9a83c4','bda9e0','ded0f5','453566'),'Peach':('d98a68','f2ae8a','fcd4b6','6e3a2c')}
def prisoner(kind,i,free=False):
    c=C(48,52); q=PR[kind]; ph=2*math.pi*i/8; X=24; Y=22; b=round(math.sin(ph)*1.2); Y+=b; s=set(disc(X,Y,12.5,12)); D=q[3]
    for y in range(Y,48):
        t=(y-Y)/26
        for x in range(48):
            if abs(x-X-2*t*math.sin(ph+t*3))<=12.5-2.5*t and y<=43+3*math.sin(x*.8+ph): s.add((x,y))
    shade(c,s,q[:3],X-5,Y-5,7); c.outline(D); c.rect(X-7,Y-8,3,1,'ffffff')
    for sg in(-1,1):
        hy=Y+(4 if free and i%4<2 else 8 if free else 13); part(c,disc(X+sg*13,hy,3),q[:3],D)
        x=X+2+sg*5
        if free: c.rect(x-1,Y-2,3,1,D); c.put(x-2,Y-1,D); c.put(x+2,Y-1,D)        # весёлые дужки
        elif i==5: c.rect(x-1,Y,3,1,D)
        else: c.rect(x-1,Y-2,3,5,D); c.rect(x,Y-2,1,2,'ffffff'); c.put(x+sg*2,Y-5,D); c.put(x+sg,Y-6,D)
        c.rect(X+2+sg*9-1,Y+4,2,1,'f08a86')
    if free:
        for p in disc(X+2,Y+5,3.6,3.4):
            if p[1]>=Y+5: c.put(*p,D if p[1]<Y+7 else 'f08a86')
        return c
    c.rect(X,Y+7,5,1,D); c.put(X-1,Y+8,D); c.put(X+5,Y+8,D)
    if kind=='Sunny':                                # электроды и искры
        c.rect(X-9,Y-11,18,3,'7d8790'); c.rect(X-9,Y-11,18,1,'b4bcc0')
        for sg in(-1,1): c.rect(X+sg*8-1,Y-17,2,7,'7d8790'); c.rect(X+sg*8-2,Y-19,4,3,'e0604e')
        if i%3==0:
            for k in range(-6,7): c.put(X+k,Y-18+(k%3)-1,'fff6b0')
    if kind=='Rose':                                 # градусник и шапочка с проводами
        for p in disc(X,Y-8,11,6):
            if p[1]<Y-7: c.put(*p,'dfe5e6' if p[0]<X+4 else 'b4bcc0')
        for k in(-6,0,6): c.rect(X+k,Y-17,1,5,'7d8790'); c.rect(X+k-1,Y-19,3,3,('e0604e','f3c767')[(i+k//6)%2])
        for p in line(X+5,Y+7,X+14,Y+3,1): c.put(*p,'fff6e4')
        c.rect(X+13,Y+2,2,2,'e0604e')
    if kind=='Lilac':                                # пузырящаяся колба на голове
        for p in disc(X,Y-13,7,6): c.put(*p,'cfe0e2')
        for p in disc(X,Y-11,6,4): c.put(*p,'f0a6b8')
        c.rect(X-2,Y-21,4,4,'cfe0e2'); c.rect(X-3,Y-22,6,1,'7d8790')
        for k in range(3): c.put(X-3+k*3,Y-11-(i+k*2)%4,'ffffff')
    if kind=='Peach':                                # пластырь и датчики
        for k in range(5): c.rect(X-9+k,Y-8+k,3,1,'fff0dc'); c.rect(X-6+k,Y-7-k,2,1,'fff0dc') if k<4 else None
        for x,y in((X-7,Y+13),(X+6,Y+15)): c.rect(x-1,y-1,3,3,'e0604e'); c.rect(x-1,y+2,1,9,'7d8790')
    return c

# ---- роботы 60x60. Рабочие и в атаке
RM=('7a8492','a3adb8','cfd6da'); RO='3a3543'; OR=('b86a4c','dc8c62','f2b48a')
ROBOTS=('Drone','Catcher','Claw','Zapper')
def robot(kind,i,act=False):
    c=C(60,60); X=30; eye='ff6a50' if act else 'ffd27a'; ph=2*math.pi*i/4
    def lens(x,y,r):
        for p in disc(x,y,r+1.6): c.put(*p,RO)
        for p in disc(x,y,r): c.put(*p,eye)
        for p in disc(x+.8,y,r*.42): c.put(*p,RO)
        c.rect(int(x-r*.5),int(y-r*.6),2,1,'ffffff')
    if kind=='Drone':
        b=round(math.sin(ph)); Y=22+b
        for sg in(-1,1):
            part(c,line(X+sg*9,Y-6,X+sg*19,Y-12,1.6),RM,RO); w=9 if i%2 else 5; c.rect(X+sg*19-w,Y-16,2*w+1,2,'e6ebec'); c.rect(X+sg*19-1,Y-17,3,4,RO)
        part(c,disc(X,Y,14,10),RM,RO); part(c,{p for p in disc(X,Y,14,10) if p[1]>=Y+4},OR,RO); lens(X+4,Y-1,4.4)
        o=9 if act else 5                            # клешня
        c.rect(X-1,Y+11,3,7,RO)
        for sg in(-1,1): part(c,line(X,Y+18,X+sg*o,Y+22,1.6)|line(X+sg*o,Y+22,X+sg*(o-(1 if act else 4)),Y+31,1.6),OR,RO)
    if kind=='Catcher':
        for x in(16,30,44): part(c,disc(x,53,5.6),('4d4856','665f6e','857d8a'),RO); c.rect(x-1+(i%2),52,2,2,'cfd6da')
        part(c,box(11,43,39,7),OR,RO); part(c,box(16,22,28,22),RM,RO,9); part(c,box(19,8,22,13),RM,RO,6); lens(34,14,4)
        c.rect(24,2,2,6,RO); c.rect(23,0 if i%2 else 1,4,3,'ff6a50'); c.rect(20,37,20,2,'7a8492')
        for k in range(3): c.rect(21+k*4,27,3,3,('e59a86','f3c98a','a9c7b4')[(k+i)%3])
        dy=-4 if act else 0; part(c,line(38,32,47,30+dy,3),RM,RO); part(c,box(46,24+dy,8,12),OR,RO); c.rect(54,23+dy,3,14,RO)
        for k in range(4): c.rect(48,26+dy+k*3,5,1,'fff0dc')
    if kind=='Claw':                                 # висит на тросе, трос рисуется отдельно
        part(c,box(20,2,20,14),RM,RO,6); lens(30,9,3.4); c.rect(20,16,20,3,'e0a85e')
        for x in range(20,40,6): c.rect(x,16,3,3,RO)
        o=(19 if act else 13)
        for sg in(-1,1): part(c,line(X+sg*6,20,X+sg*o,31,2.4)|line(X+sg*o,31,X+sg*(o-(3 if act else 7)),46,2),OR,RO); part(c,disc(X+sg*o,31,2.6),RM,RO)
        part(c,line(X,20,X,34,2)|disc(X,36,3),RM,RO)
    if kind=='Zapper':
        if act:
            for k in range(9):                       # разряды по кругу
                a=k*2*math.pi/9+i*.5; x,y=X+14*math.cos(a),X+14*math.sin(a)
                for q in range(4):
                    r=14+q*4; e=a+((-1)**(q+k+i))*.16; nx,ny=X+(r+4)*math.cos(e),X+(r+4)*math.sin(e)
                    for p in line(x,y,nx,ny,.7): c.put(*p,'fff6b0' if q<2 else 'f3c767')
                    x,y=nx,ny
        for a in range(4): part(c,disc(X+12*math.cos(a*math.pi/2+i*.39),X+12*math.sin(a*math.pi/2+i*.39),3.4),OR,RO)
        part(c,disc(X,X,11.5),RM,RO); lens(X+2,X,5)
    return c
def cable():
    c=C(4,8); c.rect(0,0,4,8,'3a3543'); c.rect(1,0,1,8,'857d8a'); return c
def net(i):
    c=C(36,36); r=(9,13,16,16)[i]
    for y in range(36):
        for x in range(36):
            d=math.hypot(x-17.5,y-17.5)
            if d<=r and ((x+y)%6==0 or (x-y)%6==0): c.put(x,y,'f6ead6')
            elif abs(d-r)<.8: c.put(x,y,'cdb79e')
    for a in range(6): c.rect(17+r*math.cos(a*1.047),17+r*math.sin(a*1.047),3,3,'8a6a5a')
    return c

# ---- предметы, стоят на нижнем крае
def crates():
    c=C(60,50); O='5a3c3a'
    for x,y,s in((3,22,27),(31,22,27),(15,2,20)):
        c.rect(x,y,s,s-(0 if s>20 else 0),'b98a66'); c.rect(x,y,s,2,'dcb088'); c.rect(x,y,2,s,'dcb088'); c.rect(x+s-3,y,3,s,'94684f'); c.rect(x,y+s-3,s,3,'94684f')
        for k in range(s-6): c.rect(x+3+k,y+3+k,2,1,'94684f')
        for a,b,w,h in((x-1,y-1,s+2,1),(x-1,y+s,s+2,1),(x-1,y,1,s),(x+s,y,1,s)): c.rect(a,b,w,h,O)
    return c
def barrel():
    c=C(34,42); O='4a3a44'; c.rect(4,3,26,37,'c98a5e'); c.rect(4,3,6,37,'e6b080'); c.rect(23,3,7,37,'a16a4e')
    for y in(3,14,26,37): c.rect(3,y,28,3,'8f5f4c')
    for p in disc(16,21,5.4): c.put(*p,'fbe3a6')
    for a in range(3): part(c,disc(16+3*math.cos(a*2.09-1.57),21+3*math.sin(a*2.09-1.57),1.5),(O,O,O),O)
    c.outline(O); return c
def desk():
    c=C(96,56); O='5a4654'; c.rect(3,30,90,5,'f2e6da'); c.rect(3,34,90,2,'b59fa8'); c.rect(8,36,5,19,'a78ba0'); c.rect(83,36,5,19,'a78ba0'); c.rect(56,36,27,14,'c4acbc'); c.rect(60,42,18,1,O)
    for x,col,h in((12,'e59a86',14),(27,'f3c98a',18),(42,'bda9e0',13)):  # колбы
        for j in range(h): w=2 if j<h*.45 else int(2+(j-h*.45)*.8); c.rect(x+6-w,30-h+j,2*w,1,'dfeaea' if j<h*.6 else col)
        c.rect(x+3,29-h,6,1,O)
    c.rect(60,8,26,18,O); c.rect(62,10,22,14,'f0b58e'); c.rect(71,26,5,4,O)
    for k in range(20): c.put(63+k,17+round(3*math.sin(k*.8)),'9c4a4a')
    c.outline(O); return c
def rack():
    c=C(46,92); O='4a3a50'; r=random.Random(8); c.rect(3,3,40,87,'8a7590'); c.rect(3,3,4,87,'ab96ae'); c.rect(37,3,6,87,'6f5b76')
    for y in range(8,82,12):
        c.rect(8,y,28,9,'4f3f58')
        for x in range(10,34,5): c.rect(x,y+3,3,2,r.choice(('f3c98a','e59a86','a9c7b4','6f5b76')))
    c.outline(O); return c
def coil():
    c=C(50,92); O='4a3a44'; c.rect(12,78,26,12,'8a7590'); c.rect(12,78,26,2,'ab96ae')
    for y in range(28,78,5): c.rect(18,y,14,3,'dc8c62'); c.rect(18,y,4,3,'f2b48a'); c.rect(20,y+3,10,2,'94684f')
    part(c,disc(25,18,13,9),RM,O)
    for a,b in(((25,8),(12,2)),((36,14),(46,6))):
        for p in line(*a,*b,.6): c.put(*p,'fff0a8')
    c.outline(O); return c
JO='5a4654'
def jar_case():
    c=C(76,100); c.rect(6,84,64,14,'8a7590'); c.rect(6,84,64,2,'ab96ae'); c.rect(12,89,8,4,'ff6a50'); c.rect(6,2,64,8,'8a7590'); c.rect(6,2,64,2,'ab96ae'); return c
def broken_jar():
    """Банка, из которой сбежал призрак"""
    c=jar_case()
    for y in range(10,84):
        a=30+8*math.sin(y*.55)+5*math.sin(y*1.3)
        for x in range(9,67):
            edge=min(x-9,66-x)
            if abs(x-40)>a*.8 or y>74-abs(x-40)*.2: c.put(x,y,'cfe0e2') if edge<2 or (x+y)%3==0 else None
    for x,y in((30,80),(38,78),(47,81),(56,79)): c.rect(x,y,4,2,'eef6f4')
    c.outline(JO); return c
def jar_glass(cracks):
    """Целая банка, стекло поверх призрака; cracks: сколько раз в него ударили, 0-2"""
    c=jar_case()
    for y in range(10,84):
        for x in(9,10,65,66): c.put(x,y,'cfe0e2')
        if y<74 and y%2: c.put(12,y,'cfe0e2')
    for y in range(16,40): c.rect(16-(y-16)//8,y,2,1,'eef6f4')
    c.rect(13,45,2,5,'eef6f4')
    web=((64,48),((58,40),(60,30)),((55,49),(48,46)),((58,57),(54,66)),((63,38),(61,22)),((62,60),(64,72)))
    def crack(pts):
        for (a,b),(q,r) in zip(pts,pts[1:]):
            for x,y in line(a,b,q,r,.5): c.put(x,y,'ffffff')
    if cracks:
        for arm in web[1:]: crack((web[0],*arm))
        for p in disc(63,48,2.2): c.put(*p,'ffffff')
    if cracks>1:
        crack(((60,30),(52,24),(47,15))); crack(((48,46),(38,50),(30,45),(24,48))); crack(((54,66),(44,72),(40,81))); crack(((58,40),(50,37),(44,30))); crack(((58,57),(49,60),(42,57)))
    c.outline(JO); return c
def jar_fluid(i):
    """Раствор в банке, на сцене полупрозрачный"""
    c=C(76,100); c.rect(11,20,54,64,'7fd0dc'); c.rect(11,20,54,2,'e4fbfa')
    for x,y,r in((20,70,2),(31,52,1.4),(47,76,1.6),(56,36,2),(26,30,1.2),(41,62,1)):
        for p in disc(x+(i%2),24+(y-24-i*2)%56,r): c.put(*p,'e4fbfa')
    return c
def shard(i):
    c=C(12,12); tri=(((1,9),(9,1),(8,10)),((2,2),(10,5),(4,10)),((3,3),(9,6),(5,8)))[i]
    side=lambda p,a,b:(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
    for y in range(12):
        for x in range(12):
            s=[side((x,y),tri[k],tri[(k+1)%3]) for k in range(3)]
            if min(s)>=0 or max(s)<=0: c.put(x,y,'ffffff' if (x+y)%5==0 else 'cfe0e2')
    c.outline('7f9aa4'); return c
def drop(i):
    c=C(12,12)
    for p in disc(6,6,(2.6,1.8,1.3)[i]): c.put(*p,'7fd0dc')
    c.put(5,5,'e4fbfa'); return c

# ---- выход: дверь закрыта и открыта на рассвет, 70x120
def door(open_):
    from city_art import city_sky
    c=C(70,120); O='43333f'; c.rect(2,8,66,111,'8d7486'); c.rect(2,8,4,111,'ab92a2'); c.rect(9,16,52,103,O)
    if open_:
        s=city_sky()
        for y in range(18,119):
            for x in range(11,59): c.p[y][x]=s.p[y+20][x+92]
        c.rect(11,104,48,15,'a89e71'); c.rect(11,104,48,1,'d8c594')
        for p in disc(20,102,7,5)|disc(52,103,8,6): c.put(*p,'858a70') if p[1]<105 and 11<=p[0]<59 else None
    else:
        c.rect(11,18,48,101,'a3adb8'); c.rect(11,18,23,101,'b9c2ca'); c.rect(34,18,2,101,O)
        for y in(40,78):
            for x in range(11,59): c.rect(x,y+(x%8)//2,1,7,'e0a85e' if x//4%2 else O)
        for x in(28,40): c.rect(x,60,3,12,O)
    c.rect(18,0,34,8,'c9705e' if not open_ else '6fae7c'); c.rect(20,2,30,4,'fff0dc')
    for j in range(3): c.rect(40+j,1+j,1,6-2*j,O)
    c.rect(26,3,14,2,O); c.outline(O); return c
def remote(pressed):
    c=C(26,20); O='2c2430'; c.rect(2,8,22,10,'5f5a66'); c.rect(2,8,22,2,'8a8492'); c.rect(20,1,1,7,O); c.rect(19,0,3,2,'f3c98a')
    y=6 if pressed else 3
    for p in disc(10,y+3,6,4):
        if p[1]<9: c.put(*p,'c9382e' if p[0]>8 else 'ff6a50')
    c.rect(5,8,11,1,O); c.rect(18,11,3,2,'6fe07c' if pressed else 'f3c98a'); c.outline(O); return c
def lab_goal():
    """Значок выхода на полоске пути"""
    c=C(20,19); O='43333f'; c.rect(4,2,12,16,'8d7486'); c.rect(6,4,8,14,'fbe3a6'); c.rect(6,13,8,5,'a89e71')
    for p in disc(10,9,2.4): c.put(*p,'fffaea')
    c.outline(O); return c
def lab_card(active):
    c=C(84,52); w,h=basement(1),lab_wall(1); view=C(80,48); f=far_hall()
    for y in range(48):
        for x in range(80):
            q=w if x<40 else h; X=(70+x*3) if x<40 else (x-40)*3+60; view.p[y][x]=q.p[y*5][X] or f.p[y*4+20][x*4]
    k=cell(); b=bars()
    for y in range(26):
        for x in range(30): v=b.p[min(91,y*4)][min(107,x*4)] if x%4==1 else k.p[y*4][x*4]; view.put(25+x,15+y,v or '564460')
    p=prisoner('Rose',0,False)
    for y in range(17):
        for x in range(16):
            v=p.p[y*3][x*3]
            if v and (25+x+7)%4!=2: view.put(32+x,22+y,v)
    edge='fff6e4' if active else '5a4148'; c.rect(1,1,82,50,edge); c.blit(view,2,2)
    for x,y in((1,1),(82,1),(1,50),(82,50)): c.p[y][x]=None
    c.outline('5a4148'); return c if active else haze(c,'8a7080',.3)
