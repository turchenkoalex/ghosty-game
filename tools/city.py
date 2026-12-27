"""Второй уровень: расстановка города в Layout 2. Вызывается из build_level.py."""
import copy,random
from types import SimpleNamespace
from city_art import *
from factory_art import scrap                  # гайки и шестерни для завода летают как мусор
from moon_art import CRITTERS,critter            # лунные зверушки помогают так же, как горожане

CHUNKS=12                       # длина карты в кусках улицы (1712 px каждый)
W=CHUNKS*STREET_W*2; VIEW=854; H=480
ARENA_X=W-520; HALL_X=W-300     # центр арены мэра и ратуша
CALM_X=ARENA_X-900              # дальше духов нет
FIRST_SPIRIT=1300
SPIRIT_GAP=(980,470)            # расстояние между духами в начале и в конце
KINDS=((0,('Clerk','Granny')),(.2,('Builder',)),(.4,('Cook',)),(.6,('Punk',)))   # с какой доли пути появляются духи
PATROLS=(('flier',2400,120,(2300,1250)),('walker',3400,345,(3100,1900)))         # тег, начало, высота, расстояния
FIRST_CITIZEN=900
GIFTS=('Coin','Mushroom','Coin','Coin','Mushroom','Coin','Coin','Mushroom','Coin')   # что дают горожане по порядку
HOUSE_Y=392; PROP_Y=414; FEET_Y=432

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; rnd=random.Random(77)
    # ---- графика
    sky_,far,mid,road=city_sky(),far_city(),towers(),street(); houses=[building(i) for i in range(len(HOUSES))]
    props=[lamp(),bench(),bin_(),hydrant(),kiosk()]+[city_tree(k) for k in range(3)]; hall=city_hall()
    ghosts={k+s:([city_spirit(k,i,s!='') for i in range(8 if s=='' else 2)],8) for k in CITY_SPIRITS for s in('','Throw')}
    people={k:([person(k,i) for i in range(8)],7) for k in CT}
    junk={**{k:([trash(k)],0) for k in TRASH},**{k:([scrap(k)],0) for k in('Nut','Gear')}}; gifts={'Coin':([coin(i) for i in range(6)],9),'Mushroom':g.offers['Good']}
    boss={'Idle':([mayor(i) for i in range(6)],8),'Angry':([mayor(i,True) for i in range(6)],12)}
    man={p:([hunter(i,p) for i in range(4)],s) for p,s in(('Stand',5),('Walk',7),('Suck',14))}; man['Down']=([hunter_down(i) for i in range(4)],7)
    traps={'Closed':([trap(False)],0),'Open':([trap(True)],0)}; cone=[trap_light(i) for i in range(4)]; wind=[suction(i) for i in range(4)]
    plain=lambda f,speed=0:{'Default':(f,speed)}
    for n,a,o in(('CitySky',plain([sky_]),(.5,.5)),('FarCity',plain([far]),(.5,.5)),('Towers',plain([mid]),(.5,.5)),('Street',plain([road]),(.5,.5)),('Building',plain(houses),(.5,1)),('Prop',plain(props),(.5,1)),
        ('CityHall',plain([hall]),(.5,1)),('CitySpirit',ghosts,(.5,.5)),('Trash',junk,(.5,.5)),('Citizen',{**people,**{k:([critter(k,i) for i in range(8)],7) for k in CRITTERS}},(.5,.5)),('Gift',gifts,(.5,.5)),('DropSign',plain([g.SIGN]),(.5,.5)),
        ('Mayor',boss,(.5,.5)),('Hunter',man,(.5,.5)),('Trap',traps,(.5,.5)),('TrapLight',plain(cone,10),(.5,1)),('Suction',plain(wind,14),(0,.5))): g.object_type(n,a,o)

    plate=name_plate(); g.object_type('NamePlate',{'Default':([plate],0),'Wide':([name_plate(210)],0)})
    # ---- дома: вплотную или с просветом, где видны высотки
    homes=[]; B=[]; P=[]; x=-40; prev=None
    while x<HALL_X-420:
        i=rnd.choice([k for k in range(len(houses)) if k!=prev]); prev=i; c=houses[i]; w=c.w*2
        B.append(inst('Building',x+w/2,HOUSE_Y,c,frame=i,origin=(.5,1))); homes.append((x+w/2,HOUSE_Y-c.h*2)); x+=w-4
        gap=rnd.choice((0,0,70,170,230))
        if gap>=170: k=rnd.choice((5,6,7)); P.append(inst('Prop',x+gap/2,PROP_Y,props[k],frame=k,origin=(.5,1)))
        x+=gap
    B.append(inst('CityHall',HALL_X,HOUSE_Y+4,hall,origin=(.5,1)))
    x=200
    while x<HALL_X-300:
        k=rnd.choice((0,0,1,2,3,4) if x>600 else (0,)); near=min([abs(x-p['world']['x']) for p in P] or [999])
        if near>120: P.append(inst('Prop',x,PROP_Y,props[k],frame=k,origin=(.5,1)))
        x+=rnd.randint(190,330)

    # ---- духи: каждый живёт в стене дома, патрули стерегут небо и тротуар
    E=[]; seen=[]; at=FIRST_SPIRIT
    known=lambda x:[k for q,ks in KINDS if x/W>=q for k in ks]
    ago=lambda k:seen[::-1].index(k) if k in seen else 99
    def spirit_at(x,y,tag=''):
        pool=known(x); k=max(rnd.sample(pool,max(1,len(pool)-1)),key=ago); seen.append(k)
        i=inst('CitySpirit',x,y,ghosts[k][0][0],anim=k,locked=False); i['tags']=tag; E.append(i)
    while at<CALM_X:
        hx_,top=min(homes,key=lambda h:abs(h[0]-at)); spirit_at(hx_+rnd.randint(-40,40),rnd.randint(max(110,int(top)+70),300))
        at+=SPIRIT_GAP[0]+(SPIRIT_GAP[1]-SPIRIT_GAP[0])*at/W+rnd.randint(-60,60)
    for tag,x,y,gap in PATROLS:
        while x<CALM_X: spirit_at(x,y,tag); x+=gap[0]+(gap[1]-gap[0])*x/W+rnd.randint(-150,150)

    # ---- горожане: в стороне от духов
    Z=[]; step=(CALM_X-FIRST_CITIZEN)/(len(GIFTS)-1); order=[]
    while len(order)<len(GIFTS):
        q=list(CITIZENS); rnd.shuffle(q)
        if not order or q[0]!=order[-1]: order+=q
    for i,gift in enumerate(GIFTS):
        px=FIRST_CITIZEN+i*step; px=max(range(int(px-200),int(px+201),20),key=lambda v:min([abs(v-e['world']['x']) for e in E])); k=order[i]
        Z+=[inst('Citizen',px,FEET_Y-64,people[k][0][0],anim=k,locked=False),inst('Gift',px+32,FEET_Y-78,gifts[gift][0][0],anim=gift,locked=False)]

    clouds=[]; x=60
    while x<VIEW+.1*(W-VIEW)+100: f=rnd.randrange(3); clouds.append(inst('Cloud',x,rnd.randint(24,70)*2,g.clouds[f],frame=f,locked=False)); x+=rnd.randint(200,360)

    # ---- слои
    T=g.text_inst; away=lambda n,c,**k:inst(n,-900,-300,c,visible=False,**k)
    ghost=copy.deepcopy(g.ghost); g_uid=inst('Ghost',0,0,g.SIGN); ghost.update(uid=g_uid['uid'],sid=g_uid['sid'],world={**ghost['world'],'x':300,'y':240})
    play=[away('Beam',g.beams[0],origin=(0,.5)),away('Suction',wind[0],origin=(0,.5)),*g.dressed(ghost),away('BeamGlow',g.glows[0]),away('Spark',g.K),away('Trash',junk['Can'][0][0],anim='Can')]
    arena=[inst('Mayor',ARENA_X+230,200,boss['Idle'][0][0],anim='Idle',locked=False),away('DropSign',g.SIGN),away('TrapLight',cone[0],origin=(.5,1)),away('Trap',traps['Closed'][0][0],anim='Closed'),away('Hunter',man['Stand'][0][0],anim='Stand')]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    dim=inst('Dim',VIEW/2,H/2,g.DM); dim['world'].update(width=VIEW,height=H)
    coins=T('CoinText',214,34,60,34,26,'fff6e4','0',align='left')
    hud=[inst('Life',34+i*42,34,g.L) for i in range(4)]+[inst('CoinPlate',185,34,g.CP),inst('CoinIcon',164,34,gifts['Coin'][0][0]),coins,inst('PathBar',656,34,g.PB),inst('PathFill',516,34,g.PF,origin=(0,.5)),inst('PathHome',812,28,g.CG,anim='City'),inst('PathGhost',516,28,g.PG),
        T('Toast',656,72,300,36,20,'fff6e4','Путь сохранён'),inst('NamePlate',VIEW/2,128,plate),T('TitleName',VIEW/2,112,600,90,66,'a3563f','Город'),T('TitleSub',VIEW/2,162,600,44,26,'5a4148','Уровень 2'),
        dim,T('EndTitle',VIEW/2,190,700,100,68,'ffe9b8','Пойман!'),T('EndText',VIEW/2,270,700,80,25,'fff6e4','Охотник везёт призрака в лабораторию\nEnter — бежать!')]+g.pause_ui()
    tile=lambda n,c,p:g.tiles(n,c,p,width=W); sky_layer=tile('CitySky',sky_,0); sky_layer.update(name='Sky',isTransparent=False)
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'})
    layout.update(name='Layout 2',sid=g.sid(),width=W,height=H)
    main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=play)
    layout['layers']=[sky_layer,g.layer('Clouds',.1,clouds),tile('FarCity',far,.2),tile('Towers',mid,.5),tile('Street',road,1),g.layer('Buildings',1,B),g.layer('Props',1,P),g.layer('Citizens',1,Z),g.layer('Spirits',1,E),g.layer('Boss',1,arena),main,g.layer('Talk',1,talk),g.layer('HUD',0,hud)]
    g.save('layouts/Layout 2.json',layout)
    print(f'город {W}x{H}, домов {len(B)}, духов {len(E)}, горожан {len(GIFTS)}')
    return ['CitySpirit','Trash','Mayor','DropSign','Citizen','Gift','NamePlate','Hunter','Trap','TrapLight','Suction','CityHall','Building','Prop','Street','Towers','FarCity','CitySky']
