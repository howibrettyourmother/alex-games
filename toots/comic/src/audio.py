import asyncio, edge_tts, subprocess, os, re, sys
sys.path.insert(0,'.'); from story import P
OUT='/workspace/toots/site/comic/a'; T='/workspace/toots/build/tmp'; os.makedirs(OUT,exist_ok=True); os.makedirs(T,exist_ok=True)
V={'nar':('en-US-JennyNeural','+0Hz','-8%'),'dad':('en-US-GuyNeural','-2Hz','+0%'),'alex':('en-US-AnaNeural','-18Hz','+0%'),
   'zoe':('en-US-AnaNeural','+12Hz','+0%'),'ring':('en-US-ChristopherNeural','+6Hz','+5%'),'lion':('en-US-EricNeural','-14Hz','-5%'),
   'ele':('en-US-RogerNeural','-6Hz','-8%'),'doodle':('en-US-GuyNeural','+18Hz','+5%'),'all':('en-US-GuyNeural','+0Hz','+0%'),'robo':('en-US-AnaNeural','+40Hz','+10%'),'uni':('en-US-EricNeural','+0Hz','+10%'),'rocket':('en-US-AriaNeural','+0Hz','+0%')}
def toot(path,dur,f0,wob):
    e=f"0.7*tanh(5*sin(2*PI*t*({f0}+{wob}*sin(2*PI*9*t))))*(0.6+0.4*sin(2*PI*23*t))*min(1,t*30)*min(1,({dur}-t)*6)"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i',f"aevalsrc='{e}':s=24000:d={dur}",'-af','lowpass=f=700,volume=1.6','-ac','1',path],check=True)
FD='/workspace/toots/sfx/farts/'
def fart(path,name,vol=1.0):
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',FD+name,'-af',f'volume={vol}','-ar','24000','-ac','1',path],check=True)
def gap(path,d): subprocess.run(['ffmpeg','-y','-loglevel','error','-f','lavfi','-i',f'anullsrc=r=24000:cl=mono','-t',str(d),path],check=True)
async def say(who,text,path):
    v,p,r=V[who]; await edge_tts.Communicate(text,v,pitch=p,rate=r).save(path+'.mp3')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',path+'.mp3','-ar','24000','-ac','1',path],check=True)
async def main():
    gap(f'{T}/g.wav',0.35)
    for i,pg in enumerate(P):
        parts=[]; k=0
        async def add(who,text):
            nonlocal k; k+=1; f=f'{T}/{i}_{k}.wav'; await say(who,text,f); parts.extend([f,f'{T}/g.wav'])
        for pn in pg['panels']:
            if pn['cap']: await add('nar',pn['cap'])
            sf=[s for s in pn['s']]
            for s in sf:
                t=s[0]
                if 'PF' in t or 'BRAAA' in t or t=='pfft.':
                    k+=1; f=f'{T}/{i}_{k}.wav'
                    if t=='pfft.': fart(f,'squeaker_03.mp3')
                    elif '!!!' in t: fart(f,'monster_finale.mp3')
                    elif 'BRAAA' in t: fart(f,'big_wet_01.mp3')
                    else: fart(f,'long_ripper_02.mp3')
                    parts.extend([f,f'{T}/g.wav'])
                elif t=='GRUMBLE!':
                    k+=1; f=f'{T}/{i}_{k}.wav'; fart(f,'rumble_01.mp3',0.8); parts.extend([f,f'{T}/g.wav'])
                else: await add('nar', t.replace('?!','!').replace('Awww...','Awwww.'))
            for b in pn['b']:
                txt=b[1].replace('3... 2... 1...','Three. Two. One.').replace('BEEP BOOP','Beep boop')
                await add(b[0],txt)
        lst=f'{T}/l{i}.txt'; open(lst,'w').write(''.join(f"file '{p}'\n" for p in parts))
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',lst,'-c:a','libmp3lame','-b:a','64k',f'{OUT}/p{i+1}.mp3'],check=True)
        print('page',i+1)
    # cover
    await say('nar','Toots! Story idea by Alex.',f'{T}/c.wav')
    subprocess.run(['ffmpeg','-y','-loglevel','error','-i',f'{T}/c.wav','-c:a','libmp3lame','-b:a','64k',f'{OUT}/p0.mp3'],check=True)
asyncio.run(main())
