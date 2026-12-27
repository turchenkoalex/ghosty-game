"""Однорукий бандит, сцена Slots, вход из магазина. Вызывается из build_level.py после магазина. Шансы и призы в scripts/slots.js"""
import copy
from types import SimpleNamespace
from art import C
from slots_art import *
from shop_art import button

VIEW=854; H=480
MACHINE=(330,272); TOP=(MACHINE[0]-170,MACHINE[1]-155)      # центр и левый верхний угол автомата
PANEL=(724,246)
PAYS=(('Star','40'),('Ghost','12'),('Coin','6'),('Mushroom','3'),('Pair','1'),('Gift','наряд, луч'))    # числа как в PAYS (scripts/slots.js)

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; T=g.text_inst; C0=lambda *n:C(*n)
    fronts=[machine_front(i) for i in range(2)]; back=machine_back(); levers=[lever(i) for i in range(5)]; panel=pay_panel(); signs={k:([symbol(k)],0) for k in SYMBOLS}
    for n,a in(('SlotMachine',{'Default':(fronts,3)}),('SlotBack',{'Default':([back],0)}),('SlotLever',{'Default':(levers,0)}),('SlotSymbol',signs),('SlotPanel',{'Default':([panel],0)})): g.object_type(n,a)
    tag=lambda i,t:{**i,'tags':t}; label=lambda t,x,y,w,size,color=INK,name='',align='center':tag(T('ShopText',x,y,w,30,size,color,t,align=align),name)
    reel_y=TOP[1]+(HOLE_Y+HOLE_H//2)*2
    reels=[inst('SlotBack',MACHINE[0],reel_y,back)]
    for r,h in enumerate(HOLES):
        for k in range(3): reels.append(tag(inst('SlotSymbol',TOP[0]+(h+HOLE_W//2)*2,reel_y+(k-1)*72,C0(32,32),anim=SYMBOLS[(r*2+k)%4],locked=False),f'reel{r}'))
    # ---- таблица выигрышей
    ui=[inst('SlotPanel',*PANEL,panel),label('Выигрыши',PANEL[0],PANEL[1]-146,200,24,'a3563f')]
    for i,(k,v) in enumerate(PAYS):
        y=PANEL[1]-172+(28+i*23+12)*2
        for q in range(3):
            if k=='Pair' and q==2: ui.append(label('+ любой',PANEL[0]-8,y,76,15)); continue
            s=inst('SlotSymbol',PANEL[0]-86+q*30,y,C0(32,32),anim='Mushroom' if k=='Pair' else k); s['world'].update(width=32,height=32); ui.append(tag(s,'pay'))
        if k=='Gift': ui.append(label(v,PANEL[0]+56,y,100,17,'a3563f'))
        else:
            q=inst('CoinIcon',PANEL[0]+82,y,C0(18,18)); q['world'].update(width=36,height=36)
            ui+=[label(v,PANEL[0]+42,y,50,25,'a3563f')]; ui.append(tag({**q,'type':'LooseCoin'},'pay'))
    ui+=[inst('CoinPlate',776,33,g.CP),inst('CoinIcon',755,33,C0(18,18)),T('CoinText',805,33,60,34,26,'fff6e4','0',align='left'),
        inst('ShopButton',80,452,button(66,False),anim='Back'),label('Esc — назад',80,451,130,19),*[q for x,k in((286,'act'),(554,'five')) for q in(tag(inst('ShopButton',x,452,button(128,True),anim='Bet'),k),label('',x,451,250,21,name=k))]]

    ghost=copy.deepcopy(g.ghost); q=inst('Ghost',0,0,g.SIGN); ghost.update(uid=q['uid'],sid=q['sid'],world={**ghost['world'],'x':585,'y':200})
    away=lambda n,c,**k:inst(n,-900,-300,c,visible=False,**k)
    place=[inst('Resident',82,372,C0(52,62),anim='Raccoon',locked=False),*reels,inst('SlotMachine',*MACHINE,fronts[0]),inst('SlotLever',TOP[0]+340+32,TOP[1]+150,levers[0],locked=False)]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'}); layout.update(name='Slots',sid=g.sid(),width=VIEW,height=H)
    main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=[*g.dressed(ghost),away('Spark',g.K),tag(away('LooseCoin',C0(18,18)),'flying'),away('Halo',C0(64,64)),tag(away('ShopIcon',C0(40,30),anim='scarf'),'prize')])
    tile=lambda n,c,p:g.tiles(n,c,p,width=VIEW)
    layout['layers']=[tile('Sky',g.S,0),tile('Hills',g.HI,.2),tile('Trees',g.BT,.5),tile('Field',g.F[0],1),g.layer('Machine',1,place),g.layer('HUD',0,ui),main,g.layer('Talk',1,talk)]
    g.save('layouts/Slots.json',layout)
    return ['SlotSymbol','SlotLever','SlotMachine','SlotBack','SlotPanel']
