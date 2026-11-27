# Build toots/game/index.html + sw.js from src/. Run from the game build root (folder containing src/, img/, a/, v/, m/, f/).
import json, os, glob, re, sys
R=os.path.dirname(os.path.abspath(__file__))+'/..'
os.chdir(R)
OUT=sys.argv[1] if len(sys.argv)>1 else R
V='1.0.0-20261127'+(sys.argv[2] if len(sys.argv)>2 else 'a')
lines=json.load(open('lines.json'))
lines={k:v for k,v in lines.items() if os.path.exists(f'v/{k}.mp3')}
farts={'small':['f_squeaker_01','f_squeaker_02','f_squeaker_03','f_punchy_01'],'mid':['f_big_wet_01','f_big_wet_02','f_big_wet_03','f_big_wet_04','f_big_wet_05'],
       'big':['f_long_ripper_01','f_long_ripper_02','f_long_ripper_03','f_rumble_01'],'mega':'f_monster_finale'}
loops=json.load(open('src/loops.json'))
js=open('src/game.js').read().replace('__FARTS__',json.dumps(farts)).replace('__LINES__',json.dumps(lines,separators=(',',':'))).replace('__LCHASE__',str(loops['chase'])).replace('__LBOSS__',str(loops['boss'])).replace('__FRAMES__',json.dumps({k:dict(v,stride={'dad':60,'alex':52,'zoe':46,'doodle':72}[k],ax=round(v['ax'],1)) for k,v in json.load(open('src/frames.json')).items()}))
tail=open('src/tail_shared.html').read().replace("var own='alex',k;try{k=localStorage.kidsHub}catch(e){}","var own='alex',k=(/[?&]kid=(zoe|alex)/.exec(location.search)||[])[1];if(!k){try{k=localStorage.kidsHub}catch(e){}}")
html=('<!doctype html><html lang="en"><head><meta charset="utf-8">\n'+open('src/head_guard.html').read()+
 '\n<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n'
 '<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n'
 '<title>Toots: Arena Escape</title><meta name="description" content="Dad, Alex, Zoe and Doodle escape the circus after the stinkiest toot ever. Story idea by Alex.">\n'
 '<link rel="icon" href="../../favicon-32.png"><link rel="apple-touch-icon" href="../../apple-touch-icon.png"><link rel="manifest" href="manifest.json">\n'
 '<link rel="preload" href="f/bangers.ttf" as="font" type="font/ttf" crossorigin>\n'
 '<style>'+open('src/style.css').read()+'</style></head><body>\n'+open('src/body.html').read()+
 '<script>'+js+'</script>\n'+tail+'\n</body></html>\n')
open(f'{OUT}/index.html','w').write(html)
assets=['index.html','manifest.json','f/bangers.ttf','f/comic.ttf']+sorted(glob.glob('img/*'))+sorted(glob.glob('a/*.mp3'))+sorted(glob.glob('m/*.m4a'))
voice=[f'v/{k}.mp3' for k in lines]
sw=open('src/sw_template.js').read().replace('__V__',V).replace('__A__',json.dumps(assets)).replace('__VOICE__',json.dumps(voice))
open(f'{OUT}/sw.js','w').write(sw)
print('built',V,len(assets),len(voice),len(html))
