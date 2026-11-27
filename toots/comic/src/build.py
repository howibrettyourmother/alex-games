import json,sys,os
sys.path.insert(0,'.'); from story import P, CIRCUS
from PIL import Image
sz={}
for f in os.listdir('/workspace/toots/site/comic/img'):
    im=Image.open('/workspace/toots/site/comic/img/'+f); sz[f[:-4]]=im.size
pages=[]
for p in P:
    lay=p['layout'] or ('two' if len(p['panels'])==2 else 'wide')
    pages.append(dict(l=lay,p=[dict(i=n['img'],c=n['cap'],b=n['b'],s=n['s']) for n in p['panels']]))
DATA=json.dumps(dict(circus=CIRCUS,pages=pages))
V='20261127toots1'
html=open('template.html').read().replace('__DATA__',DATA).replace('__V__',V)
open('/workspace/toots/site/comic/index.html','w').write(html)
print('built',len(pages),'pages')
