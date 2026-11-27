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

pg([pn('p1a2','It was 3 pm. Dad was going to the circus.',
   b=[('dad','Who wants to go to the circus?',26,3,48,'c'),('alex','Me! Me!',2,13,34,'l'),('zoe','Me too!',62,27,37,'c')]),
    pn('p1b2','But dad made the most stinkiest toot.',
   b=[('alex','DAD!!',3,30,22,'c'),('zoe','Smells like butt and cheese fondue!',58,30,40,'c')],
   s=[('BRAAAP!',50,8,150,-6)])])
pg([pn('p2b2','Off to {city}! Doodle hid in Zoe\'s bag.',
   b=[('alex','Dad! Was that you?',1,5,21,'c'),('dad','No! The car squeaks!',23,3,24,'c'),('zoe','Cars don\'t squeak, Dad.',49,10,21,'c')],
   s=[('TWEET?!',85,3,80,8)])])
pg([pn('p3a2','At {venue}, the Ringmaster said hi.',
   b=[('ring','Welcome to {name}!',12,4,76,'c')]),
    pn('p3b2','Then Dad\'s tummy began to rumble.',
   b=[('dad','Uh oh. The beans are on the move!',20,3,60,'c'),('alex','Not here, Dad!',2,24,36,'l'),('zoe','Squeeze your butt!',62,27,36,'r')],
   s=[('GRUMBLE!',52,90,90,-4)])])
pg([pn('p4b2','Dad could not hold it in! A clown\'s wig blew off!',
   b=[('dad','It was the seats! They squeak!',1,3,24,'c'),('zoe','The clowns fainted!',30,30,22,'l'),('alex','Uh-huh. The seats.',2,38,18,'c')],
   s=[('PFFFFRRRRT!',64,3,150,-4),('FLOP!',88,40,90,10)])])
pg([pn('p5c','The stink went all over the show. Popcorn flew everywhere!',
   b=[('robo','BEEP BOOP! STINK ERROR! ZZZT!',2,6,27,'c'),('uni','HELP! I\'m rolling backwards!',58,3,27,'l'),('alex','Dad broke the robot.',66,30,32,'c')],
   s=[('ZZZT!',20,40,80,-8)])])
pg([pn('p6a2','The Ringmaster was mad.',
   b=[('ring','WHO did that?!',18,8,64,'c')]),
    pn('p6b4','Dad blamed the seats. Then...',
   b=[('dad','It was Doodle!',5,7,28,'c','in'),('doodle','EXCUSE ME?!',46,6,30,'c','in'),('alex','Nice try, Dad.',76,18,21,'c','in')])])
pg([pn('p7b','Then came more bad news.',
   b=[('ring','Oh no! The {act} is broken!',22,2,32,'r'),('rocket','No air, no flight!',68,3,26,'l')],
   s=[('Awww...',10,10,80,-5)])])
pg([pn('p8b','But Alex had a big idea!',
   b=[('alex','Wait! I have an idea!',2,3,28,'r'),('alex','Dad\'s farts can blast the cannon!',44,2,28,'l'),('zoe','And I can be the Rocket!',47,24,22,'c'),('dad','My butt is a hero?',71,15,17,'c')])])
pg([pn('p9a3','Zoe ran to the snack stand.',
   b=[('zoe','Eat up, Dad! Beans make farts!',3,4,56,'l'),('dad','Gulp.',62,24,26,'c')]),
    pn('p9b4','Dad ate and ate and ate.',
   b=[('alex','You can do it, Dad!',2,24,42,'c'),('zoe','Go, Dad, go!',58,40,40,'c')],
   s=[('CHOMP! CHOMP!',50,7,110,-5)])])
pg([pn('p10b','Zoe got in the cannon. Dad sat on the hose.',
   b=[('alex','3... 2... 1... FART!',1,22,24,'c'),('zoe','Ready, Dad!',18,3,20,'r')],
   s=[('PFFFFFRRRRRT!!!',63,5,95,-8)])])
pg([pn('p11d','Zoe flew like a rocket!',
   b=[('zoe','Wheee!',64,4,16,'l'),('alex','The show is saved!',31,38,22,'r'),('dad','Best fart ever!',70,20,22,'c')],
   s=[('HOORAY!',18,8,110,-6)])])
pg([pn('p12a2','Everyone cheered. The Ringmaster gave out gold medals!',
   b=[('ring','You saved the show!',2,4,50,'c'),('dad','My butt did most of it!',50,20,48,'c'),('alex','Team Toot!',62,48,34,'c')])], layout='side')
pg([pn('p12b2','It was 8 pm. Dad was going to bed. But Doodle made the most stinkiest toot.',
   b=[('all','DOODLE!',22,4,56,'c'),('doodle','It was the seats.',4,64,30,'r')],
   s=[('pfft.',66,64,70,-8)])], layout='side')

def fill(t):
    
    for k,v in CIRCUS.items(): t=t.replace('{'+k+'}',v)
    return t[0].upper()+t[1:]
for _p in P:
    for _n in _p['panels']:
        if _n['cap']: _n['cap']=fill(_n['cap'])
        _n['b']=[(a,fill(t),*r) for a,t,*r in _n['b']]
