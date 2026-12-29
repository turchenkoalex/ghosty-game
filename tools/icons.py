"""Иконки проекта icons/*.png из первого кадра призрака. Запуск: python3 tools/icons.py"""
import os,struct,zlib
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SIZES={'icon-16':16,'icon-32':32,'icon-64':64,'icon-128':128,'icon-256':256,'icon-512':512,'loading-logo':64}

def read(fn):
    """PNG RGBA 8 бит → строки пикселей"""
    d=open(fn,'rb').read(); i=8; raw=b''
    while i<len(d):
        n,=struct.unpack('>I',d[i:i+4]); t=d[i+4:i+8]; body=d[i+8:i+8+n]; i+=12+n
        if t==b'IHDR':
            w,h,*kind=struct.unpack('>IIBBBBB',body)
            assert kind==[8,6,0,0,0],'нужен RGBA 8 бит'
        if t==b'IDAT': raw+=body
    raw=zlib.decompress(raw); s=w*4; last=bytes(s); rows=[]
    for y in range(h):
        f=raw[y*(s+1)]; line=bytearray(raw[y*(s+1)+1:(y+1)*(s+1)])
        for x in range(s):
            a=line[x-4] if x>3 else 0; b=last[x]; c=last[x-4] if x>3 else 0
            p=a+b-c
            line[x]=(line[x]+(0,a,b,(a+b)//2,min((a,b,c),key=lambda v:abs(p-v)))[f])&255
        last=bytes(line); rows.append([tuple(line[x:x+4]) for x in range(0,s,4)])
    return rows

def write(fn,rows):
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d))
    raw=b''.join(b'\0'+b''.join(map(bytes,r)) for r in rows)
    open(fn,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',len(rows[0]),len(rows),8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))

def scaled(src,size):
    """Крупные размеры целым числом раз с полями, мелкие усреднением"""
    n=len(src)
    if size>=n:
        k=size//n; pad=(size-n*k)//2
        at=lambda v:(v-pad)//k if pad<=v<pad+n*k else None
        return [[src[at(y)][at(x)] if at(x) is not None and at(y) is not None else (0,0,0,0) for x in range(size)] for y in range(size)]
    q=4; out=[]                                  # q×q проб на пиксель
    for y in range(size):
        row=[]
        for x in range(size):
            px=[src[int((y+(j+.5)/q)*n/size)][int((x+(i+.5)/q)*n/size)] for j in range(q) for i in range(q)]
            a=sum(p[3] for p in px)
            row.append((*(round(sum(p[c]*p[3] for p in px)/a) if a else 0 for c in range(3)),round(a/len(px))))
        out.append(row)
    return out

if __name__=='__main__':
    ghost=read(f'{ROOT}/images/ghost-fly-000.png')
    for name,size in SIZES.items(): write(f'{ROOT}/icons/{name}.png',scaled(ghost,size))
