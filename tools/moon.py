"""Пятый уровень: Луна, Layout 5. Место посадки, кратеры с инопланетянами, силовые поля, арена у тарелки. Вызывается из build_level.py."""
import copy,random
from types import SimpleNamespace
from moon_art import *
from city_art import name_plate

CHUNKS=11; CHUNK=FIELD_W*2; W=CHUNKS*CHUNK; VIEW=854; H=480
ARENA_X=W-480                   # центр арены босса
CALM_X=ARENA_X-900              # дальше инопланетян нет
START=(340,330); ROCKET=(190,252)
FIRST=1500; GAP=(630,350)       # первый инопланетянин, расстояние между ними в начале и в конце
KINDS=((0,('Hopper','Saucer')),(.2,('Blaster','Worm')),(.42,('Jelly',)))           # с какой доли пути появляются
ALIEN_Y={'Hopper':(348,348),'Blaster':(348,348),'Saucer':(90,150),'Jelly':(130,290)}
PATROLS=(('flier',2700,110,(2200,1250)),('walker',3600,320,(2600,1500)))           # тарелки-часовые: тег, начало, высота, расстояния
FIELDS=((.25,392,0),(.51,250,-70),(.76,392,60))                                    # поля: доля пути, высота низа генератора, сдвиг генератора
GEN_BACK=330                    # генератор стоит перед полем
GIFTS=('Mushroom','Coin','Mushroom','Mushroom','Coin','Mushroom')                  # что дают зверушки по порядку
COIN_GAP=(640,1000)
PROP_Y=412

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; rnd=random.Random(505); T=g.text_inst
    # ---- графика
    far=far_moon(); base=moon_base(); lands=[moon_field(3),moon_field(8)]; props=[rock(),crystals(),beacon(),pod()]; M_=mound()
    foes={k+s:([alien(k,i,s!='') for i in range(4)],8) for k in ALIENS for s in('','Act')}; worms={'Worm':([worm(i) for i in range(4)],6),'WormAct':([worm(i,True) for i in range(4)],9)}
    crew={k+p:([invader(k,i,p) for i in range(4)],7) for k in('Bip','Bup') for p in('','Act','Sad')}
    pulses=[pulse(i) for i in range(4)]; walls=[barrier(i) for i in range(4)]; caps=[capsule(i) for i in range(4)]
    sun_=sun(); glow=[corona(i) for i in range(4)]
    plain=lambda f,speed=0:{'Default':(f,speed)}; mid=(.5,.5); foot=(.5,1)
    for n,a,o in(('FarMoon',plain([far]),mid),('MoonBase',plain([base]),mid),('MoonField',plain(lands),mid),('MoonProp',plain(props),foot),('Mound',plain([M_]),foot),('Sun',plain([sun_]),mid),('Corona',plain(glow,4),mid),('Alien',foes,mid),('Worm',worms,foot),('Pulse',plain(pulses,12),mid),
        ('Barrier',plain(walls,12),mid),('Generator',{'On':([generator(0,i) for i in range(4)],8),'Off':([generator(1)],0)},foot),('Invader',crew,mid),('Capsule',plain(caps,5),mid)): g.object_type(n,a,o)

    # ---- силовые поля и генераторы
    walls_at=[round(W*q) for q,_,_ in FIELDS]; gens=[]; Q=[]
    for x,(_,y,dx) in zip(walls_at,FIELDS):
        gx=x-GEN_BACK+dx; gens.append(gx)
        if y<PROP_Y-60: Q.append(inst('MoonProp',gx,y+60,props[0],frame=0,origin=foot))      # летающий камень под генератором
        Q+=[inst('Barrier',x,H/2,walls[0],locked=False),inst('Generator',gx,y,C(44,60),anim='On',origin=foot,locked=False)]

    # ---- зверушки: подальше от полей и генераторов
    Z=[]; kinds=list(CRITTERS); at=[1900+i*(CALM_X-2200)/(len(GIFTS)-1) for i in range(len(GIFTS))]
    for i,x in enumerate(at):
        x=round(max(range(int(x)-300,int(x)+301,20),key=lambda v:min(abs(v-d) for d in walls_at+gens))); at[i]=x
        Z+=[inst('Citizen',x,PROP_Y-62,C(44,64),anim=kinds[i%len(kinds)],locked=False),inst('Gift',x+32,PROP_Y-76,C(18,18),anim=GIFTS[i],locked=False)]

    # ---- инопланетяне: вид, который дольше всех не встречался; норы подальше от зверушек и генераторов
    E=[]; N=[]; holes=[]; seen=[]; x=FIRST
    ago=lambda k:seen[::-1].index(k) if k in seen else 99
    while x<CALM_X:
        pool=[k for q,ks in KINDS if x/W>=q+.05*(q==0) for k in ks if k!='Worm' or min(abs(x-d) for d in at+gens+walls_at)>200]; k=max(rnd.sample(pool,max(1,len(pool)-1)),key=ago); seen.append(k)
        if k=='Worm': N.append(inst('Worm',round(x),690,C(48,140),anim='Worm',origin=foot,locked=False)); holes.append(round(x))
        else: E.append(inst('Alien',round(x),rnd.randint(*ALIEN_Y[k]),C(72,72),anim=k,locked=False))
        x+=GAP[0]+(GAP[1]-GAP[0])*x/W+rnd.randint(-70,70)
    for tag,x,y,gap in PATROLS:
        while x<CALM_X:
            i=inst('Alien',round(x),y,C(72,72),anim='Saucer',locked=False); i['tags']=tag; E.append(i); x+=gap[0]+(gap[1]-gap[0])*x/W+rnd.randint(-120,120)

    # ---- предметы
    P=[]; x=620; prev=0
    while x<ARENA_X-520:
        k=rnd.choice([q for q in range(len(props)) if q!=prev]); prev=k
        if min(abs(x-d) for d in at+gens+walls_at+holes)>150: P.append(inst('MoonProp',x,PROP_Y,props[k],frame=k,origin=foot))
        x+=rnd.randint(240,460)
    P+=[inst('Mound',x,PROP_Y,M_,origin=foot) for x in holes]
    M=g.loose_coins(rnd,1000,ARENA_X-560,COIN_GAP)

    # ---- слои
    away=lambda n,c,tag='',**k:{**inst(n,-900,-300,c,visible=False,**k),'tags':tag}; big=lambda *n:C(*n); tagged=lambda i,t:{**i,'tags':t}
    ghost=copy.deepcopy(g.ghost); q=inst('Ghost',0,0,g.SIGN); ghost.update(uid=q['uid'],sid=q['sid'],world={**ghost['world'],'x':START[0],'y':START[1]})
    play=[away('Beam',g.beams[0],origin=(0,.5)),*g.dressed(ghost),away('BeamGlow',g.glows[0]),away('Spark',g.K),away('Heart',g.HT),away('Shot',big(28,28),anim='Plasma')]
    kid=g.kin['Kid'][0]
    boss=[tagged(inst('Ufo',ARENA_X+180,150,big(130,76),anim='Ufo',locked=False),'boss'),away('Smoke',big(36,36)),away('UfoBeam',big(96,120),origin=(.5,0)),
        tagged(inst('Family',ARENA_X+350,342,kid,anim='Kid',locked=False),'arena'),inst('Capsule',ARENA_X+350,338,caps[0],locked=False),tagged(inst('Present',ARENA_X+262,386,big(28,28),locked=False),'arena'),
        away('Invader',big(64,64),'bip',anim='Bip'),away('Invader',big(64,64),'bup',anim='Bup'),away('Snack',big(32,32)),away('Flame',big(40,56),'pad',origin=(.5,0)),tagged(inst('Rocket',*ROCKET,big(84,150),frame=6,locked=False),'pad'),away('Ufo',big(130,76),'scene',anim='Kid')]
    home=[away('Sky',g.S,'home'),away('Hills',g.HI,'home'),away('Field',g.F[0],'home'),*[away('Tree',g.trees[t],'home',frame=t,origin=foot) for t in(1,9,4)],away('House',g.HS,'home',origin=foot)]+[away('Family',g.kin[k][0],'home',anim=k) for k in('Grandpa','Mom','Kid')]+[away('Present',big(28,28),'home'),away('Ufo',big(130,76),'guest',anim='Ufo')]
    flight=[away('Space',big(427,240),'flight')]+[away('Star',big(2,12)) for _ in range(26)]+[away('Planet',big(180,180),'earth',anim='Earth'),away('Planet',big(120,120),'moon',anim='Moon'),*home,away('Flame',big(40,56),'flight',origin=(.5,0)),away('Rocket',big(84,150),'flight',frame=8)]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    dim=inst('Dim',VIEW/2,H/2,g.DM); dim['world'].update(width=VIEW,height=H)
    hud=[inst('Life',34+i*42,34,g.L) for i in range(4)]+[inst('CoinPlate',185,34,g.CP),inst('CoinIcon',164,34,C(18,18)),T('CoinText',214,34,60,34,26,'fff6e4','0',align='left'),inst('PathBar',656,34,g.PB),inst('PathFill',516,34,g.PF,origin=(0,.5)),inst('PathHome',812,28,C(20,19),anim='Moon'),inst('PathGhost',516,28,g.PG),
        T('Toast',656,72,300,36,20,'fff6e4','Путь сохранён'),inst('NamePlate',VIEW/2,128,name_plate()),T('TitleName',VIEW/2,112,600,90,66,'a3563f','Луна'),T('TitleSub',VIEW/2,162,600,44,26,'5a4148','Уровень 5'),
        inst('Ignite',VIEW/2,420,big(150,46),visible=False),T('KeyLabel',VIEW/2,416,250,50,28,'fff6e4','E — ДОМОЙ!'),
        dim,T('EndTitle',VIEW/2,190,760,100,60,'ffe9b8','С днём рождения!'),T('EndText',VIEW/2,270,700,80,25,'fff6e4','')]+g.pause_ui()
    tile=lambda n,c,p,f=1:g.tiles(n,c,p,f,width=W); main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=play)
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'}); layout.update(name='Layout 5',sid=g.sid(),width=W,height=H)
    layout['layers']=[g.layer('Sky',0,[inst('Space',VIEW/2,H/2,big(427,240))]),g.layer('Earth',.02,[inst('Sun',170,140,sun_),inst('Corona',640,170,glow[0]),tagged(inst('Planet',640,170,big(180,180),anim='Earth'),'sky'),tagged(inst('Planet',640,170,big(180,180),anim='EarthNight'),'night')]),tile('FarMoon',far,.2),tile('MoonBase',base,.5),g.layer('Worms',1,N),tile('MoonField',lands[0],1,2),g.layer('Props',1,P),g.layer('Residents',1,Z),g.layer('Coins',1,M),
        g.layer('Aliens',1,[away('Pulse',pulses[0])]+E),g.layer('Fields',1,Q),g.layer('Boss',1,boss),g.layer('Flight',1,flight),main,g.layer('Talk',1,talk),g.layer('HUD',0,hud)]
    g.save('layouts/Layout 5.json',layout)
    print(f'луна {W}x{H}, инопланетян {len(E)+len(N)}, зверушек {len(GIFTS)}, монеток {len(M)}, поля {walls_at}')
    return ['Alien','Worm','Pulse','Invader','Capsule','Barrier','Generator','Mound','MoonProp','MoonField','MoonBase','FarMoon','Sun','Corona']
