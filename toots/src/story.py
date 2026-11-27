# Toots comic: page data. b = bubble: (who, text, x%, y%, w%, tail) tail in l/c/r ; s = sfx: (text, x%, y%, size, rot)
# ===== CIRCUS CONFIG: swap these when Brett names the real circus, then run: python3 build.py && python3 audio.py =====
CIRCUS = dict(
    name='the best circus in town',   # used by the Ringmaster: "Welcome to {name}!"
    venue='the big tent',             # used in a caption: "At {venue}, ..."
)
# Acts shown in the art (generic for now): clowns, a lion, an elephant, a hot-air balloon show.
# =====================================================================================================
P = []
def pg(panels, layout=None): P.append(dict(panels=panels, layout=layout))
def pn(img, cap=None, b=(), s=()): return dict(img=img, cap=cap, b=list(b), s=list(s))

pg([pn('p1a','It was 3 pm. Dad was going to the circus.',
   b=[('dad','Who wants to go to the circus?',26,3,48,'c'),('alex','Me! Me!',2,13,34,'l'),('zoe','Me too!',62,27,37,'c')]),
    pn('p1b','But dad made the most stinkiest toot.',
   b=[('alex','DAD!',3,30,28,'c'),('zoe','Pee-yew!',58,30,40,'c')],
   s=[('PFFFRRT!',50,8,150,-6)])])
pg([pn('p2','They drove to the circus. Doodle hid in Zoe\'s bag!',
   b=[('alex','Hold your nose!',1,5,21,'c'),('dad','Sorry! I ate a LOT of beans.',23,3,24,'c'),('zoe','Too many beans, Dad!',49,10,21,'c')],
   s=[('TWEET?!',86,6,80,8)])])
pg([pn('p3a','At {venue}, a man in a top hat said hi.',
   b=[('ring','Welcome to {name}!',12,4,76,'c')]),
    pn('p3b','Then Dad\'s tummy began to rumble.',
   b=[('dad','Uh oh. Here comes another one!',20,3,60,'c'),('alex','Not here, Dad!',2,24,36,'l'),('zoe','Hold it in!',62,27,36,'r')],
   s=[('GRUMBLE!',52,90,90,-4)])])
pg([pn('p4','Dad could not hold it in!',
   b=[('zoe','The clowns fainted!',30,30,22,'l'),('alex','Oh no!',2,38,16,'c')],
   s=[('PFFFFRRRRT!',38,3,170,-4),('FLOP!',86,12,90,10)])])
pg([pn('p5','The stink went all over the circus.',
   b=[('lion','Too stinky! I am hiding!',5,4,26,'r'),('ele','My nose is too long for this!',37,2,27,'c'),('alex','The lion is scared of a toot!',69,4,28,'l')])])
pg([pn('p6a','The Ringmaster was mad.',
   b=[('ring','WHO did that?!',18,8,64,'c')]),
    pn('p6b','Dad had a sneaky plan.',
   b=[('dad','Um... it was Doodle?',2,4,50,'l'),('doodle','MEOW?!',38,34,32,'c'),('alex','Nice try, Dad.',60,16,38,'r')])])
pg([pn('p7','Then came more bad news.',
   b=[('ring','Oh no! The pump broke!',27,2,27,'r'),('ring','No balloon, no show!',66,3,26,'l')],
   s=[('Awww...',12,8,80,-5)])])
pg([pn('p8','But Alex had a big idea!',
   b=[('alex','Wait! I have an idea!',2,3,28,'r'),('alex','Dad\'s toots are SUPER strong!',44,2,27,'l'),('zoe','Like a rocket!',47,22,20,'c'),('dad','Huh?',72,15,13,'c')])])
pg([pn('p9a','Zoe ran to the snack stand.',
   b=[('zoe','Eat up, Dad! Beans make toots!',3,4,56,'l'),('dad','Gulp.',62,24,26,'c')]),
    pn('p9b','Dad ate and ate and ate.',
   b=[('alex','You can do it, Dad!',2,24,42,'c'),('zoe','Go, Dad, go!',58,40,40,'c')],
   s=[('CHOMP! CHOMP!',50,7,110,-5)])])
pg([pn('p10','Dad sat on the balloon tube. Alex did the count.',
   b=[('alex','3... 2... 1... TOOT!',1,28,24,'c'),('zoe','Hold on tight!',78,38,21,'c')],
   s=[('PFFFFFRRRRRT!!!',64,6,105,-8)])])
pg([pn('p11','The balloon went up, up, up!',
   b=[('zoe','We are flying!',4,6,22,'r'),('alex','The show is saved!',28,4,24,'r'),('dad','Best toot ever!',30,24,22,'r')],
   s=[('HOORAY!',22,58,110,-6)])])
pg([pn('p12a','Everyone cheered. The Ringmaster gave out gold medals!',
   b=[('ring','You saved the show!',2,4,50,'c'),('dad','We did it as a team!',50,14,48,'c'),('alex','Team Toot!',70,50,30,'c')])], layout='side')
pg([pn('p12b','It was 8 pm. Dad was going to bed. But Doodle made the most stinkiest toot.',
   b=[('all','DOODLE!',22,4,56,'c'),('doodle','Meow.',4,64,22,'r')],
   s=[('pfft.',66,64,70,-8)])], layout='side')

def fill(t):
    t=t.replace('{name}',CIRCUS['name']).replace('{venue}',CIRCUS['venue'])
    return t[0].upper()+t[1:]
for _p in P:
    for _n in _p['panels']:
        if _n['cap']: _n['cap']=fill(_n['cap'])
        _n['b']=[(a,fill(t),*r) for a,t,*r in _n['b']]
