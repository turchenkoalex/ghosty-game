"""Четвёртый уровень: завод, Layout 4. Двор у дома, цеха с воротами, площадка для ракеты. Вызывается из build_level.py."""
import copy,random
from types import SimpleNamespace
from factory_art import *
from city_art import CITIZENS,WORKERS,name_plate
from slots_art import symbol
from moon_art import plasma,empty_ufo,crew_rocket

CHUNKS=11; CHUNK=HALL_W*2       # куски по 1712 px: первый двор у дома, последний стартовая площадка, между ними цеха
W=CHUNKS*CHUNK; VIEW=854; H=480
IN=CHUNK; OUT=W-CHUNK           # вход в цех и выход на площадку
ARENA_X=W-480                   # центр арены директора
CALM_X=ARENA_X-900              # дальше машин нет
HOME=('Kid',500,404)            # брат во дворе
WAY=PARTS[1:]                   # пять деталей по пути, двигатель (первая) у директора
PART_Y=(150,330,110,300,200)
SECTION=(OUT-IN)/len(WAY)
FIRST=2150; GAP=(720,400)       # первая машина, расстояние между ними в начале и в конце
KINDS=((0,('Car','Welder')),(.22,('Tractor','Crane')),(.42,('Roller','Saw')))      # с какой доли пути появляются
MACHINE_Y={'Car':(348,348),'Tractor':(348,348),'Roller':(348,348),'Crane':(250,250),'Saw':(130,250),'Welder':(110,210)}
PATROLS=(('flier',2900,110,(2300,1300)),('walker',3700,320,(2700,1600)))         # пилы-часовые: тег, начало, высота, расстояния
GIFTS=('Mushroom','Coin','Mushroom','Mushroom','Coin','Mushroom')                # что дают рабочие по порядку
COIN_GAP=(640,1000)
FLOOR_Y=FLOOR*2; PROP_Y=412

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; rnd=random.Random(404); T=g.text_inst
    # ---- графика
    works=far_works(); halls=[hall(1),hall(2)]; G=factory_gate(); Y=yard(); props=[press(),gears(),boiler(),crates(),barrel()]
    bots={k+s:([machine(k,i,s!='') for i in range(4)],10) for k in MACHINES for s in('','Act')}
    details={k:([rocket_part(k)],0) for k in PARTS}; gates={'Closed':([shutter(False)],0),'Open':([shutter(True)],0)}
    shots={k:([shot(k,i) for i in range(4)],10) for k in('Spark','Puff')}; shots['Plasma']=([plasma(i) for i in range(4)],10)
    boss={'Idle':([director(i) for i in range(6)],8),'Angry':([director(i,True) for i in range(6)],12)}
    helper={p:([accountant(i,p) for i in range(8)],8) for p in('Count','Toss','Lunch')}
    ships={'Ufo':([ufo(i) for i in range(4)],7),'Kid':([ufo(i,True) for i in range(4)],7),'Empty':([empty_ufo(i) for i in range(4)],7),'Wreck':([empty_ufo(i,True) for i in range(4)],5)}
    rockets=[C(84,150)]+[rocket(n) for n in range(1,8)]+[crew_rocket()]; rockets[0].put(42,140,O); fires=[flame(i) for i in range(4)]; buttons=[ignite(i) for i in range(2)]
    space_=space(); star_=star(); worlds={k:([planet(k)],0) for k in('Earth','EarthNight','Moon')}; plate=part_plate()
    plain=lambda f,speed=0:{'Default':(f,speed)}; mid=(.5,.5); foot=(.5,1)
    for n,a,o in(('Works',plain([works]),mid),('Hall',plain(halls),mid),('FactoryGate',plain([G]),mid),('Yard',plain([Y]),mid),('FactoryProp',plain(props),foot),('Machine',bots,mid),('Part',details,mid),('Halo',plain([halo(i) for i in range(4)],6),mid),
        ('Shutter',gates,foot),('Shot',shots,mid),('Director',boss,mid),('Accountant',helper,mid),('Ufo',ships,mid),('UfoBeam',plain([ufo_beam(i) for i in range(4)],10),(.5,0)),('Present',plain([present()]),mid),('Rocket',plain(rockets),mid),('Flame',plain(fires,14),(.5,0)),
        ('Smoke',plain([smoke(i) for i in range(3)]),mid),('Ignite',plain(buttons),mid),('Space',plain([space_]),mid),('Star',plain([star_]),mid),('Planet',worlds,mid),('PartPlate',plain([plate]),mid),('Snack',plain([symbol('Mushroom')]),mid)): g.object_type(n,a,o)

    # ---- двор, цеха, площадка
    base=[inst('Field',CHUNK/2,H/2,g.F[0])]+[inst('Hall',CHUNK*(i+.5),H/2,halls[0],frame=(i-1)//2%2) for i in range(1,CHUNKS-1)]+[inst('Yard',W-CHUNK/2,H/2,Y)]+[inst('FactoryGate',x,H/2,G) for x in(IN,OUT)]
    home=[inst('House',170,436,g.HS,origin=foot),inst('Family',HOME[1],HOME[2],g.kin['Kid'][0],anim='Kid',locked=False)]
    trees=[inst('Tree',x,384,g.trees[t],frame=t,origin=foot) for x,t in((760,1),(900,7),(1080,4),(1240,9),(1420,2))]

    # ---- детали и ворота: ворота открывает деталь из того же участка
    doors=[]; details_at=[]; Q=[]
    for i,k in enumerate(WAY):
        x=round(IN+SECTION*(i+1)-190); px=x-rnd.randint(420,640); doors.append(x); details_at.append(px)
        Q+=[inst('Shutter',x,FLOOR_Y+16,gates['Closed'][0][0],anim='Closed',origin=foot),inst('Halo',px,PART_Y[i],C(64,64)),{**inst('Part',px,PART_Y[i],C(40,40),anim=k,locked=False),'tags':'world'}]
    Q+=[inst('Halo',-900,-300,C(64,64),visible=False),{**inst('Part',-900,-300,C(40,40),anim='Engine',visible=False,locked=False),'tags':'world engine'}]

    # ---- рабочие: у начала каждого участка, подальше от ворот
    Z=[]; kinds=list(WORKERS); at=[IN+600+i*(OUT-IN-900)/(len(GIFTS)-1) for i in range(len(GIFTS))]
    for i,x in enumerate(at):
        x=round(max(range(int(x)-300,int(x)+301,20),key=lambda v:min(abs(v-d) for d in doors+details_at))); at[i]=x; k=kinds[i%len(kinds)]
        Z+=[inst('Citizen',x,PROP_Y-62,C(44,64),anim=k,locked=False),inst('Gift',x+32,PROP_Y-76,C(18,18),anim=GIFTS[i],locked=False)]

    # ---- предметы
    P=[]; x=IN+260; prev=0
    while x<OUT-200:
        k=rnd.choice([q for q in range(len(props)) if q!=prev]); prev=k
        if min(abs(x-d) for d in at)>150 and min(abs(x-d) for d in doors)>140: P.append(inst('FactoryProp',x,PROP_Y,props[k],frame=k,origin=foot))
        x+=rnd.randint(240,430)

    # ---- машины: вид, который дольше всех не встречался; кран только под потолком
    E=[]; ropes=[]; seen=[]; x=FIRST
    ago=lambda k:seen[::-1].index(k) if k in seen else 99
    while x<CALM_X:
        pool=[k for q,ks in KINDS if x/W>=q+.08*(q==0) for k in ks if k!='Crane' or x<OUT-300]; k=max(rnd.sample(pool,max(1,len(pool)-1)),key=ago); seen.append(k)
        E.append(inst('Machine',round(x),rnd.randint(*MACHINE_Y[k]),C(72,72),anim=k,locked=False))
        if k=='Crane': ropes.append(inst('Cable',round(x),58,C(4,8),origin=(.5,0),locked=False))
        x+=GAP[0]+(GAP[1]-GAP[0])*x/W+rnd.randint(-70,70)
    for tag,x,y,gap in PATROLS:
        while x<CALM_X:
            i=inst('Machine',round(x),y,C(72,72),anim='Saw',locked=False); i['tags']=tag; E.append(i); x+=gap[0]+(gap[1]-gap[0])*x/W+rnd.randint(-120,120)
    M=g.loose_coins(rnd,1000,ARENA_X-560,COIN_GAP)

    # ---- слои
    away=lambda n,c,tag='',**k:{**inst(n,-900,-300,c,visible=False,**k),'tags':tag}; big=lambda *n:C(*n)
    ghost=copy.deepcopy(g.ghost); q=inst('Ghost',0,0,g.SIGN); ghost.update(uid=q['uid'],sid=q['sid'],world={**ghost['world'],'x':340,'y':330})
    play=[away('Beam',g.beams[0],origin=(0,.5)),*g.dressed(ghost),away('BeamGlow',g.glows[0]),away('Spark',g.K),away('Trash',big(20,20),anim='Nut'),away('Shot',big(28,28),anim='Spark')]
    arena=[away('Smoke',big(36,36)),away('Flame',fires[0],'pad',origin=(.5,0)),away('Rocket',rockets[1],'pad'),away('UfoBeam',big(96,120),origin=(.5,0)),away('Present',big(28,28)),away('Ufo',big(130,76),'scene',anim='Ufo'),
        inst('Director',ARENA_X+230,200,big(180,160),anim='Idle',locked=False),inst('Accountant',ARENA_X+70,130,big(84,84),anim='Count',locked=False),away('DropSign',g.SIGN),away('Snack',C(32,32))]
    flight=[away('Space',space_)]+[away('Star',star_) for _ in range(26)]+[away('Planet',big(180,180),'earth',anim='Earth'),away('Planet',big(120,120),'moon',anim='Moon'),away('Ufo',big(130,76),'flight',anim='Kid'),away('Flame',fires[0],'flight',origin=(.5,0)),away('Rocket',rockets[7],'flight',frame=7)]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    dim=inst('Dim',VIEW/2,H/2,g.DM); dim['world'].update(width=VIEW,height=H)
    icons=[]
    for i,k in enumerate(PARTS):
        q={**inst('Part',41+46*i,78,C(40,40),anim=k),'tags':'icon'}; q['world'].update(width=40,height=40); icons.append(q)
    hud=[inst('Life',34+i*42,34,g.L) for i in range(4)]+[inst('CoinPlate',185,34,g.CP),inst('CoinIcon',164,34,C(18,18)),T('CoinText',214,34,60,34,26,'fff6e4','0',align='left'),inst('PathBar',656,34,g.PB),inst('PathFill',516,34,g.PF,origin=(0,.5)),inst('PathHome',812,28,C(20,19),anim='Factory'),inst('PathGhost',516,28,g.PG),
        inst('PartPlate',156,78,plate),*icons,T('Toast',656,72,300,36,20,'fff6e4','Путь сохранён'),inst('NamePlate',VIEW/2,128,name_plate()),T('TitleName',VIEW/2,112,600,90,66,'a3563f','Завод'),T('TitleSub',VIEW/2,162,600,44,26,'5a4148','Уровень 4'),
        inst('Ignite',VIEW/2,420,buttons[0],visible=False),T('KeyLabel',VIEW/2,416,250,50,28,'fff6e4','E — ЗАЖИГАНИЕ'),
        dim,T('EndTitle',VIEW/2,190,700,100,68,'ffe9b8','Луна!'),T('EndText',VIEW/2,270,700,80,25,'fff6e4','')]+g.pause_ui()
    clouds=[]; x=60
    while x<VIEW+.1*(W-VIEW)+100: f=rnd.randrange(3); clouds.append(inst('Cloud',x,rnd.randint(24,70)*2,g.clouds[f],frame=f,locked=False)); x+=rnd.randint(200,360)
    tile=lambda n,c,p:g.tiles(n,c,p,width=W); main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=play)
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'}); layout.update(name='Layout 4',sid=g.sid(),width=W,height=H)
    layout['layers']=[tile('Sky',g.S,0),g.layer('Clouds',.1,clouds),tile('Hills',g.HI,.2),tile('Works',works,.4),g.layer('Ground',1,base),g.layer('Props',1,trees+P),g.layer('Residents',1,home+Z),g.layer('Coins',1,M),g.layer('Machines',1,ropes+E),g.layer('Parts',1,Q),g.layer('Boss',1,arena),g.layer('Flight',1,flight),main,g.layer('Talk',1,talk),g.layer('HUD',0,hud)]
    g.save('layouts/Layout 4.json',layout)
    print(f'завод {W}x{H}, машин {len(E)}, рабочих {len(GIFTS)}, монеток {len(M)}, ворота {doors}')
    return ['Snack','Machine','Shot','Part','Halo','Shutter','Director','Accountant','Ufo','UfoBeam','Present','Rocket','Flame','Smoke','Ignite','PartPlate','Star','Planet','Space','FactoryProp','FactoryGate','Hall','Yard','Works']
