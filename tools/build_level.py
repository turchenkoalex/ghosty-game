"""Пересобирает все уровни: графику фона, деревья, духов и слои Layout 1 (лес), Layout 2 (город) собирает city.py,
Layout 3 (лаборатория) собирает lab.py, Layout 4 (завод) собирает factory.py, Layout 5 (Луна) собирает moon.py, Shop (магазин) собирает shop.py, Slots (однорукий бандит) собирает slots.py.
Запуск из корня проекта: python3 tools/build_level.py
Объект Ghost и его настройки сохраняются, остальное на сцене создаётся заново."""
import json,random,copy,glob,os
import city,lab,factory,moon,shop,slots
from shop_art import OUTFITS,outfit,shield,plush,pet_gift,shop_sign,plate,button,pause_icon
from city_art import coin
from art import *
from characters import AN,family,resident,offer,house,bubble,bubble_tail,heart,path_bar,path_fill,path_ghost,path_home,boss,orb,keycap,panel,crow,crow_sign

CHUNKS=15                       # длина карты в кусках поля (1712 px каждый)
FIRST_SPIRIT=1100               # px от начала карты до первого духа
SPIRIT_GAP=(1050,150)           # расстояние между духами в начале и в конце
KINDS=((0,('Wolf','Hare','Owl')),(.25,('Bat','Boar')),(.5,('Deer','Raven')))   # с какой доли пути появляются духи
FLIER_GAP=(1800,850)            # то же для воздушных патрулей
FLIERS=((0,'Owl'),(.25,'Bat'),(.5,'Raven'))
WALKER_GAP=(2900,1500)          # и для наземных патрулей
WALKERS=((0,'Wolf'),(.25,'Boar'),(.5,'Deer'))
FIRST_RESIDENT=5000             # раньше жизни ещё полные, грибок не нужен
COIN_GAP=(2700,3300)            # расстояние между россыпями монеток
RESIDENTS=[0,1,0,1,0]   # жители по порядку: 0 добрый, 1 заколдованный
W=CHUNKS*FIELD_W*2; HOUSE_X=W-314; ARENA_X=HOUSE_X-1250; CALM_X=ARENA_X-900;   # центр арены босса; дальше CALM_X духов нет
H=480; VIEW=854
rnd=random.Random(2026)         # расстановка
ids=random.Random(1)
load=lambda p:json.load(open(p))
def sids(o): return {o['sid']}.union(*map(sids,o.values())) if isinstance(o,dict) and 'sid' in o else set().union(*map(sids,o.values() if isinstance(o,dict) else o)) if isinstance(o,(dict,list)) else set()
# занятые номера: скрипты, листы событий и Ghost переживают пересборку, их sid повторять нельзя
used=sids(load('project.c3proj')['rootFileFolders']['script'])|sids(load('eventSheets/Event sheet 1.json'))|sids(load('objectTypes/Ghost.json'))
def sid():
    while True:
        n=ids.randrange(10**14,10**15)
        if n not in used: used.add(n); return n
def save(p,o): open(p,'w',newline='').write(json.dumps(o,indent='\t',ensure_ascii=False))

def object_type(name,anims,origin=(.5,.5)):
    """anims: {имя: (кадры, скорость)}"""
    for f in glob.glob(f'images/{name.lower()}-*.png'): os.remove(f)
    items=[]
    for an,(frames,speed) in anims.items():
        for i,c in enumerate(frames): c.save(f'images/{name.lower()}-{an.lower()}-{i:03}.png')
        items.append({"frames":[{"width":c.w,"height":c.h,"originX":origin[0],"originY":origin[1],"originalSource":"","exportFormat":"lossless","exportQuality":.8,"fileType":"image/png","imageSpriteId":ids.randrange(10**5,7*10**6),"useCollisionPoly":True,"duration":1,"tag":""} for c in frames],"sid":sid(),"name":an,"isLooping":speed>0,"isPingPong":False,"repeatCount":1,"repeatTo":0,"speed":speed})
    save(f'objectTypes/{name}.json',{"name":name,"plugin-id":"Sprite","sid":sid(),"isGlobal":False,"editorNewInstanceIsReplica":True,"instanceVariables":[],"behaviorTypes":[],"effectTypes":[],"animations":{"items":items,"subfolders":[]}})

layout=load('layouts/Layout 1.json')
all_inst=[i for l in layout['layers'] for i in l['instances']]
ghost=next(i for i in all_inst if i['type']=='Ghost')
main=next(l for l in layout['layers'] if l['name']=='Layer 0')
uid=100
def inst(name,x,y,c,anim='Default',frame=0,origin=(.5,.5),visible=True,locked=True):
    global uid; uid+=1
    return {"type":name,"properties":{"initially-visible":visible,"initial-animation":anim,"initial-frame":frame,"enable-collisions":False,"live-preview":False},"uid":uid,"sid":sid(),"tags":"","instanceVariables":{},"behaviors":{},"showing":True,"locked":locked,"world":{"x":x,"y":y,"width":c.w*2,"height":c.h*2,"originX":origin[0],"originY":origin[1],"color":[1,1,1,1],"z":0,"angle":0}}
def text(name,x,y,w,h,size,color,value=''):
    """Создаёт и тип, и экземпляр; второй экземпляр того же типа делает text_inst"""
    save(f'objectTypes/{name}.json',{"name":name,"plugin-id":"Text","sid":sid(),"isGlobal":False,"editorNewInstanceIsReplica":True,"instanceVariables":[],"behaviorTypes":[],"effectTypes":[]})
    return text_inst(name,x,y,w,h,size,color,value)
def text_inst(name,x,y,w,h,size,color,value='',align='center'):
    i=inst(name,x,y,C(1,1)); i['world'].update(width=w,height=h)
    i['properties']={"text":value,"enable-bbcode":False,"font":"Handjet","size":size,"line-height":0,"bold":False,"italic":False,"color":[int(color[k:k+2],16)/255 for k in(0,2,4)]+[1],"horizontal-alignment":align,"vertical-alignment":"center","wrapping":"word","text-direction":"ltr","icon-set":-1,"initially-visible":True,"origin":"center","read-aloud":False}
    return i
def layer(name,parallax,instances):
    l=copy.deepcopy(main); l.update(name=name,sid=sid(),parallaxX=parallax,parallaxY=1 if parallax else 0,isTransparent=name!='Sky',isInitiallyInteractive=False,instances=instances); return l
def tiles(name,c,parallax,frames=1,width=None):
    need=VIEW+parallax*((width or W)-VIEW); n=math.ceil(need/(c.w*2))
    return layer(name,parallax,[inst(name,c.w*(2*i+1),c.h,c,frame=i%frames) for i in range(n)])

def loose_coins(rnd,x,end,gap):
    """Россыпи монеток: дуги, волны и ряды"""
    M=[]
    while x<end:
        n=rnd.choice((3,4,5)); y=rnd.randint(130,320); shape=rnd.randrange(3)
        for i in range(n):
            dy=(-44*math.sin(math.pi*i/(n-1)),30*(-1)**i,0)[shape]; M.append(inst('LooseCoin',x+i*46,round(y+dy),COIN[0],locked=False))
        x+=n*46+rnd.randint(*gap)
    return M
def dressed(ghost):
    """Призрак с покупками: плюшевый друг позади, части наряда (шарф, очки, шляпа) и пузырь поверх"""
    x,y=ghost['world']['x'],ghost['world']['y']
    return [inst('Pet',x,y,C(30,32),visible=False),ghost,*({**inst('Outfit',x,y,C(72,72),anim=a,visible=False),'tags':slot} for slot,a in(('neck','scarf'),('eyes','glasses'),('hat','wizard'))),inst('Shield',x,y,C(64,64),visible=False),inst('PetGift',x,y,C(12,12),visible=False)]

def pause_ui():
    """Кнопка паузы и меню, последними в слое HUD; показывает их pause.js"""
    shade=inst('PauseShade',VIEW/2,H/2,DM,visible=False); shade['world'].update(width=VIEW,height=H,color=[1,1,1,.6])
    t=lambda y,size,color,v,h=40:text_inst('PauseText',VIEW/2,y,360,h,size,color,v)
    return [inst('PauseIcon',830,456,PI_),shade,inst('PausePanel',VIEW/2,236,PP,visible=False),t(144,42,'a3563f','Пауза',56)]+[inst('PauseOption',VIEW/2,y,PO[0],visible=False) for y in(192,238,284)]+[
        t(191,21,'5a4148','Продолжить'),t(237,21,'5a4148','Начать сначала'),t(283,21,'5a4148','Выйти в меню'),t(331,17,'5a4148','При выходе место сохранится,\nпотом продолжишь отсюда',50)]

# ---- графика
PP=plate(190,124,cut=4); PO=[button(150,a) for a in(True,False)]; PI_=pause_icon()
for n,f in(('PauseIcon',[PI_]),('PausePanel',[PP]),('PauseOption',PO)): object_type(n,{'Default':(f,0)})
save('objectTypes/PauseText.json',{"name":"PauseText","plugin-id":"Text","sid":sid(),"isGlobal":False,"editorNewInstanceIsReplica":True,"instanceVariables":[],"behaviorTypes":[],"effectTypes":[]})
COIN=[coin(i) for i in range(6)]; CP=C(46,17); CP.rect(1,1,44,15,'5a4760'); CP.outline('2f2338')      # подложка счётчика: фон то тёмный, то светлый
for n,f,v in(('LooseCoin',COIN,9),('CoinIcon',COIN[:1],0),('CoinPlate',[CP],0),('Shield',[shield(i) for i in range(4)],6),('Pet',[plush(i) for i in range(4)],5),('PetGift',[pet_gift()],0)): object_type(n,{'Default':(f,v)})
object_type('Outfit',{k:([outfit(k,i) for i in range(16)],0) for k in OUTFITS})
S=sky(); clouds=[cloud(*a) for a in((92,30,3),(64,22,5),(44,16,9))]; HI=hills(); BT=back_trees(); F=[field() for _ in range(3)]
trees=[front_tree(h,k,p) for h,k,p in((96,'round',0),(102,'round',1),(94,'round',2),(100,'round',0),(98,'round',2),(104,'round',1),(74,'pine',0),(82,'pine',1),(90,'pine',0),(66,'pine',2),(66,'round',1),(72,'round',2))]
spirits={k:[spirit(k.lower(),i) for i in range(8)] for _,g in KINDS for k in g}
beams=[beam(i) for i in range(4)]; glows=[glow(i) for i in range(4)]; L=life(); K=spark()
for n,a in {'Sky':([S],0),'Cloud':(clouds,0),'Hills':([HI],0),'Trees':([BT],0),'Field':(F,0),'Life':([L],0)}.items(): object_type(n,{'Default':a})
object_type('Tree',{'Default':(trees,0)},(.5,1))
for n,f,v,o in(('Beam',beams,16,(0,.5)),('BeamGlow',glows,16,(.5,.5)),('Spark',[K],0,(.5,.5))): object_type(n,{'Default':(f,v),**{k:([tint(c,k) for c in f],v) for k in RAYS}},o)
object_type('Spirit',{**{k:(v,8) for k,v in spirits.items()},'Crow':([crow(i) for i in range(6)],14)}); SIGN=crow_sign(); object_type('CrowSign',{'Default':([SIGN],0)})

people={k+s:[resident(k,i,s!='') for i in range(8)] for k in AN for s in('','Evil')}
kin={k:[family(k.lower(),i) for i in range(8)] for k in('Grandpa','Mom','Kid')}
offers={'Good':([offer(False)],0),'Poison':([offer(True)],0)}
SC=[storm_cloud(i) for i in range(2)]; RN=rain(); BO=bolt(4); RY=sun_rays(); RB=rainbow(); SH=C(8,8); SH.rect(0,0,8,8,'262b45'); FL=C(8,8); FL.rect(0,0,8,8,'e8ecff')
for n,f in(('StormCloud',SC),('Rain',[RN]),('Bolt',[BO]),('SunRays',[RY]),('Rainbow',[RB]),('StormShade',[SH]),('Flash',[FL])): object_type(n,{'Default':(f,0)})
HS=house(); BB=bubble(); TAIL=bubble_tail(); HT=heart(); DM=C(8,8); DM.rect(0,0,8,8,'2f2338')
object_type('Resident',{k:(v,7) for k,v in people.items()},(.5,.5))
object_type('Family',{k:(v,8) for k,v in kin.items()})
object_type('Offer',offers); object_type('House',{'Default':([HS],0)},(.5,1))
BOSS=[boss(i) for i in range(6)]; ORB=[orb(i) for i in range(4)]
object_type('Boss',{'Idle':(BOSS,8),'Angry':([boss(i,True) for i in range(6)],12)}); object_type('Orb',{'Default':(ORB,10)})
PB,PF,PG,PH=path_bar(),path_fill(),path_ghost(),path_home()
object_type('PathFill',{'Default':([PF],0)},(0,.5))
for n,c in(('PathBar',PB),('PathGhost',PG),('Bubble',BB),('BubbleTail',TAIL),('Heart',HT),('Dim',DM),('PauseShade',DM)): object_type(n,{'Default':([c],0)})

CG=city.city_goal(); object_type('PathHome',{'Default':([PH],0),'City':([CG],0),'Lab':([lab.lab_goal()],0),'Factory':([factory.factory_goal()],0),'Moon':([moon.moon_goal()],0)})

# ---- где дух почти скрыт кроной (рога и уши могут торчать, в укрытии дух прозрачен): {(дерево, зверь): (dx, dy)} от основания дерева
hide={}
bits=lambda xs:sum(1<<x for x in xs)                 # строка пикселей одним числом: пересечение считается сразу для всей строки
for t,c in enumerate(trees):
    crown=[bits(x for x in range(c.w) if c.p[y][x] is not None) for y in range(c.h)]
    for k,v in spirits.items():
        rows=[{x for f in v for x in range(40) if f.p[y][x]} for y in range(44)]
        rows=[(y,bits(r|{39-x for x in r})<<60) for y,r in enumerate(rows) if r]; total=sum(bin(r).count('1') for _,r in rows)
        best=(0,0,0)
        for dx in range(-14,15,2):
            for cy in range(20,c.h-20,2):
                n=sum(bin(r>>(80-dx-c.w//2)&crown[y-22+cy]).count('1') for y,r in rows if 0<=y-22+cy<c.h)
                if n/total>best[0]: best=(n/total,dx,cy-c.h)
        if best[0]>=.85: hide[t,k]=best[1:]
missing=set(spirits)-{k for _,k in hide}; assert not missing,f'негде спрятать: {missing}'

# ---- расстановка деревьев и духов
T=[];E=[];x=14;prev=None;next_spirit=FIRST_SPIRIT
while x*2<HOUSE_X-420:
    t=rnd.choice([i for i in range(len(trees)) if i!=prev]); k=None
    if next_spirit<=x*2<CALM_X:
        # дух, который дольше всех не встречался, и подходящее ему дерево; новые виды выходят сразу
        known=[k for at,g in KINDS if x*2/W>=at for k in g]; seen=[e['properties']['initial-animation'] for e in E]
        ago=lambda k:seen[::-1].index(k) if k in seen else 99
        k=max(rnd.sample(known,len(known))[:max(2,len(known)-2)],key=ago)
        t=rnd.choice(sorted({a for a,b in hide if b==k and a!=prev} or {a for a,b in hide if b==k}))
    y=ground(x%FIELD_W)+11; T.append(inst('Tree',x*2,y*2,trees[t],frame=t,origin=(.5,1)))
    if k:
        dx,dy=hide[t,k]
        E.append(inst('Spirit',(x+dx)*2,(y+dy)*2,spirits[k][0],anim=k,locked=False))
        next_spirit=x*2+SPIRIT_GAP[0]+(SPIRIT_GAP[1]-SPIRIT_GAP[0])*x*2/W
    prev=t; x+=rnd.randint(46,112)

# ---- патрули: воздушные и наземные
for tag,x,y,kinds_at,gap in(('flier',2000,130,FLIERS,FLIER_GAP),('walker',3100,350,WALKERS,WALKER_GAP)):
    n=0
    while x<CALM_X:
        known=[k for at,k in kinds_at if x/W>=at]; k=known[n%len(known)]; n+=1
        i=inst('Spirit',x,y,spirits[k][0],anim=k,locked=False); i['tags']=tag; E.append(i)
        x+=gap[0]+(gap[1]-gap[0])*x/W+rnd.randint(-150,150)

# ---- жители: в стороне от укрытий духов; дом и семья
P=[];step=(CALM_X-50-FIRST_RESIDENT)/(len(RESIDENTS)-1); order=[]
while len(order)<len(RESIDENTS):
    q=list(AN); rnd.shuffle(q)
    if not order or q[0]!=order[-1]: order+=q
for i,evil in enumerate(RESIDENTS):
    at=FIRST_RESIDENT+i*step; free=lambda x:min([abs(x-e['world']['x']) for e in E])
    px=max(range(int(at-250),int(at+251),20),key=free); k=order[i]+('Evil' if evil else ''); py=444-62
    P+=[inst('Resident',px,py,people[k][0],anim=k,locked=False),inst('Offer',px+28,py-4,offers['Good'][0][0],anim='Poison' if evil else 'Good',locked=False)]
P+=[inst('House',HOUSE_X,436,HS,origin=(.5,1))]
P+=[inst('Family',HOUSE_X+dx,y,kin[k][0],anim=k,locked=False) for k,dx,y in(('Grandpa',-118,402),('Mom',150,392),('Kid',-196,412))]

# ---- облака: равномерно со случайным сдвигом
CL=[];x=80
while x<VIEW+.1*(W-VIEW)+100:
    f=rnd.randrange(3); CL.append(inst('Cloud',x,rnd.randint(28,90)*2,clouds[f],frame=f,locked=False)); x+=rnd.randint(170,330)

ghost['uid']=0
main['instances']=[inst('Beam',-900,-300,beams[0],origin=(0,.5),visible=False),*dressed(ghost),inst('BeamGlow',-900,-300,glows[0],visible=False),inst('Spark',-900,-300,K,visible=False),inst('Heart',-900,-300,HT,visible=False),inst('Orb',-900,-300,ORB[0],visible=False)]
KEYS=['W','A','S','D','E','Q','Space','Mouse']; CAPS=[keycap(k) for k in KEYS]; PN=panel()
object_type('Keycap',{'Default':(CAPS,0)}); object_type('TitlePanel',{'Default':([PN],0)})
cap=lambda k,x,y:inst('Keycap',x,y,CAPS[KEYS.index(k)],frame=KEYS.index(k))
title=[inst('TitlePanel',427,358,PN),text('TitleName',427,58,600,110,76,'fff6e4','Ghosty'),text('TitleSub',427,124,600,44,26,'5a4148','Дорога домой'),text('TitleStart',427,461,600,34,22,'fff6e4','Выбор: клик или клавиши 1–6      Esc — пауза      M — звук'),
    cap('W',257,313),cap('A',223,349),cap('S',257,349),cap('D',291,349),cap('Mouse',373,334),cap('Space',446,334),cap('E',567,334),cap('Q',627,334)]
title+=[text('KeyLabel',x,404,166,52,16,'5a4148',t) for x,t in((257,'WASD или стрелки\nлететь'),(427,'Мышь или пробел\nлуч из грибка'),(597,'E взять грибок\nQ отказаться'))]
CARDS=[city.level_card(k,a) for k in('Forest','City') for a in(False,True)]+[m(a) for m in(lab.lab_card,factory.factory_card,moon.moon_card) for a in(False,True)]
CARDS=[moon.narrow(c) for c in CARDS]
object_type('LevelCard',{'Forest':(CARDS[:2],0),'City':(CARDS[2:4],0),'Lab':(CARDS[4:6],0),'Factory':(CARDS[6:8],0),'Moon':(CARDS[8:],0)})
title+=[inst('LevelCard',x,192,CARDS[f],anim=k) for k,x,f in(('Forest',107,0),('City',267,2),('Lab',427,4),('Factory',587,6),('Moon',747,8))]+[text('LevelName',107,257,158,26,20,'5a4148','1  Лес'),*(text_inst('LevelName',x,257,158,26,20,'5a4148',t) for x,t in((267,'2  Город'),(427,'3  Лаборатория'),(587,'4  Завод'),(747,'5  Луна')))]
SS=[shop_sign(a) for a in(False,True)]; object_type('ShopSign',{'Default':(SS,0)}); title+=[inst('ShopSign',672,72,SS[0]),text('ShopSignText',690,81,130,34,22,'5a4148','6  Магазин')]
dim=inst('Dim',VIEW/2,H/2,DM); dim['world'].update(width=VIEW,height=H)
talk=[inst('Bubble',-900,-300,BB),inst('BubbleTail',-900,-300,TAIL),text('BubbleText',-900,-300,296,62,20,'4a3540'),text('HintText',-900,-300,296,24,16,'a3563f')]
hud=[inst('Life',34+i*42,34,L) for i in range(4)]+[inst('CoinPlate',185,34,CP),inst('CoinIcon',164,34,COIN[0]),text('CoinText',214,34,60,34,26,'fff6e4','0'),inst('PathBar',656,34,PB),inst('PathFill',516,34,PF,origin=(0,.5)),inst('PathHome',812,28,PH),inst('PathGhost',516,28,PG)]+[inst('CrowSign',832,100,SIGN),text('Toast',656,72,300,36,20,'fff6e4','Путь сохранён')]+title+[dim,text('EndTitle',VIEW/2,190,700,100,68,'ffe9b8','Дома!'),text('EndText',VIEW/2,270,700,80,25,'fff6e4','Призрак вернулся к своей семье\nEnter — дальше, в город')]+pause_ui()
def cover(name,c): i=inst(name,VIEW/2,H/2,c); i['world'].update(width=VIEW,height=H); return i
sky_layer=tiles('Sky',S,0); sky_layer['instances']+=[inst('SunRays',192,252,RY),inst('Rainbow',520,300,RB)]
weather=[cover('StormShade',SH),inst('Bolt',427,190,BO),cover('Flash',FL)]+[inst('StormCloud',x,46-8*(n%2),SC[n%2],frame=n%2) for n,x in enumerate((60,300,540,790))]
drops=[inst('Rain',214+428*i,240+480*j,RN) for j in(-1,0) for i in range(3)]
layout['layers']=[sky_layer,layer('Clouds',.1,CL),tiles('Hills',HI,.2),tiles('Trees',BT,.5),tiles('Field',F[0],1,3),layer('Spirits',1,E),layer('FrontTrees',1,T),layer('Residents',1,P),layer('Coins',1,loose_coins(random.Random(404),1500,CALM_X,COIN_GAP)),layer('Weather',0,weather),layer('Boss',1,[inst('Boss',ARENA_X+240,200,BOSS[0],anim='Idle',locked=False)]),main,layer('Rain',0,drops),layer('Talk',1,talk),layer('HUD',0,hud)]
layout['width']=W; layout['height']=H
hud_coins=next(i for i in hud if i['type']=='CoinText'); hud_coins['properties']['horizontal-alignment']='left'
save('layouts/Layout 1.json',layout)
print('монеток в лесу:',sum(i['type']=='LooseCoin' for l in layout['layers'] for i in l['instances']))

# ---- второй уровень
CITY_TYPES=city.build(globals())
# ---- третий уровень
LAB_TYPES=lab.build(globals())
# ---- четвёртый уровень
FACTORY_TYPES=factory.build(globals())
# ---- пятый уровень
MOON_TYPES=moon.build(globals())
# ---- магазин
SHOP_TYPES=shop.build(globals())
SHOP_TYPES+=slots.build(globals())

# ---- глобальные объекты и список проекта
for n,u in(('Keyboard',1),('Mouse',2)): save(f'objectTypes/{n}.json',{"name":n,"plugin-id":n,"sid":sid(),"singleglobal-inst":{"type":n,"properties":{},"uid":u,"sid":sid(),"tags":""}})
p=load('project.c3proj')
if not any(a['id']=='Mouse' for a in p['usedAddons']): p['usedAddons'].append({"type":"plugin","id":"Mouse","name":"Mouse","author":"Scirra","bundled":False})
if not any(a['id']=='Text' for a in p['usedAddons']): p['usedAddons'].append({"type":"plugin","id":"Text","name":"Text","author":"Scirra","bundled":False})
if not any(a['id']=='Audio' for a in p['usedAddons']): p['usedAddons'].append({"type":"plugin","id":"Audio","name":"Audio","author":"Scirra","bundled":False})
save('objectTypes/Audio.json',{"name":"Audio","plugin-id":"Audio","sid":sid(),"singleglobal-inst":{"type":"Audio","properties":{"timescale-audio":"off","save-load":"all","play-in-background":False,"latency-hint":"interactive","enable-multiple-tags":True,"panning-model":"hrtf","distance-model":"inverse","listener-z-height":600,"reference-distance":600,"maximum-distance":10000,"roll-off-factor":1},"uid":3,"sid":sid(),"tags":""}})
p['rootFileFolders']['sound']['items']=[{"name":f,"type":"audio/webm; codecs=opus","sid":sid(),"file-info":{"purpose":"none"}} for f in sorted(os.listdir('sounds')) if f.endswith('.webm')]
p['rootFileFolders']['font']['items']=[{"name":"Handjet.woff","type":"application/font-woff","sid":364018275930461,"file-info":{"purpose":"none"}}]
scripts=p['rootFileFolders']['script']['items']
scripts[:]=[s for s in scripts if os.path.exists('scripts/'+s['name'])]      # удалённые и переименованные
for i,s in enumerate(scripts):
    if any(s['sid']==o['sid'] for o in scripts[:i]): s['sid']=sid()
for f in sorted(os.listdir('scripts')):
    if f.endswith('.js') and not any(s['name']==f for s in scripts): scripts.append({"name":f,"type":"application/javascript","sid":sid(),"script-info":{"purpose":"none"}})
p['objectTypes']['items']=['Ghost','Boss','Orb','Family','House','Resident','Offer','Bubble','BubbleTail','BubbleText','HintText','Heart','Dim','EndTitle','EndText','Toast','CrowSign','TitlePanel','TitleName','TitleSub','TitleStart','Keycap','KeyLabel','LevelCard','LevelName','Spirit','Beam','BeamGlow','Spark','Life','PathBar','PathFill','PathGhost','PathHome','Tree','Field','Trees','Hills','Cloud','Sky','SunRays','Rainbow','StormShade','Bolt','Flash','StormCloud','Rain']+CITY_TYPES+LAB_TYPES+FACTORY_TYPES+MOON_TYPES+SHOP_TYPES+['PauseIcon','PauseShade','PausePanel','PauseOption','PauseText','Pet','PetGift','Outfit','Shield','LooseCoin','CoinIcon','CoinText','CoinPlate','ShopSign','ShopSignText']+['Keyboard','Mouse','Audio']
p['layouts']['items']=['Layout 1','Layout 2','Layout 3','Layout 4','Layout 5','Shop','Slots']
save('project.c3proj',p)
print('духов по четвертям пути:',[sum(1 for e in E if q<=e['world']['x']*4/W<q+1) for q in range(4)])
print(f'карта {W}x{H}, деревьев {len(T)}, духов {len(E)}, жителей {len(RESIDENTS)}, облаков {len(CL)}')
