"""Rebuild the baked scenery and material maps with Python, numpy, scipy and opencv."""
import cv2 as cv
import numpy as np
from math import pi
rng=np.random.default_rng(4829)
def sat(x): return np.clip(x,0,1)
def noise(w,h,d,dy=0):
    return cv.resize(rng.standard_normal((max(1,int(h/(dy or d))),max(1,int(w/d))),dtype=np.float32),(w,h), interpolation=cv.INTER_CUBIC)
def mix(a,b,t):return np.float32(a)+(np.float32(b)-np.float32(a))*sat(t)[...,None]
def save(name,a):
    quality={"alloy":80,"ledang":87,"etch":80,"relief":83,"paving":84,"magma":91}
    cv.imwrite('public/'+name+'.webp',np.uint8(np.clip(a,0,255))[:,:,::-1],[cv.IMWRITE_WEBP_QUALITY,quality[name]])
def sky():
    w,h=8192,1560
    u=w/(2*pi)
    x=(np.arange(w,dtype='f')[None,:]-w/2)/u
    y=(h*.61-np.arange(h,dtype='f')[:,None])/u
    n=lambda d:noise(w,h,d,d*.36)
    dist=np.sqrt((x+.133)**2+(y-.164)**2)
    glow=np.exp(-dist*3)
    base=mix([255,144,78],[61,56,83],(y-.017)*3)
    base=mix(base,[21,25,46],(y-.29)*4)
    base=mix(base,[255,194,119],glow*1.28)
    base=mix(base,[255,232,170],glow**3)
    # Cloud banks with a lit lower edge
    clouds=n(480)*.62+n(232)*.56+n(130)*.32+n(65)*.22+n(33)*.15+n(16)*.098+n(8)*.056+n(4)*.035+n(2)*.018
    clouds+=sat((y-.1)*4)*.82-1.8*glow**3
    edge=clouds-np.roll(clouds,-6,axis=0)
    cloudcolor=mix([150,75,72],[32,31,54],(y-.025)*3.4)
    cloudcolor=mix(cloudcolor,[255,137,66],glow**1.9+.16-edge*.42-clouds*.22)
    cloudcolor=mix(cloudcolor,[255,191,104],(.3-clouds)*1.8*glow+sat(-edge*1.6)*glow)
    base=mix(base,cloudcolor,(clouds+.36)*1.12)
    base+=np.array([60,60,52])*(glow[...,None]**4)
    base=mix(base,[255,253,225],(.042-dist)*1400)
    # Receding ridges, fine tree silhouettes and low lying fog
    for i in range(6):
        ridge=sum(noise(w,1,d)*d**.8 for d in [560,220,120,52,25,12,6,3,1])/3600
        level=.112-.032*i
        peak=np.maximum(0,.218-abs(x+.405)*.78) if i==1 else 0
        ridge=ridge*(.89+.11*i)+level+peak
        ridge-=np.exp(-((x+.133)*8)**2)*.064
        mask=sat((ridge-y)*u)
        tint=mix([148,79,80],[29,25,44],np.array(i/4.5))
        light=mix(tint,[255,168,97],glow*(1.17-.19*i))
        detail=noise(w,h,38,110)*.02+n(180)*.04+n(60)*.019
        layer=mix(light,[255,164,111],(.8-.08*i)*sat((ridge-y)*9+detail*3)*(.4+.6*glow))
        base=mix(base,layer,mask)
    base+=n(1)[...,None]*1.55
    base[:,:68]=mix(base[:,-1:],base[:,:68],sat(np.arange(68)/68))
    save('ledang',base)
def normals(height,strength):
    y,x=np.gradient(height*strength)
    a=np.dstack((-x,y,np.ones_like(x)))
    return 127.5+127.5*a/np.sqrt(np.sum(a*a,axis=-1,keepdims=True))
def details():
    s=1024
    n=lambda d:noise(s,s,d)
    m=n(128)*.32+n(48)*.3+n(20)*.23+n(9)*.16+n(4)*.22+n(1)*.25
    scratches=np.zeros_like(m)
    for i in range(1700):
        x,y=rng.integers(0,s,2)
        cv.line(scratches,(x,y),(x+int(rng.normal()*26),y+int(rng.normal()*26)),float(rng.uniform(-1,.55)),1)
    m+=scratches*.6
    save('alloy',mix([52,44,39],[251,244,221],.61+m*.39))
    save('etch',normals(m, .54))
def floor():
    s=3072
    n=lambda d:noise(s,s,d)
    # 24 metres of paving
    x,y=np.meshgrid((np.arange(s,dtype='f')-s/2)/128,(np.arange(s,dtype='f')-s/2)/128)
    grit=n(1)
    rock=n(140)*.5+n(52)*.45+n(23)*.37+n(11)*.32+n(5)*.28+n(2)*.24+grit*.16
    chip=sat((n(5)+rock+grit*.6-1.2)*.55)
    warp=rock*.005+chip*.005
    r=np.hypot(x,y)
    a=np.arctan2(x,y)
    row=np.floor((r+warp)*1.4)
    count=4+np.floor(row*1.55)*4
    col=(a/pi*.5+row*.139)*count+warp
    edge=np.minimum(np.abs((r+warp)*1.4-np.round((r+warp)*1.4))*.714,np.abs(col-np.round(col))*6.283*r/count)
    block=rng.uniform(-1,1,(40,181)).astype('f')[row.astype(int),np.floor(col).astype(int)%181]
    bevel=sat((edge-.002-chip*.006)*36)
    seam=.32+.68*sat(edge*58)
    lum=seam*(.47+block*.078+rock*.071-chip*.12+grit*.027)
    height=bevel*2.6+block+rock*.53-chip*.66+grit*.034
    gold=np.zeros_like(r)
    def line(v,t=.012):
        np.maximum(gold,sat((t-abs(v))*160+.5),out=gold)
    for rad in [1.428,3.57,6.43,10.71]:
        b=r-rad
        for delta in [-.19,-.15,.15,.19]: line(b+delta,.014)
        f=abs(np.mod(a*round(rad*5)/pi,1)-.5)
        line(abs(b)-(.122-.45*f),.014)
        line(abs(b)-.28*f,.009)
        line(abs(b)-.036+.3*f,.024)
    for k in range(2):
        petal=np.abs(np.cos(a*8+k*pi/2))
        for delta in [0,.08,.27]:
            line(r-1.56-(1.74-delta-.52*k)*petal**3,.02)
    line(r-.96,.04)
    line(r-1.04,.012)
    line(r-.78*abs(np.sin(a*4)),.025)
    gold*=sat(1-.84*chip+rock*.31)*seam
    height+=gold*.82
    stone=mix([11,10,14],[133,136,152],lum)
    stone=mix(stone,[171,121,60],gold*.92)
    # Broken radial faults cut through the inlay
    fiss=np.zeros_like(r)
    def crack(x,y,angle,length,width,depth):
        end=angle
        for j in range(int(length)):
            q=end+rng.normal()*.63
            end=end*.8+angle*.2+rng.normal()*.116
            xx=x+np.sin(q)*13
            yy=y+np.cos(q)*13
            cv.line(fiss,(int(x),int(y)),(int(xx),int(yy)),1.,max(1,int(width*rng.uniform(.4,1.68))))
            if depth>0 and rng.random()<.072:crack(xx,yy,q+rng.uniform(-1.35,1.35),rng.uniform(5,31),width*.48,depth-1)
            x,y=xx,yy
            width*=.993
    for i in range(23):
        ang=i*6.28/23+.02
        crack(s/2+np.sin(ang)*1500,s/2+np.cos(ang)*1500,ang+pi,rng.uniform(43,106),rng.uniform(5,11),2)
    fiss=cv.remap(fiss,x*128+s/2+rock*3.5,y*128+s/2+n(5)*2,cv.INTER_LINEAR)
    fault=cv.dilate(fiss,np.ones((11,11),'f'))
    height-=fault*.67+fiss
    stone*=1-fault[...,None]*.66
    save('paving',stone)
    save('relief',normals(height,1.5))
    hot=fiss*sat(.66+rock*.32+grit*.26)
    surround=cv.GaussianBlur(hot,(31,31),6)
    red=sat(hot*1.83+surround*.59)
    save('magma',255*np.dstack((red,hot**1.9*.57+surround*.029,hot**3*.078)))
if __name__=='__main__':
    sky()
    details()
    floor()
