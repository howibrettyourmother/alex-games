# Toots comic: page data. b = bubble: (who, text, x%, y%, w%, tail) tail in l/c/r ; s = sfx: (text, x%, y%, size, rot)
# ===== CIRCUS CONFIG: swap these when Brett names the real circus, then run: python3 build.py && python3 audio.py =====
CIRCUS = dict(
    name='The Greatest Show On Earth',  # Ringling Bros. and Barnum & Bailey, 148th Edition (Ringmaster: "Welcome to {name}!")
    venue='Little Caesars Arena',       # LCA, per Ringling emails: Fri Nov 13, 2026, 11:00 AM show
    city='Detroit',
    act='Ringling Rocket',              # the real human-cannonball act (Skyler Miser); our cartoon rider is generic
)
# Real 148th Edition acts parodied in the art: clowns (Nick Nack, Paddy Whack & Jeff), Bailey the Robo Pup,
# extreme unicycle (Mimo Seedler), the Ringling Rocket human cannonball. Animal-free show, so no lion/elephant.
# =====================================================================================================
P = []
def pg(panels, layout=None): P.append(dict(panels=panels, layout=layout))
def pn(img, cap=None, b=(), s=()): return dict(img=img, cap=cap, b=list(b), s=list(s))

pg([pn('p1a','It was 3 pm. Dad was going to the circus.',
   b=[('dad','Who wants to go to the circus?',26,3,48,'c'),('alex','Me! Me!',2,13,34,'l'),('zoe','Me too!',62,27,37,'c')]),
    pn('p1b','But dad made the most stinkiest toot.',
   b=[('alex','DAD!',3,30,28,'c'),('zoe','Pee-yew!',58,30,40,'c')],
   s=[('PFFFRRT!',50,8,150,-6)])])
pg([pn('p2b','They drove to {city}. Doodle hid in Zoe\'s bag!',
   b=[('alex','Hold your nose!',1,5,21,'c'),('dad','Sorry! I ate a LOT of beans.',23,3,24,'c'),('zoe','Too many beans, Dad!',49,10,21,'c')],
   s=[('TWEET?!',85,3,80,8)])])
pg([pn('p3a2','At {venue}, the Ringmaster said hi.',
   b=[('ring','Welcome to {name}!',12,4,76,'c')]),
    pn('p3b2','Then Dad\'s tummy began to rumble.',
   b=[('dad','Uh oh. Here comes another one!',20,3,60,'c'),('alex','Not here, Dad!',2,24,36,'l'),('zoe','Hold it in!',62,27,36,'r')],
   s=[('GRUMBLE!',52,90,90,-4)])])
pg([pn('p4b','Dad could not hold it in!',
   b=[('zoe','The clowns fainted!',30,30,22,'l'),('alex','Oh no!',2,38,16,'c')],
   s=[('PFFFFRRRRT!',38,3,170,-4),('FLOP!',86,12,90,10)])])
pg([pn('p5c','The stink went all over the show.',
   b=[('robo','BEEP BOOP! Too stinky!',2,6,27,'c'),('uni','I can\'t ride and hold my nose!',58,3,27,'l'),('alex','Even the robot pup is hiding!',66,30,32,'c')])])
pg([pn('p6a2','The Ringmaster was mad.',
   b=[('ring','WHO did that?!',18,8,64,'c')]),
    pn('p6b3','Dad had a sneaky plan.',
   b=[('dad','It was Doodle!',5,7,28,'c','in'),('doodle','EXCUSE ME?!',46,6,30,'c','in'),('alex','Nice try!',76,18,21,'c','in')])])
pg([pn('p7b','Then came more bad news.',
   b=[('ring','Oh no! The {act} is broken!',22,2,32,'r'),('rocket','No air, no flight!',68,3,26,'l')],
   s=[('Awww...',10,10,80,-5)])])
pg([pn('p8b','But Alex had a big idea!',
   b=[('alex','Wait! I have an idea!',2,3,28,'r'),('alex','Dad\'s toots can blast the cannon!',44,2,28,'l'),('zoe','And I can be the Rocket!',47,24,22,'c'),('dad','Huh?',73,15,13,'c')])])
pg([pn('p9a3','Zoe ran to the snack stand.',
   b=[('zoe','Eat up, Dad! Beans make toots!',3,4,56,'l'),('dad','Gulp.',62,24,26,'c')]),
    pn('p9b4','Dad ate and ate and ate.',
   b=[('alex','You can do it, Dad!',2,24,42,'c'),('zoe','Go, Dad, go!',58,40,40,'c')],
   s=[('CHOMP! CHOMP!',50,7,110,-5)])])
pg([pn('p10b','Zoe got in the cannon. Dad sat on the hose.',
   b=[('alex','3... 2... 1... TOOT!',1,22,24,'c'),('zoe','Ready, Dad!',18,3,20,'r')],
   s=[('PFFFFFRRRRRT!!!',63,5,95,-8)])])
pg([pn('p11c','Zoe flew like a rocket!',
   b=[('zoe','Wheee!',64,4,16,'l'),('alex','The show is saved!',31,38,22,'r'),('dad','Best toot ever!',70,20,22,'c')],
   s=[('HOORAY!',18,8,110,-6)])])
pg([pn('p12a2','Everyone cheered. The Ringmaster gave out gold medals!',
   b=[('ring','You saved the show!',2,4,50,'c'),('dad','We did it as a team!',50,20,48,'c'),('alex','Team Toot!',62,48,34,'c')])], layout='side')
pg([pn('p12b','It was 8 pm. Dad was going to bed. But Doodle made the most stinkiest toot.',
   b=[('all','DOODLE!',22,4,56,'c'),('doodle','Meow.',4,64,22,'r')],
   s=[('pfft.',66,64,70,-8)])], layout='side')

def fill(t):
    
    for k,v in CIRCUS.items(): t=t.replace('{'+k+'}',v)
    return t[0].upper()+t[1:]
for _p in P:
    for _n in _p['panels']:
        if _n['cap']: _n['cap']=fill(_n['cap'])
        _n['b']=[(a,fill(t),*r) for a,t,*r in _n['b']]
