"""Пересобирает уровень: графику фона, деревья, духов и слои Layout 1.
Запуск из корня проекта: python3 tools/build_level.py
Объект Ghost и его настройки сохраняются, остальное на сцене создаётся заново."""
import json,random,copy,glob,os
from art import *

CHUNKS=15                       # длина карты в кусках поля (1712 px каждый)
FIRST_SPIRIT=1100               # px от начала карты до первого духа
SPIRIT_GAP=(950,430)            # расстояние между духами в начале и в конце
W=CHUNKS*FIELD_W*2; H=480; VIEW=854
rnd=random.Random(2026)
sid=lambda:rnd.randrange(10**14,10**15)
load=lambda p:json.load(open(p))
def save(p,o): open(p,'w',newline='').write(json.dumps(o,indent='\t',ensure_ascii=False))

def object_type(name,anims,origin=(.5,.5)):
    """anims: {имя: (кадры, скорость)}"""
    for f in glob.glob(f'images/{name.lower()}-*.png'): os.remove(f)
    items=[]
    for an,(frames,speed) in anims.items():
        for i,c in enumerate(frames): c.save(f'images/{name.lower()}-{an.lower()}-{i:03}.png')
        items.append({"frames":[{"width":c.w,"height":c.h,"originX":origin[0],"originY":origin[1],"originalSource":"","exportFormat":"lossless","exportQuality":.8,"fileType":"image/png","imageSpriteId":rnd.randrange(10**5,7*10**6),"useCollisionPoly":True,"duration":1,"tag":""} for c in frames],"sid":sid(),"name":an,"isLooping":speed>0,"isPingPong":False,"repeatCount":1,"repeatTo":0,"speed":speed})
    save(f'objectTypes/{name}.json',{"name":name,"plugin-id":"Sprite","sid":sid(),"isGlobal":False,"editorNewInstanceIsReplica":True,"instanceVariables":[],"behaviorTypes":[],"effectTypes":[],"animations":{"items":items,"subfolders":[]}})

layout=load('layouts/Layout 1.json')
all_inst=[i for l in layout['layers'] for i in l['instances']]
ghost=next(i for i in all_inst if i['type']=='Ghost')
main=next(l for l in layout['layers'] if l['name']=='Layer 0')
uid=100
def inst(name,x,y,c,anim='Default',frame=0,origin=(.5,.5),visible=True,locked=True):
    global uid; uid+=1
    return {"type":name,"properties":{"initially-visible":visible,"initial-animation":anim,"initial-frame":frame,"enable-collisions":False,"live-preview":False},"uid":uid,"sid":sid(),"tags":"","instanceVariables":{},"behaviors":{},"showing":True,"locked":locked,"world":{"x":x,"y":y,"width":c.w*2,"height":c.h*2,"originX":origin[0],"originY":origin[1],"color":[1,1,1,1],"z":0,"angle":0}}
def layer(name,parallax,instances):
    l=copy.deepcopy(main); l.update(name=name,sid=sid(),parallaxX=parallax,parallaxY=1 if parallax else 0,isTransparent=name!='Sky',isInitiallyInteractive=False,instances=instances); return l
def tiles(name,c,parallax,frames=1):
    need=VIEW+parallax*(W-VIEW); n=math.ceil(need/(c.w*2))
    return layer(name,parallax,[inst(name,c.w*(2*i+1),c.h,c,frame=i%frames) for i in range(n)])

# ---- графика
S=sky(); clouds=[cloud(*a) for a in((92,30,3),(64,22,5),(44,16,9))]; HI=hills(); BT=back_trees(); F=[field() for _ in range(3)]
trees=[front_tree(h,k,p) for h,k,p in((96,'round',0),(102,'round',1),(94,'round',2),(100,'round',0),(98,'round',2),(104,'round',1),(74,'pine',0),(82,'pine',1),(90,'pine',0),(66,'pine',2),(66,'round',1),(72,'round',2))]
spirits={k:[spirit(k.lower(),i) for i in range(8)] for k in('Wolf','Hare','Owl')}
beams=[beam(i) for i in range(4)]; glows=[glow(i) for i in range(4)]; L=life(); K=spark()
for n,a in {'Sky':([S],0),'Cloud':(clouds,0),'Hills':([HI],0),'Trees':([BT],0),'Field':(F,0),'Life':([L],0),'BeamGlow':(glows,16),'Spark':([K],0)}.items(): object_type(n,{'Default':a})
object_type('Tree',{'Default':(trees,0)},(.5,1))
object_type('Beam',{'Default':(beams,16)},(0,.5))
object_type('Spirit',{k:(v,8) for k,v in spirits.items()})

# ---- где дух полностью скрыт кроной: {(дерево, зверь): (dx, dy)} от основания дерева
hide={}
for t,c in enumerate(trees):
    for k,v in spirits.items():
        m={(x,y) for f in v for y in range(44) for x in range(40) if f.p[y][x]}; m|={(39-x,y) for x,y in m}
        best=(0,0,0)
        for dx in range(-14,15,2):
            for cy in range(20,c.h-20,2):
                n=0
                for x,y in m:
                    X=x-20+dx+c.w//2; Y=y-22+cy
                    n+=0<=X<c.w and 0<=Y<c.h and c.p[Y][X] is not None
                if n/len(m)>best[0]: best=(n/len(m),dx,cy-c.h)
        if best[0]>=.97: hide[t,k]=best[1:]
print('укрытий:',len(hide),'деревья:',sorted({t for t,_ in hide}))

# ---- расстановка деревьев и духов
T=[];E=[];x=14;prev=None;next_spirit=FIRST_SPIRIT
while x<W/2-10:
    t=rnd.choice([i for i in range(len(trees)) if i!=prev]); 
    kinds=[k for k in spirits if (t,k) in hide]
    if x*2>=next_spirit and not kinds: t=rnd.choice(sorted({a for a,_ in hide}-{prev})); kinds=[k for k in spirits if (t,k) in hide]
    y=ground(x%FIELD_W)+11; T.append(inst('Tree',x*2,y*2,trees[t],frame=t,origin=(.5,1)))
    if x*2>=next_spirit:
        k=rnd.choice(kinds); dx,dy=hide[t,k]
        E.append(inst('Spirit',(x+dx)*2,(y+dy)*2,spirits[k][0],anim=k,locked=False))
        next_spirit=x*2+SPIRIT_GAP[0]+(SPIRIT_GAP[1]-SPIRIT_GAP[0])*x*2/W
    prev=t; x+=rnd.randint(46,112)

# ---- облака: равномерно со случайным сдвигом
CL=[];x=80
while x<VIEW+.1*(W-VIEW)+100:
    f=rnd.randrange(3); CL.append(inst('Cloud',x,rnd.randint(28,90)*2,clouds[f],frame=f,locked=False)); x+=rnd.randint(170,330)

ghost['uid']=0
main['instances']=[inst('Beam',-900,-300,beams[0],origin=(0,.5),visible=False),ghost,inst('BeamGlow',-900,-300,glows[0],visible=False),inst('Spark',-900,-300,K,visible=False)]
layout['layers']=[tiles('Sky',S,0),layer('Clouds',.1,CL),tiles('Hills',HI,.2),tiles('Trees',BT,.5),tiles('Field',F[0],1,3),layer('Spirits',1,E),layer('FrontTrees',1,T),main,layer('HUD',0,[inst('Life',34+i*42,34,L) for i in range(3)])]
layout['width']=W; layout['height']=H
save('layouts/Layout 1.json',layout)

# ---- глобальные объекты и список проекта
for n,u in(('Keyboard',1),('Mouse',2)): save(f'objectTypes/{n}.json',{"name":n,"plugin-id":n,"sid":sid(),"singleglobal-inst":{"type":n,"properties":{},"uid":u,"sid":sid(),"tags":""}})
p=load('project.c3proj')
if not any(a['id']=='Mouse' for a in p['usedAddons']): p['usedAddons'].append({"type":"plugin","id":"Mouse","name":"Mouse","author":"Scirra","bundled":False})
p['objectTypes']['items']=['Ghost','Spirit','Beam','BeamGlow','Spark','Life','Tree','Field','Trees','Hills','Cloud','Sky','Keyboard','Mouse']
save('project.c3proj',p)
print(f'карта {W}x{H}, деревьев {len(T)}, духов {len(E)}, облаков {len(CL)}')
