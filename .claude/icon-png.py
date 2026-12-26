"""Erzeugt die App-Symbole (PNG) aus icon.svg, ohne Transparenz-Ebene. Aufruf im Projektordner: python3 .claude/icon-png.py"""
import subprocess,struct,zlib,tempfile
ordner=tempfile.mkdtemp()
for n,f in((180,'apple-touch-icon'),(192,'icon-192'),(512,'icon-512')):
    t=ordner+'/y.bmp'
    subprocess.run(['sips','-s','format','bmp','-z',str(n),str(n),'icon.svg','--out',t],check=True,capture_output=True)
    b=open(t,'rb').read();o=struct.unpack('<I',b[10:14])[0];w,h,_,bp=struct.unpack('<iiHH',b[18:30]);k=bp//8;s=(w*k+3)//4*4;H=abs(h)
    raw=b''
    for y in range(H):
        i=o+((H-1-y) if h>0 else y)*s; r=b[i:i+w*k]
        out=bytearray(w*3); out[0::3]=r[2::k]; out[1::3]=r[1::k]; out[2::3]=r[0::k]; raw+=b'\0'+out
    c=lambda T,d:struct.pack('>I',len(d))+T+d+struct.pack('>I',zlib.crc32(T+d))
    open(f+'.png','wb').write(b'\x89PNG\r\n\x1a\n'+c(b'IHDR',struct.pack('>IIBBBBB',w,H,8,2,0,0,0))+c(b'sRGB',b'\0')+c(b'IDAT',zlib.compress(raw,9))+c(b'IEND',b''))
