"""Trois instrus de battle, composées et synthétisées ici (aucun échantillon extérieur)."""
import numpy as np, subprocess, soundfile as sf, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR=44100; rng=np.random.default_rng(7)
T=lambda n:np.arange(int(n))/SR
flt=lambda x,f,k,o=2:sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
env=lambda n,d:np.exp(-T(n)/d)
def kick(d=.42,f=48,p=130,g=1): t=T(d*SR); ph=2*np.pi*(f*t+p*.028*(1-np.exp(-t/.028))); x=np.sin(ph)*np.exp(-t/(d*.34)); x[:int(.004*SR)]+=rng.normal(size=int(.004*SR))*.35; return np.tanh(x*2.2)*g
def snare(d=.26,tone=185): t=T(d*SR); n=flt(rng.normal(size=len(t)),[1100,9000],'bp'); return np.tanh((n*np.exp(-t/.07)*1.1+np.sin(2*np.pi*(tone*t+4*(1-np.exp(-t/.02))))*np.exp(-t/.06)*.9)*1.6)*.75
def clap(): 
    n=int(.28*SR); x=np.zeros(n)
    for o in (0,.011,.021,.03): i=int(o*SR); x[i:]+=flt(rng.normal(size=n-i),[900,6500],'bp')*np.exp(-T(n-i)/(.012 if o<.03 else .085))
    return x*.7
def hat(d=.05,g=1): n=int((d*4)*SR); return flt(rng.normal(size=n),7200,'hp')*env(n,d*.55)*g*.55
def saw(f,n,det=(0,)): 
    t=T(n); return sum(2*((f*2**(c/1200)*t+rng.random())%1)-1 for c in det)/len(det)
def sweep(x,f0,f1,d):
    out=np.zeros_like(x); k=6; seg=len(x)//k+1
    for i in range(k): 
        y=flt(x,max(80,f1+(f0-f1)*np.exp(-i*seg/SR/d)),'lp'); w=np.clip(1-abs(np.arange(len(x))/seg-i-.5),0,1); w=w if 0<i<k-1 else np.where((np.arange(len(x))/seg<.5) if i==0 else (np.arange(len(x))/seg>k-.5),1,w); out+=y*w
    return out
def bell(f,d): t=T(d*SR); return (np.sin(2*np.pi*f*t+2.2*np.sin(2*np.pi*f*3.5*t)*np.exp(-t/.12))+.35*np.sin(2*np.pi*f*2*t))*np.exp(-t/(d*.32))
def e808(f,d,to=None): t=T(d*SR); fr=np.full(len(t),f) if to is None else f*(to/f)**np.clip((t-d*.55)/(d*.3),0,1); x=np.sin(2*np.pi*np.cumsum(fr)/SR+3*np.exp(-t/.02)); return np.tanh(x*2.8)*np.minimum(1,(d-t)/.03)*np.exp(-t/(d*1.4))
def pluck(f,d): n=int(d*SR); return sweep(saw(f,n,(-7,0,6)),4200,500,.09)*env(n,d*.4)
def verb(x,d=1.6): n=int(d*SR); ir=np.stack([flt(rng.normal(size=n),5200,'lp')*np.exp(-T(n)/(d*.22)) for _ in 'lr'],1); return np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in (0,1)],1)*.035
N=lambda m:440*2**((m-69)/12)
class Mix:
    def __init__(s,bpm,bars): s.b=60/bpm; s.n=int(bars*4*s.b*SR); s.dry=np.zeros((s.n+SR*4,2)); s.wet=np.zeros_like(s.dry); s.kicks=[]; s.low=np.zeros_like(s.dry)
    def add(s,x,beat,g=1,pan=0,wet=0,low=False):
        i=int(beat*s.b*SR); m=min(len(x),len(s.dry)-i)
        if i<0 or m<=0: return
        st=np.stack([x[:m]*np.sqrt(.5-pan/2),x[:m]*np.sqrt(.5+pan/2)],1)*g*1.414
        (s.low if low else s.dry)[i:i+m]+=st
        if wet: s.wet[i:i+m]+=st*wet
    def out(s,name,duck=.55,rep=1):
        d=np.ones(len(s.dry))
        for k in s.kicks: i=int(k*s.b*SR); L=int(.22*SR); d[i:i+L]=np.minimum(d[i:i+L],1-duck*(1-np.linspace(0,1,L)**.6))[:len(d[i:i+L])]
        x=s.dry+s.low*d[:,None]*.72+verb(s.wet)
        # équilibre pour haut-parleur de téléphone : grave contenu, présence relevée
        lo=np.stack([flt(x[:,c],140,'lp') for c in (0,1)],1); hi=np.stack([flt(x[:,c],1500,'hp') for c in (0,1)],1); x=x-.38*lo+.75*hi
        # la fin déborde sur le début : boucle sans coupure
        x[:len(x)-s.n]+=x[s.n:]; x=x[:s.n]
        x=np.tanh(x/np.percentile(abs(x),99.7)*1.05); x*=.89/abs(x).max()
        pad=int(.25*SR); y=np.concatenate([x[-pad:],x,x[:pad]])
        sf.write(f'/tmp/{name}.wav',y,SR); subprocess.run(f'ffmpeg -y -loglevel error -i /tmp/{name}.wav -b:a 112k site/son/{name}.mp3',shell=True,check=True)
        X=abs(np.fft.rfft(x.mean(1)))**2; f=np.fft.rfftfreq(len(x),1/SR); tot=X.sum(); print(name,round(len(x)/SR,2),'s rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'dB bas/med/aigu',[round(float(X[(f>=a)&(f<b)].sum()/tot),2) for a,b in((20,150),(150,2000),(2000,16000))])
def bitume():
    m=Mix(91,16); sw=.07; ch=[[57,60,64,67],[53,57,60,64],[50,53,57,60],[52,56,59,62]]
    for bar in range(16):
        o=bar*4; c=ch[bar%4]
        for b in ([0,1.75,2.5] if bar%2==0 else [0,.75,2.5,3.25]): m.add(kick(),o+b+(sw if b%1 in(.25,.75) else 0),.95); m.kicks.append(o+b)
        for b in (1,3): m.add(snare(),o+b,.8,0,.35); m.add(clap(),o+b,.25,.1,.4)
        for i in range(8): m.add(hat(.035 if i%4!=3 else .1,.7 if i%2 else 1),o+i*.5+(sw if i%2 else 0),.34,.25)
        for i,n in enumerate(c): m.add(sweep(saw(N(n),int(3.6*m.b*SR),(-9,0,8)),1500,420,.5)*env(int(3.6*m.b*SR),1.1),o+.02*i,.13,(-.5,.4,-.2,.5)[i],.5,True)
        for b,k in ((0,0),(1.5,0),(2.5,7),(3.5,-2)): m.add(np.tanh(np.sin(2*np.pi*N(c[0]-24+k)*T(.5*m.b*SR))*1.8+.3*saw(N(c[0]-24+k),int(.5*m.b*SR)))*np.minimum(1,(.5*m.b-T(.5*m.b*SR))/.02),o+b,.5,0,0,True)
        if bar>=4:
            for b,k in (((0,12),(.75,15),(1.5,12),(2.5,10)) if bar%2==0 else ((0,7),(1.5,10),(2.25,12),(3,7))): m.add(bell(N(57+k),1.1),o+b,.16,-.3,.7)
        if bar%8==7:
            for i in range(4): m.add(snare(.16),o+3+i*.25,.3+.12*i,0,.2)
    m.out('bitume')
def beton():
    m=Mix(142,32); R=[33,33,36,31]; mel=[69,72,71,69,64,None,69,76]
    for bar in range(32):
        o=bar*4; r=R[(bar//2)%4]; drop=bar>=4
        if drop:
            for b in ((0,1.5,2.75) if bar%2==0 else (0,.75,2.5)): m.add(kick(.3,52),o+b,.85); m.kicks.append(o+b); 
            m.add(e808(N(r),1.9*m.b if bar%2 else 1.4*m.b),o,.62,0,0,True); m.add(e808(N(r),1.2*m.b,N(r+(12 if bar%4==3 else 5))),o+2.5,.6,0,0,True)
            m.add(clap(),o+2,.8,0,.5); m.add(snare(.2,210),o+2,.35)
            i=0.
            while i<4:
                roll=(bar%4==1 and 3<=i<3.5) or (bar%4==3 and 1<=i<1.5); st=.125 if roll else (1/6*1. if bar%8==6 and i>=2 else .5); m.add(hat(.025,.85),o+i,.36,.2+.3*np.sin(i*3)); i+=st
            if bar%4==2: m.add(hat(.22,1),o+3.5,.4,-.3,.2)
        for i,n in enumerate(mel):
            if n and (bar%8<6 or i%2==0): m.add(bell(N(n+(0 if (bar//2)%4!=3 else -1)),1.),o+i*.5,.17,.35*(-1)**i,.8)
        if bar%2==0: 
            for k,p in ((0,-.6),(7,.6),(12,0)): m.add(flt(saw(N(r+24+k),int(7.9*m.b*SR),(-14,0,13)),900,'lp')*np.minimum(1,T(7.9*m.b*SR)/.4)*np.minimum(1,(7.9*m.b-T(7.9*m.b*SR))/.4),o,.13,p,.5,True)
    m.out('beton',.6)
def arene():
    m=Mix(172,32); R=[40,40,43,38]
    for bar in range(32):
        o=bar*4; r=R[(bar//2)%4]
        for b in (0,2.5): m.add(kick(.24,55),o+b,.9); m.kicks.append(o+b)
        for b in (1,3): m.add(snare(.2,205),o+b,.85,0,.25)
        for i in range(8): m.add(hat(.028,1 if i%2 else .7),o+i*.5,.32,.25)
        for b in (1.75,2.25,3.75): m.add(snare(.08,240),o+b,.16,-.2)
        # basse grognante, modulée
        for b,l,k in ((0,1.4,0),(1.5,.9,0),(2.5,.7,3),(3.25,.7,-2)):
            n=int(l*m.b*SR); t=T(n); x=np.tanh((saw(N(r+k),n,(-12,0,11))+np.sin(2*np.pi*N(r+k-12)*t))*1.6); w=.5+.5*np.sin(2*np.pi*t/(m.b*(.5 if bar%2 else .333))); x=flt(x,380,'lp')+flt(x,[400,2200],'bp')*w*.9; m.add(x*np.minimum(1,(l*m.b-t)/.02),o+b,.42,0,0,True)
        for k,p in ((12,-.5),(19,.5),(24,-.2),(27,.3)):
            if bar%2==0:
                for b in (0,.75,1.5,3,4.5,5.25,6): m.add(pluck(N(r+k+12),.32),o+b,.15,p,.7)
        if bar>=8:
            for i,n in enumerate((0,7,12,15,14,12,7,10)): 
                if (i+bar)%3: m.add(pluck(N(r+n+24),.2),o+i*.5,.13,.4*(-1)**i,.5)
    m.out('arene',.5)
{'bitume':bitume,'beton':beton,'arene':arene}[sys.argv[1]]()
