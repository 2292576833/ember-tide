from pathlib import Path
import json
base=Path(__file__).parent
name=base.name
prog='GEAFGECD GEAFGEAD CEGA CEFD AFEGCEFD GEAFGEAD CEAF CEDG'.replace(' ','')
assert len(prog)==48
names={'G':('G','min9'),'A':('Bb','add9'),'C':('C','min9'),'D':('D','dom7'),'F':('F','add9'),'E':('Eb','maj7')}
segments=[
 ('晨曦',1,8,'establish','half','微光和声到切分低音',9,0.4),
 ('追逐',9,24,'develop','half','八分脉冲与分解',26,0.82),
 ('逆流',25,32,'contrast','half','半拍感铺底与渐强军鼓',14,0.55),
 ('日蚀',33,44,'climax','deceptive','齐奏与交错分解',36,1),
 ('余烬',45,48,'release','authentic','复现及延音',21,0.8)]
phrases=['G4 D5 A4','G4 D#5 D5','G4 F5 C5','G4 F5 D5','D#5 G5 D5','C5 G5 A4','D5 F5 A#4','G4 D#5 D5','G4 G5 C5','G4 A5 D5','G5 A#5 F5','D#5 G5 G4']
plan=dict(name=name,bpm=128,meter='4/4',window_beats=4,key=dict(root='G',mode='minor'),
 form=[dict(label=l,bars=[b,e],function=f) for l,b,e,f,*_ in segments],
 harmony=[dict(bar=i+1,chords=[[*names[c],4]]) for i,c in enumerate(prog)],
 cadences=[dict(bar=e,type=c) for _,b,e,_,c,*_ in segments],
 voices=[dict(name='Horizon',band=[67,82],role='line'),dict(name='Undercurrent',band=[36,60],role='support')],
 texture=[dict(bars=[b,e],figure=t,density=d) for _,b,e,_,_,t,d,_ in segments],
 phrases=[dict(bars=[i*4+1,i*4+4],start=p.split()[0],goal=p.split()[1],cadence=p.split()[2],breath=f'{i*4+3}:0') for i,p in enumerate(phrases)],
 climax=dict(bar=41,note='A#5'),
 energy=[dict(bars=[b,e],level=x) for _,b,e,_,_,_,_,x in segments],
 motif=dict(degrees=[1,5,4],appearances=[dict(bar=b,op=t) for b,t in [(1,'state'),(5,'augment'),(9,'head_keep_tail_change'),(17,'transpose'),(29,'truncate'),(33,'head_keep_tail_change'),(41,'invert')]]))
(base/'plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=2),'utf-8')

# The lead is written by hand. 0 marks a rest; lengths use sixteenth notes.
melody=[
# The sea opens
'67 6 82 74 6 91 72 4 76',
'70 8 85 67 4 68 0 4 0',
'70 5 77 69 3 68 70 6 83 72 2 72',
'69 12 78 0 4 0',
'67 8 84 74 8 94',
'72 4 76 70 6 81 74 4 88 0 2 0',
'75 6 98 74 2 82 72 6 89 70 2 68',
'69 4 87 72 2 75 74 8 92 0 2 0',
# Wake
'67 3 95 74 5 103 72 3 86 70 2 76 69 3 72',
'70 6 84 74 6 94 0 4 0',
'74 7 101 72 1 73 70 4 86 74 4 93',
'77 6 106 74 2 86 72 6 93 0 2 0',
'67 3 93 74 5 109 72 2 89 74 4 97 70 2 80',
'67 4 83 70 6 88 74 4 98 0 2 0',
'77 8 107 74 3 87 72 2 76 70 3 81',
'69 5 92 72 3 86 74 7 105 0 1 0',
# Rising stone
'75 5 104 79 5 112 77 3 87 74 3 90',
'75 8 100 74 4 92 0 4 0',
'70 3 95 74 6 106 72 3 83 69 4 79',
'70 6 89 72 2 78 74 6 96 0 2 0',
'72 4 93 79 6 109 77 4 100 75 2 87',
'74 6 99 70 2 85 67 6 78 0 2 0',
'69 6 92 72 2 76 77 4 110 75 4 87',
'74 6 102 72 4 88 69 4 76 0 2 0',
# Caught breath
'74 10 80 72 2 66 70 4 75',
'69 6 69 77 6 88 0 4 0',
'75 6 85 74 2 74 70 8 77',
'67 6 71 69 4 68 70 6 83',
'67 4 82 74 6 93 0 2 0 74 4 85',
'75 7 96 74 3 84 70 4 77 0 2 0',
'69 3 88 72 3 91 69 2 79 72 3 94 74 3 98 75 2 87',
'74 12 104 0 4 0',
# Corona
'67 3 110 74 5 119 72 3 100 70 2 92 69 3 88',
'70 6 96 74 5 109 75 3 101 0 2 0',
'77 5 114 79 5 120 77 2 100 74 4 89',
'72 9 107 69 3 91 72 4 102',
'67 3 104 74 5 118 72 2 100 77 4 113 74 2 97',
'75 6 106 79 7 119 0 3 0',
'77 6 112 74 2 90 81 6 118 79 2 91',
'78 5 106 74 3 97 72 2 86 74 4 102 0 2 0',
'79 6 119 82 6 123 79 4 103',
'75 5 104 74 3 91 70 6 82 0 2 0',
'70 3 96 77 5 105 74 4 94 72 4 91',
'69 3 88 72 3 95 77 9 108 0 1 0',
# Tides
'75 5 112 79 5 119 77 3 96 74 3 86',
'75 8 98 70 5 86 0 3 0',
'69 4 91 72 4 87 74 6 105 69 2 70',
'67 16 95']
voices=[('Horizon',0,81),('Undercurrent',1,38),('Tide',2,89),('Sea glass',3,11),('Wake',9,0)]
tracks=[dict(name=n,channel=ch,program=program,notes=[]) for n,ch,program in voices]
harmony={'G':(43,[50,57,58,65]),'A':(46,[50,53,58,60]),'C':(36,[51,55,58,62]),
         'D':(38,[50,54,57,60]),'F':(41,[53,57,60,67]),'E':(39,[51,55,58,62])}
chords=[]
for i,c in enumerate(prog):
    b=i+1
    def add(track,p,t,d,v):
        if p: tracks[track]['notes'].append(dict(pitch=p,start_beat=(16*i+t)*.25,duration=d*.25,velocity=v))
    bass,pad=harmony[c]
    chords.append(dict(root=names[c][0]+'3', type=names[c][1], start_beat=i*4,duration=4))
    t=0
    it=iter(map(int,melody[i].split()))
    for p,d,v in zip(it,it,it):
        add(0,p,t,d,v)
        t+=d
    if t!=16: raise ValueError(f'bar {b}: {t}')
    quiet=(b<=2 or 25<=b<=28 or b==48)
    rise=b in (8,16,24,31,32,40,44,47)
    full=33<=b<=46
    breath=b in (8,24,32,47)
    for j,p in enumerate(pad):
        add(2,p,0,12 if breath else 16,(73 if quiet else 85 if full else 76)+[2,5,0,-7][j])
    if quiet:
        add(1,bass,0,16,92 if b==48 else 80)
    else:
        pattern=[(0,2,87),(2,2,108),(4,2,74),(6,1,100),(7,1,78),(8,2,85),(10,2,106),(12,2,78),(14,2,100)]
        if b<5 or b==29: pattern=[(0,6,100),(6,2,95),(8,3,89),(11,3,101),(14,2,83)]
        if full: pattern[-1:]=[(14,1,106),(15,1,81)]
        for t,d,v in pattern:
            if breath and t>=12: continue
            add(1,bass+(12 if t==7 or (t==15 and b%2) else 0),t,d,v+(6 if full else 0))
    if b<48:
        # Arpeggios underneath the lead, with syncopated octave replies.
        order=([0,1,2,1,0,3,2,1],[0,2,1,3,1,0,2,3],[0,3,2,1,3,2,0,1])[0 if b%4==1 else 1 if i%2 else 2]
        for j,k in enumerate(order):
            t=2*j
            if (quiet and t not in (0,6,10)) or (breath and t>=12): continue
            accent=[88,66,79,74,81,77,69,80][j]
            add(3,pad[k],t,2,accent+(6 if full else -9 if quiet else 0))
        if full and b%4!=0:
            add(3,pad[0]+12,7,1,59)
            add(3,pad[1]+12,13,1,66)
    # Kick, clap, closed and open hats, toms and crash.
    if b in (1,5,9,17,25,33,41,48): add(4,49,0,4,103 if b in (9,33,41) else 78)
    if quiet:
        if b in (1,25,27,48): add(4,36,0,2,116)
        if 25<=b<=28: add(4,38,8,1,83)
        continue
    for j in range(4):
        t=j*4
        if breath and t>=12: break
        if j%2==0 or (b>=5 and b not in [29,30]):
            add(4,36,t,1,[119,111,116,110][j]+(4 if full else 0))
        if b>4 and j%2 and b not in (31,32): add(4,38,t,1,111 if full else 99)
        if b>=4:
            add(4,46 if j in (1,3) or full else 42,t+2,1,[75,80,74,86][j])
        if b>=9 and not 29<=b<=32:
            add(4,42,t,1,58 if j%2==0 else 49)
            if j in (1,3) or full: add(4,42,t+3,1,52 if full else 39)
    if b in (31,32):
        for t in range(0,12 if b==32 else 16,1 if b==32 else 2):
            add(4,38,t,1,46+t*2 if b==31 else 77+t*3)
    elif rise:
        for t,p,v in [(9,47,75),(11,45,91),(13,43,99),(14,43,68)]:
            if t<12 or not breath: add(4,p,t,1,v)
    elif b%4==2: add(4,38,15,1,44)
for track in tracks:
    track['notes'].sort(key=lambda n:n['start_beat'])
(base/'song.json').write_text(json.dumps(dict(name=name,bpm=128,tracks=tracks),ensure_ascii=False,indent=1),'utf-8')
(base/'chords.json').write_text(json.dumps(dict(chords=chords),indent=1),'utf-8')
