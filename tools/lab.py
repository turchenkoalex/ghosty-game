"""Третий уровень: побег из лаборатории, Layout 3. Вызывается из build_level.py после города."""
import copy,random
from types import SimpleNamespace
from art import C
from lab_art import *

CHUNKS=11; BASEMENT=5           # всего кусков стены (1712 px каждый) и сколько из них подвал
CHUNK=WALL_W*2; W=CHUNKS*CHUNK; VIEW=854; H=480
ARENA_X=W-440; DOOR_X=W-96      # центр арены охотника и дверь на волю
CALM_X=ARENA_X-900              # дальше роботов нет
FIRST_ROBOT=1500
ROBOT_GAP=(780,400)             # расстояние между роботами в начале и в конце
KINDS=((0,('Drone','Claw')),(.15,('Catcher',)),(.4,('Zapper',)))    # с какой доли пути появляются роботы
ROBOT_Y={'Drone':(100,210),'Claw':(74,74),'Catcher':(376,376),'Zapper':(200,260)}
PATROLS=(('flier',2500,110,(2300,1300)),('walker',3300,320,(2700,1600)))         # дроны-часовые: тег, начало, высота, расстояния
CELLS=['Mushroom','','Mushroom','Mushroom','','Mushroom']           # что дают пленники по пути, пусто: только просят о помощи
ARENA_CELLS=(-270,10)           # клетки на арене, от её центра
COIN_GAP=(620,980)              # расстояние между россыпями монеток
FLOOR_Y=424; PROP_Y=412

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; rnd=random.Random(303)
    far=far_hall(); walls=[basement(1),basement(2)]; panels=[lab_wall(1),lab_wall(2)]; G=gate(); CE=cell(); BR=bars()
    held={k+s:([prisoner(k,i,s!='') for i in range(8)],8) for k in PR for s in('','Free')}
    bots={k+s:([robot(k,i,s!='') for i in range(4)],10) for k in ROBOTS for s in('','Act')}
    props=[broken_jar(),crates(),barrel(),desk(),rack(),coil()]; doors={'Closed':([door(False)],0),'Open':([door(True)],0)}
    pads={'Ready':([remote(False)],0),'Pressed':([remote(True)],0)}; nets=[net(i) for i in range(4)]; CB=cable()
    plain=lambda f,speed=0:{'Default':(f,speed)}
    for n,a,o in(('FarHall',plain([far]),(.5,.5)),('Basement',plain(walls),(.5,.5)),('LabWall',plain(panels),(.5,.5)),('Gate',plain([G]),(.5,.5)),('Cell',plain([CE]),(.5,1)),('CellBars',plain([BR]),(.5,0)),
        ('Prisoner',held,(.5,.5)),('Robot',bots,(.5,.5)),('Cable',plain([CB]),(.5,0)),('Net',plain(nets),(.5,.5)),('LabProp',plain(props),(.5,1)),('ExitDoor',doors,(.5,1)),('Remote',pads,(.5,.5))): g.object_type(n,a,o)

    wall=[inst('Basement' if i<BASEMENT else 'LabWall',CHUNK*(i+.5),H/2,walls[0],frame=i%2) for i in range(CHUNKS)]+[inst('Gate',BASEMENT*CHUNK,H/2,G)]

    # ---- клетки: равномерно по пути и две на арене
    cells=[]; step=(CALM_X-1700)/(len(CELLS)-1); spots=[(1500+i*step,gift) for i,gift in enumerate(CELLS)]+[(ARENA_X+dx,'') for dx in ARENA_CELLS]
    kinds=list(PR); at=[]
    for i,(x,gift) in enumerate(spots):
        if abs(x-BASEMENT*CHUNK)<260: x+=300
        x=round(x); at.append(x); k=kinds[i%4]
        cells+=[inst('Cell',x,FLOOR_Y-10,CE,origin=(.5,1)),inst('Prisoner',x,FLOOR_Y-72,held[k][0][0],anim=k,locked=False)]
        if gift: cells.append(inst('Gift',x+46,FLOOR_Y-62,C(18,18),anim=gift,locked=False))
        cells.append(inst('CellBars',x,FLOOR_Y-198,BR,origin=(.5,0)))

    # ---- предметы между клетками
    P=[inst('LabProp',300,PROP_Y,props[0],frame=0,origin=(.5,1))]; x=620; prev=0
    while x<ARENA_X-520:
        k=rnd.choice([q for q in((1,2,1,5) if x<BASEMENT*CHUNK else (3,4,5,3)) if q!=prev] or [2]); prev=k
        if min(abs(x-c) for c in at)>210 and abs(x-BASEMENT*CHUNK)>190: P.append(inst('LabProp',x,PROP_Y,props[k],frame=k,origin=(.5,1)))
        x+=rnd.randint(230,420)

    # ---- роботы: вид, который дольше всех не встречался; хватка едет по потолку на тросе
    E=[]; ropes=[]; seen=[]; x=FIRST_ROBOT
    ago=lambda k:seen[::-1].index(k) if k in seen else 99
    while x<CALM_X:
        pool=[k for q,ks in KINDS if x/W>=q for k in ks]; k=max(rnd.sample(pool,max(1,len(pool)-1)),key=ago); seen.append(k)
        y=rnd.randint(*ROBOT_Y[k]); E.append(inst('Robot',round(x),y,bots[k][0][0],anim=k,locked=False))
        if k=='Claw': ropes.append(inst('Cable',round(x),0,CB,origin=(.5,0),locked=False))
        x+=ROBOT_GAP[0]+(ROBOT_GAP[1]-ROBOT_GAP[0])*x/W+rnd.randint(-70,70)

    for tag,x,y,gap in PATROLS:
        while x<CALM_X:
            i=inst('Robot',round(x),y,bots['Drone'][0][0],anim='Drone',locked=False); i['tags']=tag; E.append(i); x+=gap[0]+(gap[1]-gap[0])*x/W+rnd.randint(-120,120)

    # ---- монетки: дуги, волны и ряды
    M=[]; x=760
    while x<ARENA_X-560:
        n=rnd.choice((3,4,5)); y=rnd.randint(130,320); shape=rnd.randrange(3)
        for i in range(n):
            dy=(-44*math.sin(math.pi*i/(n-1)),30*(-1)**i,0)[shape]; M.append(inst('LabCoin',x+i*46,round(y+dy),C(18,18),locked=False))
        x+=n*46+rnd.randint(*COIN_GAP)
    CP=C(46,17); CP.rect(1,1,44,15,'5a4760'); CP.outline('2f2338'); g.object_type('CoinPlate',plain([CP]))   # подложка: стены то тёмные, то светлые
    from city_art import coin
    g.object_type('LabCoin',plain([coin(i) for i in range(6)],9))

    # ---- слои
    T=g.text_inst; big=lambda n:C(*n); away=lambda n,c,**k:inst(n,-900,-300,c,visible=False,**k)
    ghost=copy.deepcopy(g.ghost); q=inst('Ghost',0,0,g.SIGN); ghost.update(uid=q['uid'],sid=q['sid'],world={**ghost['world'],'x':300,'y':270})
    play=[away('Beam',g.beams[0],origin=(0,.5)),away('Suction',big((150,70)),origin=(0,.5)),ghost,away('BeamGlow',g.glows[0]),away('Spark',g.K),away('Heart',g.HT),away('Net',nets[0])]
    arena=[inst('ExitDoor',DOOR_X,FLOOR_Y-24,doors['Closed'][0][0],anim='Closed',origin=(.5,1)),away('TrapLight',big((96,120)),origin=(.5,1)),away('Trap',big((36,22)),anim='Closed'),inst('Hunter',ARENA_X+240,348,big((84,84)),anim='Stand',locked=False),away('Remote',pads['Ready'][0][0],anim='Ready'),away('DropSign',g.SIGN)]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    dim=inst('Dim',VIEW/2,H/2,g.DM); dim['world'].update(width=VIEW,height=H)
    hud=[inst('Life',34+i*42,34,g.L) for i in range(3)]+[inst('CoinPlate',185,34,CP),inst('CoinIcon',164,34,C(18,18)),T('CoinText',214,34,60,34,26,'fff6e4','0',align='left'),inst('PathBar',656,34,g.PB),inst('PathFill',516,34,g.PF,origin=(0,.5)),inst('PathHome',812,28,C(20,19),anim='Lab'),inst('PathGhost',516,28,g.PG),
        T('Toast',656,72,300,36,20,'a3563f','Путь сохранён'),inst('NamePlate',VIEW/2,128,C(210,62),anim='Wide'),T('TitleName',VIEW/2,112,600,90,66,'a3563f','Лаборатория'),T('TitleSub',VIEW/2,162,600,44,26,'5a4148','Уровень 3. Побег!'),
        dim,T('EndTitle',VIEW/2,190,700,100,68,'ffe9b8','Свобода!'),T('EndText',VIEW/2,270,700,80,25,'fff6e4','Все призраки снова на воле\nEnter — выбор уровня')]
    back=g.tiles('FarHall',far,.5,width=W); back['isTransparent']=False
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'}); layout.update(name='Layout 3',sid=g.sid(),width=W,height=H)
    main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=play)
    layout['layers']=[back,g.layer('Walls',1,wall),g.layer('Props',1,P),g.layer('Cells',1,cells),g.layer('Coins',1,M),g.layer('Robots',1,ropes+E),g.layer('Boss',1,arena),main,g.layer('Talk',1,talk),g.layer('HUD',0,hud)]
    g.save('layouts/Layout 3.json',layout)
    print(f'лаборатория {W}x{H}, роботов {len(E)}, клеток {len(spots)}, монеток {len(M)}')
    return ['Robot','Cable','Net','Prisoner','CellBars','Cell','LabCoin','CoinPlate','Remote','ExitDoor','LabProp','Gate','LabWall','Basement','FarHall']
