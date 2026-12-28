/* TECHNIQUE. SKILLS: [name, what the hand does]. TECH[song]: drills made from the song's own bars. Safe to edit.
   b = bars, h = hand, skill = a key of SKILLS, do = the movement, feel = how it is when it is right, mode = ladder, rhythm, block, back or slow. */
window.SKILLS={
bass:['Low note, then chord','The arm travels in one low curve from the bass to the chord.'],
voicing:['Top note sings','The hand leans toward the note that carries the tune.'],
twovoices:['Two lines, one hand','Some fingers hold while the others move.'],
octaves:['Loose octaves','The hand keeps its shape. The wrist bounces.'],
rotation:['Turning the forearm','The arm turns like a key in a lock. The fingers only ride along.'],
scales:['Even runs','The arm carries the hand along, so the thumb never has to jump.'],
arpeggio:['Wide broken chords','The wrist moves sideways with the notes. No finger stretches and stays.'],
rolled:['Rolled chords','One sweep from the lowest note to the top.'],
repeated:['Repeated notes','The key comes up only as far as it must.'],
ornaments:['Small quick notes','They fall into the main note without any force of their own.'],
chords:['Full chords','The whole hand arrives with the weight of the arm, then lets go.'],
independence:['Two different hands','Each hand knows its own line well enough to forget the other.'],
polyrhythm:['Different counts together','The hands meet on the beat and are free in between.'],
jumps:['Jumps','The arm moves first, the hand arrives early, then the key goes down.'],
steady:['Beat and off-beat','The beat stays in the body. Early and late notes hang on it.'],
handover:['One line, two hands','One hand gives the line to the other with the same loudness.'],
quiet:['Soft control','Slow keys, full contact, no push.'],
pedal:['Pedal','The foot changes just after the new note, not with it.']};
window.TECH={
waltzam:[
  {b:[1,4],h:"L",skill:"bass",t:"Drop, float, touch",do:"Drop into low A with the weight of the arm. Let the arm float in a low arc to A, C and E, and touch the keys before you press.",feel:"The hand arrives early and the chords sound smaller than the bass.",mode:"ladder"},
  {b:[18,20],h:"R",skill:"ornaments",t:"Small notes from the surface",do:"Keep the fingers on the keys for B and C in bar 18. Play the pair with a tiny finger move, then rest the arm on the main B. Do the same in bars 19 and 20.",feel:"The small notes fall into the main note and the arm stays quiet.",mode:"slow"},
  {b:[21,21],h:"R",skill:"arpeggio",t:"E major in three shapes",do:"Hold E, G sharp and B as one shape, then move the arm to the next E and find the same shape again. Let the elbow lead to the right.",feel:"The hand moves in three calm steps, not in ten small jumps.",mode:"block"},
  {b:[35,36],h:"R",skill:"jumps",t:"Open and close",do:"From D fall to low G sharp, then let the wrist swing right to F sharp. In bar 36 do the same from A to F sharp. Close the hand again after each jump. Rest if the hand feels tight.",feel:"F sharp is reached by the arm, not by a stretched little finger.",mode:"ladder"},
  {b:[55,56],h:"R",skill:"ornaments",t:"Trill, then fall",do:"Trill on E with a loose wrist and small finger moves. Stop, play D sharp, E and F, then let the hand turn left to G sharp and close on A.",feel:"The trill feels light and the fall to G sharp is not a grab.",mode:"slow"}],

gymno1:[
  {b:[1,2],h:"L",skill:"bass",t:"Slow arc to the chord",do:"Let the arm sink into low G. Move in a slow, low arc to B, D, F sharp, and wait on the keys before you press. Do the wider jump from low D the same way.",feel:"There is time to rest on the keys before beat 2.",mode:"slow"},
  {b:[9,12],h:"B",skill:"quiet",t:"Press again without a bump",do:"The chord takes over the held F sharp. Let the key rise only part of the way, then the left hand presses it from the surface. B, D and F sharp go down together.",feel:"The long F sharp seems to go on, with no knock from the chord.",mode:"slow"},
  {b:[24,26],h:"L",skill:"rolled",t:"Roll the ninth",do:"In bar 24 roll D, G, B, E from the bottom. Let the wrist move to the right and let go of D when E sounds. The pedal keeps it. If the hand pulls, stop and rest.",feel:"The hand passes over the chord and is never held wide open.",mode:"slow"},
  {b:[37,39],h:"R",skill:"voicing",t:"Weight on the top note",do:"Tilt the hand a little toward the little finger. Play only F sharp, G, C and D first. Then add the lower notes with almost no weight.",feel:"You can sing F sharp, G, C, D while you play the full chords.",mode:"back"}],

arabesque:[
  {b:[1,2],h:"L",skill:"chords",t:"Bounce out of the chord",do:"Drop the hand lightly into A, C and E, and let the wrist spring up. The second chord falls from the same small bounce.",feel:"The chord is short and the forearm stays soft.",mode:"ladder"},
  {b:[3,4],h:"R",skill:"scales",t:"One gesture for five notes",do:"Set all five fingers over A, B, C, D and E. Play the four quick notes from the keys, and let the wrist move forward a little on the last note.",feel:"The arm makes one move, not five.",mode:"rhythm"},
  {b:[5,6],h:"R",skill:"jumps",t:"Finger 5 out, thumb in",do:"Play A at the end of bar 5 with finger 5 and lift. The arm carries the thumb to the same A for bar 6. Move sideways, close to the keys.",feel:"The thumb is waiting on A before bar 6 starts.",mode:"ladder"},
  {b:[12,13],h:"L",skill:"scales",t:"Even runs for the left",do:"In bar 12 start with finger 3 on G sharp. In bar 13 start with finger 5 on A. Let the forearm follow the fingers to the right. Rest after a few tries if the forearm burns.",feel:"Every note is as clear as the first one.",mode:"rhythm"},
  {b:[31,32],h:"B",skill:"jumps",t:"The big move down",do:"Play the last A of bar 31 and let the arm fly down in a low arc to E. Touch E with both hands before you play.",feel:"Both hands are ready and quiet on E before the run.",mode:"slow"}],

bwv934:[
  {b:[1,4],h:"L",skill:"jumps",t:"Swing the octave",do:"From C let the hand swing to the C above, like a door on a hinge. In bars 2 and 4 it swings down, from A flat and from G. Do not hold the hand open between the notes.",feel:"The hand is small and soft between the two notes.",mode:"ladder"},
  {b:[6,8],h:"R",skill:"rotation",t:"Turn between two notes",do:"In bar 6 turn the forearm a little between F and C, G and C, A flat and C. Give the turn to the upper note. Bar 8 does it with B flat. Stop and rest if the forearm gets tired.",feel:"The upper notes sing and the repeated note needs almost no work.",mode:"ladder"},
  {b:[14,15],h:"R",skill:"twovoices",t:"Quiet little finger side",do:"Keep E flat close under its finger. Turn the hand toward the thumb side for A flat, B flat and C, and let E flat bounce back lightly.",feel:"You hear a tune climbing below a soft bell.",mode:"slow"},
  {b:[16,19],h:"B",skill:"independence",t:"Hold right, run left",do:"Rest the right-hand finger deep in A flat, D, then G. While it rests, the left hand plays its eighth notes with a free wrist.",feel:"The held finger is heavy, and the running hand is light.",mode:"slow"},
  {b:[33,36],h:"R",skill:"arpeggio",t:"One shape, two places",do:"In bar 33 open the hand from B flat up to G, then let it fall back to B flat. Do the same in bar 35 from F up to D. Let the arm carry the hand, do not stretch.",feel:"Bar 35 feels like bar 33 in a new place.",mode:"back"}],

elise:[
  {b:[2,4],h:"B",skill:"handover",t:"One line, two hands",do:"Let the left hand roll from its low note up to A or G sharp and lift gently. The right hand is already waiting over the C or E.",feel:"It sounds like one long arm playing six notes.",mode:"slow"},
  {b:[30,30],h:"R",skill:"rotation",t:"Shaking around the G",do:"Turn the forearm a little toward the little finger for each high G, then back toward the thumb for the moving note. The fingers stay on the keys. Rest after a minute.",feel:"The G feels like a light bounce, not a hit.",mode:"rhythm"},
  {b:[59,62],h:"L",skill:"repeated",t:"Six soft A's",do:"Keep a finger touching the A and let the key come up only as far as it needs. Drop the wrist a little on the first A and let it float up over the other five. Stop when the forearm feels tight.",feel:"All six notes belong to one arm movement.",mode:"ladder"},
  {b:[77,79],h:"R",skill:"arpeggio",t:"The A minor climb",do:"Move the arm to the right before the fingers need it, so the hand is over the next A, C, E in time. After D, C, B, start the next bar higher without a push.",feel:"The hand glides, and no thumb note jumps out.",mode:"back"},
  {b:[80,81],h:"R",skill:"scales",t:"Eighteen keys down",do:"Use one fixed fingering, with the thumb on white keys. Keep the fingers curved and close, and let the arm carry the hand to the left.",feel:"It sounds like one smooth line that gets softer into bar 82.",mode:"rhythm"}],

prel4:[
  {b:[1,4],h:"L",skill:"quiet",t:"Keys that rise halfway",do:"Keep the fingers on G, B and E. Let the keys come up only part of the way, then press again from there. Only the finger that moves gets new weight, for example D sharp in bar 2.",feel:"The hand looks almost still, and the change is the only thing you notice.",mode:"slow"},
  {b:[1,3],h:"R",skill:"voicing",t:"Lean on B, lift C",do:"Sink into B with a heavy arm. Let the wrist rise as C comes, so C has less weight. Sink again on the next B.",feel:"C sounds like a breath before B.",mode:"slow"},
  {b:[17,17],h:"L",skill:"jumps",t:"From octave to chord",do:"Play the low octave B and let go at once. The pedal holds it. Move the arm in a low arc and set A, C, F sharp, A before you press. Rest after a few tries.",feel:"The hand waits on the chord, and the sound is full without a hit.",mode:"slow"},
  {b:[18,18],h:"L",skill:"jumps",t:"Low A and back up",do:"After A, C, E let the hand fall to the low A. Then open to E, F sharp and C, and settle on the octave B, E, B. Say the four places aloud.",feel:"The arm draws one smooth curve, down and up.",mode:"ladder"},
  {b:[24,25],h:"B",skill:"voicing",t:"Share the last chords",do:"The left hand takes only the low B's, then low B, F sharp, B, then the low E's. The right hand takes the upper notes under E, D sharp and E. Lean a little toward the top finger.",feel:"All notes start together, and you hear E, D sharp, E on top.",mode:"slow"}],

inv1:[
  {b:[1,2],h:"B",skill:"handover",t:"Pass the idea across",do:"Play the idea in the right hand with a small forward move that ends on G. The left hand copies the same move from low C. Start both with the same finger weight.",feel:"With closed eyes, both hands sound like the same person.",mode:"slow"},
  {b:[3,4],h:"R",skill:"scales",t:"Shift down a third",do:"Play seven notes, land on the eighth, and let the arm move a little to the left for the next group. The shape stays the same from A, F, D and B.",feel:"The arm drifts left slowly and the thumb does not bump.",mode:"rhythm"},
  {b:[11,12],h:"L",skill:"scales",t:"Falling runs for the left",do:"Start on B flat after the beat. Let the forearm follow the notes down to the left, and keep the thumb light when it passes. Do the first group, then add one group at a time.",feel:"The four groups sound as one long line.",mode:"rhythm"},
  {b:[14,14],h:"R",skill:"jumps",t:"D, G sharp, F",do:"Let the wrist drop to the left for low G sharp, then swing right to F. Do not keep the hand stretched between them. Then run down from F to A.",feel:"G sharp feels like a spring that sends you up to F.",mode:"ladder"},
  {b:[15,16],h:"B",skill:"independence",t:"One hand rests, one runs",do:"When the right hand reaches the long G, let the arm hang on that key. The left hand now runs with light fingers. In bar 16 exchange the feeling: the left hand rests on D.",feel:"One arm is heavy and still, the other is light and moving.",mode:"slow"}],

waltzb:[
  {b:[1,4],h:"L",skill:"bass",t:"Bass, then small chords",do:"Drop into the low note with the little finger, then let the forearm carry the closed hand up to the chord. Keep the thumb near D and E, because the top of the hand hardly moves.",feel:"The bass rings and the two chords feel like small touches.",mode:"ladder"},
  {b:[13,14],h:"R",skill:"jumps",t:"The octave leap",do:"Keep the thumb on the F sharp, open the hand and swing it to the high F sharp with a small arm turn. Let the hand close again on C sharp and D.",feel:"The top note feels reached, not hit.",mode:"slow"},
  {b:[47,49],h:"R",skill:"scales",t:"Half steps going down",do:"Fingers stay curved and close to the black keys. The thumb slips under on C natural in bar 48 without a turn of the elbow.",feel:"You cannot hear where the thumb played.",mode:"back"},
  {b:[56,57],h:"R",skill:"scales",t:"Twelve notes, one breath",do:"Play the fall long and short, then short and long. The arm moves slowly to the left while the fingers walk.",feel:"The line gets softer without holes.",mode:"rhythm"},
  {b:[81,84],h:"R",skill:"twovoices",t:"Loud finger, quiet finger",do:"Tilt the hand a little to the right, so the weight goes to the upper finger. The lower finger only follows the key down. Rest the hand after the sevenths in bars 82 and 84.",feel:"You hear a tune with a shadow under it.",mode:"slow"}],

gnoss1:[
  {b:[6,8],h:"L",skill:"bass",t:"Rock from low to chord",do:"Drop into low F and let the arm swing to A flat, C, F. Stay on the keys for the second chord and press it with less weight. In bar 7 the swing starts from C and is shorter.",feel:"The arm rocks slowly like a boat, and the second chord is only an echo.",mode:"slow"},
  {b:[19,20],h:"L",skill:"jumps",t:"The widest jump",do:"Play low B flat with a relaxed little finger. Let the arm draw a low arc to F, B flat and D flat, and touch the keys before you press.",feel:"There is a short moment of rest on the keys before beat 2.",mode:"ladder"},
  {b:[27,28],h:"R",skill:"scales",t:"Spread the rising line",do:"Start with C after the rest. Let the elbow follow the notes up to B natural and come back with G. Keep the same small weight on each note.",feel:"The seven notes roll out evenly, like one wave.",mode:"ladder"},
  {b:[29,31],h:"R",skill:"ornaments",t:"Small note, big note",do:"Play both notes with one drop of the hand. The small G gets no weight, the big F gets all of it. Do the same for D flat to C, and A flat to G.",feel:"It feels like one move of the hand, not two.",mode:"slow"}],

noct:[
  {b:[1,2],h:"L",skill:"bass",t:"Low note, two chords",do:"Play the low note with a small drop of the arm, let go early, and slide sideways to the chord with a relaxed hand. The pedal keeps the bass alive.",feel:"The arm draws a flat curve, and the chords are almost silent.",mode:"ladder"},
  {b:[5,6],h:"R",skill:"ornaments",t:"Small notes between big ones",do:"Keep the arm weight on the main notes G, F, E flat in bar 5. The small notes come only from quick, light fingers near the keys.",feel:"The decorations sound like a voice, not like extra beats.",mode:"slow"},
  {b:[16,16],h:"B",skill:"polyrhythm",t:"A run over three",do:"Play the three left-hand notes evenly and drop the run in parts between them. Let the wrist glide left as the run falls, and turn it back for the last five notes.",feel:"The left hand feels like a slow walk that nothing can push.",mode:"slow"},
  {b:[18,18],h:"B",skill:"polyrhythm",t:"Four over three",do:"Tap both hands on your knees first, then play. The right hand touches E flat four times from a loose wrist, while the left hand does not listen to it.",feel:"The four notes float and are all the same length.",mode:"slow"},
  {b:[31,31],h:"R",skill:"octaves",t:"Loose octaves",do:"Keep the hand open and light, and let the forearm fall into the first five octaves, which step down to G. The wrist moves up between the octaves. Play for one minute, then rest the arm.",feel:"The little finger rings and the forearm stays soft.",mode:"slow"}],

minute:[
  {b:[3,6],h:"R",skill:"rotation",t:"Four notes in a circle",do:"Let the hand turn like a slow key in a lock: toward the thumb for G, toward the little finger for C. The fingers only drop, and the wrist draws small circles.",feel:"The notes run by themselves and beat 1 has no bump.",mode:"rhythm"},
  {b:[5,8],h:"L",skill:"bass",t:"Flat jumps at speed",do:"Touch the bass note short, and bring the hand to the chord close to the keys. The second chord comes from the key, without lifting the arm.",feel:"The hand hardly leaves the keyboard.",mode:"ladder"},
  {b:[25,27],h:"R",skill:"scales",t:"The long fall",do:"The arm travels left in one smooth move while the fingers walk. At the bottom of bar 27 turn the wrist back up for E flat, B flat, A flat.",feel:"The run rolls downhill and never pushes.",mode:"back"},
  {b:[29,32],h:"L",skill:"twovoices",t:"A held note, small chords",do:"Put the little finger on A and leave its weight there. The thumb and second finger tap E flat and F above it without moving the arm. Do the same on B flat and C.",feel:"The low line sounds unbroken with no pedal.",mode:"slow"},
  {b:[45,45],h:"B",skill:"polyrhythm",t:"Four over three",do:"The left hand taps three calm beats. The right hand divides the same time in half, then in half again: C, E flat, D flat, B flat.",feel:"The two hands meet only on the first note, and it feels easy.",mode:"slow"}],

clair:[
  {b:[1,4],h:"R",skill:"voicing",t:"Top finger sings",do:"Lean the hand a little toward the little finger and let the lower note of each pair only follow. Press slowly, because a slow key makes a soft sound.",feel:"You hear one voice with a soft shadow below it.",mode:"slow"},
  {b:[13,14],h:"R",skill:"polyrhythm",t:"Two notes for three",do:"Tap the three small beats with the left hand and play the pairs of bar 13 over them. The second note comes exactly between the second and the third tap.",feel:"The pairs feel wide and calm, not late.",mode:"slow"},
  {b:[15,16],h:"B",skill:"chords",t:"Soft full chords",do:"Keep the hand in the shape of an octave with B flat inside, and stay on the keys between the repeated chords. The arm sinks and floats instead of striking. Rest if the hand feels stretched.",feel:"The top note is clear and there is no knock from the keys.",mode:"slow"},
  {b:[27,28],h:"B",skill:"arpeggio",t:"One wave, two hands",do:"Play each wave as one chord in both hands. Then let the left arm swing to the right, so the right hand takes over without a new push.",feel:"It feels like one arm drawing an arc.",mode:"block"},
  {b:[43,44],h:"L",skill:"quiet",t:"Rocking under a low tune",do:"Keep the little finger on A flat and the thumb on E flat, both touching the keys. Only the forearm rocks, very small.",feel:"The left hand is a soft hum, and G flat in the right hand is clearly above it.",mode:"ladder"}],

grande:[
  {b:[17,19],h:"R",skill:"twovoices",t:"A held thumb, light fingers",do:"Drop the thumb on D flat, C flat and B flat, and leave its weight in the key. The upper fingers move without pushing the hand up.",feel:"The thumb sounds like a horn under a light dance.",mode:"slow"},
  {b:[22,25],h:"R",skill:"repeated",t:"Three fingers, one key",do:"Pull the fingers 3, 2, 1 over the edge of the key, one after the other, like drumming on a table. The key only needs to rise halfway. Rest when the thumb side of the arm feels tight.",feel:"Six light taps come from the fingers, and the wrist stays quiet.",mode:"ladder"},
  {b:[146,149],h:"R",skill:"ornaments",t:"Flick and land",do:"Move the small finger and the main finger almost as one gesture. The weight lands on the main note, and the hand creeps to the left without lifting.",feel:"The small notes sparkle, and the main notes keep a steady beat.",mode:"slow"},
  {b:[187,188],h:"B",skill:"octaves",t:"Bouncing octaves",do:"Hold both hands open in an octave and let the wrists bounce like a ball that gets smaller. One arm drop gives two or three octaves. Stop after a minute and shake the arms out.",feel:"The wrist is soft and the sound still rings.",mode:"slow"},
  {b:[263,266],h:"L",skill:"jumps",t:"Low octave, high chord",do:"Play the low E flat octave short and swing the arm in a flat arc to the chord. Shape the chord in the air, then touch the keys before you press. Rest the arm after a few rounds.",feel:"The hand is already waiting on the chord before beat 2.",mode:"ladder"}]
};
/* [stage 1 to 6, exact place]: songs are sorted by the second number */
window.STAGE={waltzam:[2,2],gymno1:[1,1.7],arabesque:[1,1],bwv934:[2,2.2],elise:[3,3],prel4:[2,2.7],inv1:[2,2.6],waltzb:[3,3.3],gnoss1:[1,1.6],noct:[4,4],minute:[4,4.3],clair:[5,5],grande:[5,5]};
