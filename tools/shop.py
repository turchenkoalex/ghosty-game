"""Магазин енота, сцена Shop. Вызывается из build_level.py последним. Цены и описания товаров в scripts/goods.js"""
import copy
from types import SimpleNamespace
from art import C
from shop_art import *

VIEW=854; H=480
ROWS=(('Улучшения',142,('quick','wide','life','bubble','agile')),('Наряды',262,OUTFITS))    # подпись, высота ряда, товары
PANEL_X=584; FIRST_X=392; STEP=96
STALL_X=166; GHOST=(92,268)

def build(ctx):
    g=SimpleNamespace(**ctx); inst=g.inst; T=g.text_inst
    cards=[card(a) for a in(False,True)]; icons={k:([goods(k)],0) for _,_,r in ROWS for k in r}; panel=shop_panel(); stalls={'Back':([stall_back()],0),'Front':([stall_front()],0)}
    buttons={'Buy':([button(150,a) for a in(True,False)],0),'Back':([button(66,False)],0)}
    for n,a in(('ShopCard',{'Default':(cards,0)}),('ShopIcon',icons),('ShopPanel',{'Default':([panel],0)}),('Stall',stalls),('ShopButton',buttons)): g.object_type(n,a)

    ui=[inst('ShopPanel',PANEL_X,239,panel)]
    label=lambda t,x,y,w,size,color=INK,tag='',align='center',h=30:{**(g.text if not label.made else T)('ShopText',x,y,w,h,size,color,t,**({'align':align} if label.made else {})),'tags':tag}
    label.made=False; ui.append(label('Магазин',PANEL_X,48,240,38,'a3563f',h=48)); label.made=True
    ui+=[inst('CoinPlate',776,48,g.CP),inst('CoinIcon',755,48,g.COIN[0]),T('CoinText',805,48,60,34,26,CREAM,'0',align='left')]
    first=True
    for title,y,row in ROWS:
        ui.append(label(title,FIRST_X-44+120,y-60,240,20,'a3563f',align='left'))
        for i,k in enumerate(row):
            x=FIRST_X+i*STEP; ui+=[inst('ShopCard',x,y,cards[0]),inst('ShopIcon',x,y-11,C(40,30),anim=k),(g.text if first else T)('ShopPrice',x,y+31,88,22,17,INK,'0')]; first=False
    ui+=[label('',PANEL_X,332,490,26,tag='name',h=34),label('',PANEL_X,363,490,19,tag='about'),
        inst('ShopButton',406,418,buttons['Back'][0][0],anim='Back'),label('Esc — назад',406,417,130,19),inst('ShopButton',660,418,buttons['Buy'][0][0],anim='Buy'),label('',660,417,290,21,tag='buy')]

    ghost=copy.deepcopy(g.ghost); q=inst('Ghost',0,0,g.SIGN); ghost.update(uid=q['uid'],sid=q['sid'],world={**ghost['world'],'x':GHOST[0],'y':GHOST[1]})
    place=[inst('Stall',STALL_X,286,stalls['Back'][0][0],anim='Back'),inst('Resident',STALL_X+70,292,C(52,62),anim='Raccoon',locked=False),inst('Stall',STALL_X,286,stalls['Front'][0][0],anim='Front')]
    talk=[inst('Bubble',-900,-300,g.BB),inst('BubbleTail',-900,-300,g.TAIL),T('BubbleText',-900,-300,296,62,20,'4a3540'),T('HintText',-900,-300,296,24,16,'a3563f')]
    layout=copy.deepcopy({k:v for k,v in g.layout.items() if k!='layers'}); layout.update(name='Shop',sid=g.sid(),width=VIEW,height=H)
    main=copy.deepcopy(g.main); main.update(sid=g.sid(),instances=[ghost,*g.wardrobe(*GHOST),inst('Spark',-900,-300,g.K,visible=False)])
    back=lambda n,c,p:g.tiles(n,c,p,width=VIEW)
    layout['layers']=[back('Sky',g.S,0),back('Hills',g.HI,.2),back('Trees',g.BT,.5),back('Field',g.F[0],1),g.layer('Stall',1,place),main,g.layer('HUD',0,ui),g.layer('Talk',1,talk)]
    g.save('layouts/Shop.json',layout)
    return ['ShopText','ShopPrice','ShopButton','ShopIcon','ShopCard','ShopPanel','Stall']
