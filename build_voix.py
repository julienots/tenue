"""Speaker et foule. Voix : UPMC Pierre / SIWIS (jeux de données CC BY-SA 4.0 et CC BY 4.0) via Piper."""
from piper import PiperVoice, SynthesisConfig
import numpy as np, json, subprocess, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
import os
R=os.environ.get('VOIX_DIR','assets/voix')+'/'; SR=32000
def load(v):
    d=f'{R}fr_FR-{v}-medium/vits-piper-fr_FR-{v}-medium/fr_FR-{v}-medium.onnx'
    return PiperVoice.load(d,d+'.json')
U,W=load('upmc'),load('siwis')
def say(t,txt,sid,sp):
    c=SynthesisConfig(speaker_id=sid if t is U else None,length_scale=1/sp,noise_scale=.8,noise_w_scale=.9)
    x=np.concatenate([k.audio_float_array for k in t.synthesize(txt,c)]).astype(np.float32)
    x=resample_poly(x,SR,t.config.sample_rate)
    i=np.where(abs(x)>.012)[0]; return x[max(0,i[0]-300):i[-1]+900] if len(i) else x
def pitch(x,k): n=int(len(x)/k); return np.interp(np.arange(n)*k,np.arange(len(x)),x).astype(np.float32)
L={
 'c1':"Bienvenue au contest du quartier ! Seize athlètes, une seule barre, et tout le monde vous regarde !",
 'c2':"Bienvenue à l'open du littoral ! Le sable est chaud, les athlètes aussi !",
 'c3':"Bienvenue aux finales nationales ! Ce soir, sur ce toit, on couronne le champion de France !",
 'c4':"Mesdames et messieurs, bienvenue au championnat du monde ! Les seize meilleurs de la planète sont là !",
 'libre':"Allez, on se met en place ! Un contre un, que le meilleur gagne !",
 'qualif':"Place aux qualifications ! Seize athlètes, huit places !",'quart':"Quart de finale !",'demi':"Demi-finale ! Plus que quatre athlètes !",'finale':"C'est la finale ! Tout se joue maintenant !",
 'moi':"C'est au tour du challenger !",'go':"Trois ! Deux ! Un ! C'est parti !",'bruit':"Faites du bruit !",'dix':"Dix secondes !",'temps':"Temps !",
 'juges':"Les juges, à vous !",'gagne':"Victoire du challenger ! Faites du bruit !",'perd':"C'est terminé pour le challenger. On l'applaudit bien fort !",'egal':"Égalité ! Passage décisif !",
 'qualifie':"Le challenger est qualifié !",'elimine':"Le challenger est éliminé.",'champion':"Et nous avons un nouveau champion !",
 'h1':"Oh ! Regardez-moi ça !",'h2':"Quelle ligne !",'h3':"Il tient ! Il tient !",'h4':"C'est propre !",'h5':"Incroyable !",'h6':"Mais c'est de la folie !",'h7':"Mais comment il fait ça ?",'h8':"Oh là là ! Quelle force !",
 'k1':"Quel combo !",'k2':"Il enchaîne ! Il ne s'arrête plus !",'k3':"Il ne descend pas !",
 'f1':"Aïe !",'f2':"Oh non ! Il lâche !",'f3':"Dommage ! Il repart !",'t1':"Il tremble ! Il tremble !",'t2':"Il est au bout, encouragez-le !",
 'x_fl':"Frontte lévère !",'x_bl':"Bak lévère !",'x_pl':"Foule planche !",'x_malt':"La maltaise !",'x_sat':"Le satte ! Il a sorti le satte !",'x_croix':"La croix de fer !",'x_vic':"La victorienne !",'x_hs':"L'équilibre !",
 'x_mu':"Mosseul eupe !",'x_90':"Quatre-vingt-dix degrés !",'x_press':"La presse !",'x_push':"Des pompes en planche !",'x_pull':"Des tractions en frontte !",'x_bras':"Sur un seul bras !",'x_2f':"Sur deux doigts !",'x_th':"Sur les pouces !",
 'x_giant':"Le grand tour !",'x_360':"Trois cent soixante !",'x_manna':"La manna !",'x_salto':"Le salto !",
 'x_rep':"Il les enchaîne !",
}
for k,n in dict(noa='Noa Ferrère',idris='Idriss Kané',milo='Milo Garnier',tarek='Tarek Sellami',luca='Luca Moretti',yanis='Yaniss Delorme',sven='Svène Aldal',kofi='Kofi Mensa',dario='Dario Vidal',jun='Djoune Ayachi',titan='Aurèle Brandte').items():
    L['n_'+k]=f"{n} !"; L['g_'+k]=f"Victoire de {n} !"
hp=butter(2,150,'hp',fs=SR,output='sos'); pres=butter(1,[1800,5200],'bp',fs=SR,output='sos')
rng=np.random.default_rng(4)
def mc(x):
    # sono : voix poussée, compressée, légère saturation
    x=pitch(x,1.05); x=sosfilt(hp,x); x=x+.7*sosfilt(pres,x)
    e=np.sqrt(np.convolve(x*x,np.ones(480)/480,'same'))+1e-3; x=x/np.maximum(e,.05)**.55
    x=np.tanh(x/np.abs(x).max()*2.6); return x*.8/np.abs(x).max()
clips={k:mc(say(U,t,1,1.12)) for k,t in L.items()}
# foule : des dizaines de voix superposées
base={w:[say(U,t,s,sp) for t in ts for s in (0,1) for sp in (.85,1.1)]+[say(W,t,0,sp) for t in ts for sp in (.8,1.05)] for w,ts in dict(allez=['Allez !','Allez allez !'],ouais=['Ouais !','Ouaiiis !','Oh oui !'],oh=['Oh !','Oooh !'],aie=['Ah non !','Ooooh !']).items()}
def crowd(src,n,spread,dur,seed):
    r=np.random.default_rng(seed); out=np.zeros((int(dur*SR)),np.float32)
    for _ in range(n):
        x=pitch(src[r.integers(len(src))],r.uniform(.74,1.22)); x=x/(abs(x).max()+1e-6)*r.uniform(.2,1)
        i=int(abs(r.normal(0,spread))*SR); m=min(len(x),len(out)-i)
        if m>0: out[i:i+m]+=x[:m]
    ir=r.normal(size=int(.9*SR))*np.exp(-np.arange(int(.9*SR))/SR*6.5); w=fftconvolve(out,ir)[:len(out)]
    out=out/abs(out).max()+.55*w/abs(w).max(); out*=np.minimum(1,(len(out)-np.arange(len(out)))/(.5*SR)); return (out/abs(out).max()*.85).astype(np.float32)
clips['c_ouais']=crowd(base['ouais'],150,.45,3,1); clips['c_ouais2']=crowd(base['ouais']+base['allez'],220,.8,4,2)
clips['c_oh']=crowd(base['oh'],120,.16,2,3); clips['c_aie']=crowd(base['aie'],120,.25,2.3,4)
beat=np.zeros(int(4.2*SR),np.float32)
for i in range(4):
    c=crowd(base['allez'][:],70,.05,1,10+i); a=int(i*.95*SR); beat[a:a+len(c)]+=c
clips['c_allez']=beat*.8/abs(beat).max()
t=0; idx={}; buf=[]
for k,x in clips.items():
    idx[k]=[round(t,3),round(len(x)/SR,3)]; g=np.zeros(int(.12*SR),np.float32); buf+=[x.astype(np.float32),g]; t+=len(x)/SR+.12
sf.write('/tmp/voix.wav',np.concatenate(buf),SR)
subprocess.run('ffmpeg -y -loglevel error -i /tmp/voix.wav -ac 1 -b:a 64k site/son/voix.mp3',shell=True,check=True)
json.dump(idx,open('site/son/voix.json','w'))
def hz(x): s=x[len(x)//3:len(x)//3+4096]; c=np.correlate(s,s,'full')[4095:]; return round(SR/(64+c[64:500].argmax()))
print('hauteurs',[hz(say(U,'Bienvenue à tous !',i,1.)) for i in (0,1)],'plus long',sorted((v[1],k) for k,v in idx.items())[-3:],'vides',[k for k,x in clips.items() if len(x)<9000])
print(len(idx),'extraits',round(t),'s')
