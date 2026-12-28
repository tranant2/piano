/* HISTORY, STYLE AND MUSICALITY. Edit the words here; every design shows the change.
   hist = where it comes from.  wish = how the composer wanted it.  style = what you learn.  howl = how it helps with Howl's.
   src = sources for hist and wish.  sing = tips on making it musical: [from bar, to bar, tip].
   rub = rubato. marks: [from bar, to bar, bar of the widest point, kind, seconds, why, tip].
   why: s = printed in the score, m = measured in a recording, t = published teaching advice, c = pianists usually slow at the ends of sections.
   kinds: h = right hand lingers, left keeps time.  b = both hands bend, then give it back.
          p = press forward, then broaden.  r = slow down, not given back. */
{const W='https://en.wikipedia.org/wiki/',KO=['Korevaar, talk on Chopin\'s teaching','https://spot.colorado.edu/~korevaar/Chopin%20talk.htm'];
/* rub.start: 1 = say something about rubato on the Start page, 0 = this piece does not need it */
window.RUBSRC={m:['Senn and others, study of Argerich','https://www.dissonanz.ch/upload/pdf/120_31_hsm_os_Argerich.pdf'],c:['Study of phrase endings','https://www.frontiersin.org/article/10.3389/fpsyg.2016.01490'],t:{waltzam:['Henle teaching notes','https://www.henle.de/media/2a/f6/a2/1686734195/hn_1822_a_chopin_s_6-7_sj.pdf'],waltzb:['Moon, teaching study of the waltzes','https://getd.libs.uga.edu/pdfs/moon_youngmi_201505_dma.pdf'],elise:["Lesson in Pianist magazine","https://pianistmagazine.com/blogs/learn-how-to-play-beethovens-fur-elise"],noct:['Ooi, PTNA encyclopedia','https://enc.piano.or.jp/en/musics/21883']}};
window.STORY={
waltzam:{
 rub:{how:"The left hand keeps a steady waltz, so the few bends are easy to hear. Both hands stretch together at the climb to bar 22, the wait in bar 32, the high F sharps of the A major part (bars 33 and 37), and the ending. Smaller breaths come where a section ends, in bars 16 and 40. After each stretch, move on again.",marks:[
  [16,16,16,"r",0.3,"c","End of the tune. Let the last bar breathe, then start the second tune in tempo."],
  [21,24,22.1,"b",0.45,"t","Bar 22 is the small climax. Take time as you reach it, then let bars 23 and 24 flow on."],
  [32,32,32,"r",0.4,"c","The door into A major. Wait a moment before you open it."],
  [33,36,33.5,"b",0.3,"j","A major opens. Lean into the high F sharp in bar 33, as if you reach for it. Then let bars 34 to 36 flow on, so the waltz does not stop."],
  [37,38,37.85,"b",0.42,"j","The same climb again. Take time as you climb to the F sharp in bar 37, and stay on it a little, more softly, like a memory. Move on through bar 38."],
  [39,40,40,"r",0.4,"c","A major closes. Slow down a little through bar 39 into the A, breathe in the rest, and be back in time at bar 41."],
  [54,56,56,"r",1.1,"t","Slow down through the ending and enjoy the trill a little longer."]],start:1},
 hist:"Chopin did not publish this waltz. It was printed only after his death, and nobody knows for sure when he wrote it.",
 wish:"The page says Allegretto: moving, but not rushed. Chopin's pupils said he wanted the left hand to keep time while the right hand sang freely.",
 style:"A waltz on a small scale: one deep bass note, two light chords, and a tune with small notes on top.",
 howl:"Section C, the full waltz theme, has the same low note and two chords as bar 1, but with octaves. Your jump here is the first step.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Waltz_in_A_minor,_B._150_(Chopin)"],["Korevaar, talk on Chopin's teaching","https://spot.colorado.edu/~korevaar/Chopin%20talk.htm"]],
 sing:[
  [1,4,"Grow toward the high A in bar 3, then let it go in bar 4."],
  [9,16,"The same start again. From bar 13 it climbs higher than before, up to the D in bar 15. Save your sound for that note."],
  [17,20,"A new, sadder voice climbs to C. Then lean on the first main note of bars 18, 19 and 20, and let the rest fall from it."],
  [33,40,"The sun comes out. Make the sound warmer, not faster."],
  [51,56,"Lean on the high B in bar 51, then let every bar be a little quieter."]]},

gymno1:{
 rub:{how:"Very little. Only the ends of the two halves may slow down.",marks:[
  [16,16,16,"r",0.35,"c","A small breath at the end of the first tune."],
  [38,39,39,"r",0.8,"c","Ease into the first ending."],
  [46,47,47,"r",1.2,"c","Let the last two bars grow slower."]],start:0},
 hist:"Satie finished his three Gymnopédies in April 1888. The name comes from an ancient Greek festival with dancing. Debussy liked them so much that he arranged two for orchestra.",
 wish:"He wrote “Lent et douloureux”: slow and painful. There is no drama in it, only calm sadness.",
 style:"Stillness: a slow waltz bass, long pedal, and a melody without any showing off.",
 howl:"Section J, the quiet chords, needs this patience. It also makes the bass of section C feel easy.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Gymnop%C3%A9dies"]],
 sing:[
  [5,8,"One breath: rise to the A, then sink slowly to the lower A in bar 8."],
  [9,12,"Do nothing. Listen to one note fade while the chords change under it."],
  [22,31,"Let it move forward a little here, then settle again."],
  [32,36,"The first ending starts from the high G. Do not push. Let the tune sink from it."],
  [42,47,"Make the last chord softer than you expect. It should feel like a question."]]},

arabesque:{
 rub:{how:"Only where Burgmüller printed it: bars 18 and 19. Everything else is strict.",marks:[
  [18,19,19,"r",0.7,"s","Printed: softer and a little slower. Bar 20 is back in tempo at once."]],start:0},
 hist:"It is no. 2 of 25 easy studies that Burgmüller published in Paris in 1851. The title says he wrote and fingered them for small hands.",
 wish:"He marked it “Allegro scherzando”, fast and joking, and asks for a very light touch at the start.",
 style:"Quick five-finger runs that end on a short, clear note.",
 howl:"Section F, the free runs, needs the same thing as bars 3 to 6: a quick group that knows its last note before it starts.",
 src:[["IMSLP","https://imslp.org/wiki/25_%C3%89tudes_Faciles,_Op.100_(Burgm%C3%BCller,_Friedrich)"],["Mutopia score","https://sca.uwaterloo.ca/Mutopia/ftp/BurgmullerJFF/O100/25EF-02/25EF-02-a4.pdf"]],
 sing:[
  [3,6,"Start very quietly and let each run arrive a little louder than the last."],
  [12,17,"The left hand takes the stage. Let its runs answer the long notes of the right hand."],
  [24,27,"Suddenly gentle, like changing the subject."],
  [32,33,"“Risoluto” means with determination. No doubt, no slowing down."]]},

bwv934:{
 rub:{how:"None inside the music. Bach players broaden only at the two big endings.",marks:[
  [20,20,20,"r",0.25,"c","End of the first half: a small broadening."],
  [39,40,40,"r",0.6,"c","Broaden into the last chord."]],start:0},
 hist:"It is one of a set of six little preludes by Bach, BWV 933 to 938. They have long been used as teaching pieces for the keyboard.",
 wish:"The page has no speed word and no loud or soft signs. Those choices are yours. Bach's first biographer wrote that he began lessons with a clear, clean touch in all fingers.",
 style:"Two single lines over three walking beats, close to a minuet.",
 howl:"Section G, the fast dance, needs a steady left hand while the right hand does something else. Bars 16 to 19 are the slow version of that.",
 src:[["Netherlands Bach Society","https://www.bachvereniging.nl/en/bwv/bwv-933-938"],["Henle preface","https://www.henle.de/media/89/7c/82/1690886053/0107-1690886053-sync.pdf"]],
 sing:[
  [1,4,"Two bars ask, two bars answer. Make the answer a little lighter."],
  [9,13,"The line sinks step by step, from C to B flat to A flat. Let your sound sink with it."],
  [16,19,"Notes held over the bar line create tension. Lean into them, then release."],
  [21,32,"The music goes travelling. Grow a little with each new key, until G minor in bar 32."],
  [33,40,"The shape falls three times, in bars 33, 35 and 37. Keep the sound full, not faster. Broaden only bar 40."]]},

elise:{
 rub:{how:"Small. Take time only just before the theme comes back, and at the end.",marks:[
  [13,13,13,"r",0.25,"t","Ease off a little, then let the theme step back in."],
  [22,22,22,"r",0.2,"c","A small lift before the F major part."],
  [36,37,37,"r",0.5,"c","The theme is coming back. Slow down on the last E and D sharp."],
  [81,81,81,"r",0.5,"c","The end of the slide. Let the theme step in quietly."],
  [102,103,103,"r",0.6,"c","A quiet, unhurried end."]],start:0},
 hist:"Beethoven dated it 27 April 1810 but never published it. It was found and printed in 1867, forty years after his death. The manuscript is lost, and nobody is sure who Elise was.",
 wish:"The first printed version says “Poco moto”, a little motion, and begins very softly. His later sketch says “Molto grazioso”, very graceful.",
 style:"A singing line shared between two hands, and clean changes of mood.",
 howl:"Section D, the calmer part, has the same flowing broken chords under a simple tune.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/F%C3%BCr_Elise"]],
 sing:[
  [1,8,"Almost a whisper. Let the notes lead to the low A, and rest there."],
  [8,11,"A window opens at the end of bar 8. Give C major a little more light, then close it again in bar 11."],
  [23,29,"Now sing out like a voice on a stage."],
  [30,33,"Lighter here. The fast notes should sparkle, not shout.","E"],
  [59,75,"Begin quietly and let each phrase add some fear. The repeated bass is a heartbeat."],
  [82,103,"Come back softer than the first time, like a memory."]]},

prel4:{
 rub:{how:"In bars 1 to 11 the left-hand chords stay calm and even. In bar 12 the left hand is silent, so the right hand may take its time. Press forward in bars 16 to 18, where “stretto” is printed, and slow down from bar 21.",marks:[
  [12,12,12,"r",1.5,"m","The left hand is silent. Argerich nearly stops here, far slower than the opening."],
  [13,18,16.9,"p",1.6,"m","Start bar 13 in tempo, then press forward. Argerich is about half as fast again by bar 16, where Chopin printed “stretto”."],
  [21,23,23,"r",1.4,"s","Printed “smorzando”: dying away, slower and softer."]],start:1},
 hist:"It is one of the 24 preludes of op. 28. Chopin worked on the set during his winter in Mallorca. This prelude was played at his funeral in Paris in 1849.",
 wish:"The page asks for “espressivo” at the start, a push forward (“stretto”) in bars 16 to 18, and a dying away (“smorzando”) in bar 21.",
 style:"Melody over slowly changing chords, and real control of soft sound.",
 howl:"Section J, the quiet dream, also has a slow tune with chords that must stay in the background. Bars 1 to 8 train that ear.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Prelude,_Op._28,_No._4_(Chopin)"]],
 sing:[
  [1,4,"The tune barely moves. Let the sinking chords change its colour."],
  [12,13,"Breathe before bar 13. Start again as if you had given up something."],
  [16,17,"Let it grow into bar 17. This is the only cry in the piece."],
  [21,25,"Let it lose strength, bar by bar. The silence belongs to the music."]]},

inv1:{
 rub:{how:"None. Two voices need one steady beat. Broaden only at the very end.",marks:[
  [21,22,22,"r",0.7,"c","Broaden into the final chord."]],start:0},
 hist:"Bach first wrote it in a notebook for his eldest son. The clean copy of the whole set is dated 1723.",
 wish:"His title page says what he wanted: play two voices clearly, and learn a “cantabile”, a singing, way of playing.",
 style:"True two-part playing, where neither hand is the accompaniment.",
 howl:"Sections G and K put different jobs in each hand. Bars 15 to 18 train your ear to follow both.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Inventions_and_Sinfonias"]],
 sing:[
  [1,2,"Give the idea one shape, like a spoken sentence, and keep it in both hands."],
  [3,4,"The line steps down. Let the sound relax with it."],
  [15,18,"The calmest place. Hold the long notes and play the answers quietly."],
  [19,20,"The idea climbs three times to the high C. Let it grow brighter with each step."]]},

waltzb:{
 rub:{how:"The left hand keeps the waltz, and the right hand bends. You may lean on the long F sharp before bar 1, on the high D of bar 6 and on the C sharp of bar 7, if you catch up before the next bass note. Both hands slow down together only where it is printed: bars 14 to 15, 30 to 31, 40, 62 to 63, 110 to 111, 120, 136 and 142 to 144.",marks:[
  [14,15,15,"r",0.5,"s","Printed “poco rit.” at the cadence. Bar 16 is back in tempo."],
  [30,31,31,"r",0.5,"s","The same cadence, the same small slowing."],
  [33,34,33.8,"h",0.3,"t","Take a little extra time for the upward step, like a singer reaching a high note."],
  [40,40,40,"r",0.4,"s","Printed “rit.”, then a tempo."],
  [62,63,63,"r",0.6,"s","Slow down into the end of the section. B major starts fresh."],
  [95,96,96,"r",0.6,"c","Make room for the main tune to return."],
  [110,111,111,"r",0.5,"s","Printed “poco rit.”."],
  [120,120,120,"r",0.4,"s","Printed “rit.”, then a tempo."],
  [136,137,137,"r",0.4,"s","Printed “rit.”"],
  [142,144,144,"r",1.3,"s","Printed “calando”: slower and softer to the end."]],start:1},
 hist:"Chopin wrote it in 1829, at about 19. It was printed only after his death, by his friend Fontana, in 1855.",
 wish:"The marking is “Moderato”. Many loudness marks in the printed score may be Fontana's, so treat them as good advice, not as law.",
 style:"The left hand is a steady waltz. The right hand is a singer who may arrive late on the high D of bar 6.",
 howl:"The best bridge to section C: a minor-key waltz that returns with a new feeling each time.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Waltzes,_Op._69_(Chopin)"],["Korevaar, talk on Chopin's teaching","https://spot.colorado.edu/~korevaar/Chopin%20talk.htm"]],
 sing:[
  [5,8,"Lean on the high D in bar 6. It is the most expressive note of the phrase."],
  [33,40,"A small wave every two bars, as printed: louder in bar 33, softer in bar 34."],
  [48,53,"Something interrupts the calm. Decide what happens in your story here.","G"],
  [65,72,"Major at last. Warmer and more hopeful, still not loud."],
  [77,80,"A small wave is printed: a little louder, then softer again."],
  [85,88,"Two singers now. The upper one leads."],
  [97,105,"The tune comes back strong this time, then retreats in bar 105."],
  [137,141,"One last loud cry in bar 141. After it, let go."]]},

gnoss1:{
 rub:{how:"Satie printed no bar lines, so the long phrases may breathe. Slow down a little where the tune rests on F, in bars 9, 18 and 46, then begin again in tempo. Inside a phrase the left hand stays even, also under the seven notes of bar 27.",marks:[
  [8,9,9,"r",0.6,"c","The phrase settles. Wait, then begin again."],
  [17,18,18,"r",0.6,"c","The phrase settles again."],
  [45,46,46,"r",0.7,"c","The loud part ends. Let it ring before the quiet return."],
  [81,82,82,"r",1.6,"c","Fade out slowly."]],start:1},
 hist:"Satie wrote it around 1890, and it was printed in a Paris music paper in 1893. He made up the word Gnossienne, and people still argue about its meaning.",
 wish:"He gave no bar lines and no time signature, only “Lent”, slow, and strange remarks such as “Questionnez”: ask a question.",
 style:"A tune with small notes, like an old chant, over one repeated left-hand pattern.",
 howl:"Section A opens slowly and freely, and section F has free runs. Bars 27 and 28 teach you to shape such a run over a calm left hand.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Gnossiennes"]],
 sing:[
  [1,6,"Like a chant from far away. Keep it nearly level."],
  [19,26,"Suddenly close and firm. Do not prepare the listener for it."],
  [27,32,"Lift the rising line toward the B, as your voice rises in a question."],
  [47,54,"“Du bout de la pensée”, from the tip of the thought: play as if you were only thinking it."],
  [63,68,"“Postulez en vous-même”: ask yourself. Play it inward, as if nobody is there."],
  [69,74,"“Pas à pas”: step by step. Give every note time to arrive."],
  [79,82,"“Sur la langue”: on the tip of the tongue. You almost say it, then you do not."]]},

noct:{
 rub:{how:"The left hand keeps its slow swing, and the right hand is free above it. Take time for the leap from B flat to high D in bars 4, 8, 16 and 24. Both hands slow down only where it is printed: bars 10, 12 and 20. Bar 26 says “poco rubato”, bars 30 to 31 press forward, and the run in bar 32 has no beat at all.",marks:[
  [4,4,4.3,"b",0.5,"t","Take time for the big leap up, and ease the tempo a little: this is the cadence."],
  [10,10,10,"r",0.8,"s","Printed “poco ritard.” The tempo returns in bar 11."],
  [12,12,12,"r",0.9,"s","Printed “poco rallent.” The tune returns in bar 13."],
  [20,20,20,"r",0.9,"s","Printed “poco rall.”, the same place the second time."],
  [26,26,26.5,"h",0.45,"s","Printed “poco rubato”: the right hand sings freely over a steady left hand."],
  [30,31,31.3,"p",0.8,"s","Printed “stretto” and “con forza”: press forward and grow."],
  [32,33,33,"r",2.6,"s","Printed “senza tempo”: no beat. Slow, faster, then slower and dying away."]],start:1},
 hist:"Chopin wrote it at about 20. It was published in 1832 and dedicated to the pianist Marie Pleyel.",
 wish:"He asked for an expressive, sweet melody. Near the end he wrote “senza tempo”, without strict time. He sent his pupils to hear great singers.",
 style:"Bel canto on the piano: a singer's line with more decoration each time.",
 howl:"The wide left hand prepares section C, and the decorated runs prepare section F.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Nocturnes,_Op._9_(Chopin)"],["Eigeldinger, Chopin as teacher","https://www.chopin.pl/Chopin_as_teacher.en.html"]],
 sing:[
  [1,4,"The wide steps up are the heart of the tune. Reach for them softly, as a singer does."],
  [1,2,"The first three long notes step down: G, F, E flat. Make each one softer than the last.","O"],
  [9,10,"Say it, then say it again more quietly."],
  [13,16,"The same story in richer words. Keep the simple tune of bar 1 in your head."],
  [17,20,"You said this in bar 9. Say it more softly now."],
  [21,24,"Third time. Choose one thing to change: colour, volume or time. Only one."],
  [26,28,"As sweet and soft as you can."],
  [29,29,"The calm before the storm. Bar 29 is still p, so save your strength."],
  [30,33,"“Con forza”, with strength, is printed in bar 30. Grow through the octaves, then let the run fade to nothing."]]},

minute:{
 rub:{how:"Almost none. Keep the outer parts in time and let only the joins breathe.",marks:[
  [36,36,36,"r",0.25,"c","The spinning stops. Settle into the slow part."],
  [72,73,73,"r",0.6,"c","Hold the trill back a little, so the spinning can start again."]],start:0},
 hist:"Written and published in 1847 for Delfina Potocka. The story says a small dog chasing its tail gave Chopin the idea. “Minute” was meant as small, not sixty seconds.",
 wish:"He marked it “Molto vivace”, very lively, but light. Most performances take one and a half to two and a half minutes.",
 style:"Fast, even fingers over a relaxed waltz bass.",
 howl:"Section F needs these runs, and section M needs this speed in three.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Waltz_in_D-flat_major,_Op._64,_No._1_(Chopin)"]],
 sing:[
  [1,8,"Start like something already spinning when you walk into the room."],
  [38,52,"“Sostenuto”: held back. The dog lies down, so let the tune breathe."],
  [54,64,"The same tune, now with tiny bells on top. Keep the bells quieter than the tune."],
  [65,69,"Something is waking up. Let the chords push you toward the trill."],
  [78,85,"The spinning returns with a full voice: “forte” is printed here."],
  [86,93,"Quieter the second time. Make people lean in."],
  [102,107,"Listen to the long left-hand notes climbing under the spinning."],
  [110,118,"Drop to a whisper just before the finish."]]},

clair:{
 rub:{how:"First learn bars 1 to 14 in exact time. “Tempo rubato” is printed only at bar 15: let the chords of bars 15 to 18 stretch as one long phrase, both hands together. From bar 19 the score asks you to move forward little by little until bar 24. The waves are “un poco mosso”, a little faster, at bar 27, and still livelier at bar 37. Bar 43 is calm again.",marks:[
  [14,14,14,"r",0.7,"c","The opening closes. Let it settle."],
  [15,18,16.8,"b",1,"s","Printed “Tempo rubato”. Do not start too fast, because the music must still speed up in bar 19."],
  [19,24,23.5,"p",2,"s","Printed: little by little louder and livelier."],
  [25,26,26,"r",1.6,"c","The wide rolled chords. Give them time to open and fade."],
  [41,42,42,"r",1.3,"c","Come down from the climax into “Calmato”."],
  [70,72,72,"r",2,"s","Printed “morendo”: dying away to the end."]],start:1},
 hist:"Debussy began the suite around 1890 and changed it a lot before it was printed in 1905. The title comes from a poem by Verlaine. An earlier title was “Promenade sentimentale”.",
 wish:"His pupil Dumesnil reported it: triplets in time, but inside a flexible phrase. The broken chords of the middle part should be “fluid, mellow”, like a harp.",
 style:"Colour: many kinds of soft, with pedal as part of the sound.",
 howl:"Section J asks for the same quiet chords. Its soft control will also make the slow opening, section A, more beautiful.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Suite_bergamasque"],["Djupdal on rhythm","https://djupdal.org/karstein/debussy/method/m06.shtml"],["Djupdal on sound","https://djupdal.org/karstein/debussy/method/m08.shtml"]],
 sing:[
  [1,8,"“Con sordina”: use the soft pedal. The first sound should appear, not start."],
  [9,14,"The room becomes larger. Let the low notes open the space."],
  [15,18,"Bring out the top note of each chord and keep the rest in the shade."],
  [27,30,"A harp over soft strings. The tune floats above it."],
  [31,36,"Bar 31 is only p. Stay soft until bar 35, where “cresc.” is printed."],
  [43,46,"After the climax, let the air become still."],
  [47,50,"Thinner and higher in every bar, until only air is left."],
  [59,65,"Bar 59 is bar 9 again, but with an accent on a dark low C flat. Now the tune sinks. Let the sound grow darker, not louder."],
  [66,72,"“Morendo”: dying away to the end. Keep listening after the last chord."]]},

grande:{
 rub:{how:"Only where it is printed, at the joins between the dances. Inside each dance, keep the beat.",marks:[
  [101,102,102,"r",0.5,"s","Printed “poco rit.” Bar 103 is back in tempo."],
  [238,241,241,"r",0.8,"s","Printed “poco rit.” before the long ending."],
  [293,298,297,"p",0.6,"s","Printed “accelerando”: press forward and let it grow."],
  [303,307,307,"r",1.6,"s","Printed “smorzando”: the circles die away."]],start:0},
 hist:"Written in 1833 and published in 1834, for his pupil Laura Horsford. The page here spells her name “Harsford”. It was the first solo piano waltz Chopin published.",
 wish:"He marked it “Vivo”, lively, and called it a grand, brilliant waltz. Let it sparkle rather than thunder.",
 style:"The big concert waltz: many short dances with quick changes of character.",
 howl:"Sections M and N, the big waltzes at full strength, need this energy and stamina.",
 src:[["Wikipedia","https://en.wikipedia.org/wiki/Grande_valse_brillante_in_E-flat_major_(Chopin)"]],
 sing:[
  [1,4,"A trumpet calls the dancers to the floor. Make everyone look up."],
  [21,28,"Playful and light on its feet, almost laughing."],
  [70,77,"Two violins sing together. Change your sound: warm and smooth.","P"],
  [93,95,"Grow through the climb, so that bar 95 is the loudest call."],
  [115,118,"Follow the top line as it falls, and be free with the time.","P"],
  [119,134,"Two people dancing close. Let the upper voice lead."],
  [131,135,"An echo from far away. Fade, so that the small notes can begin quietly.","P"],
  [152,158,"The last time for this dance. Let it really swing.","P"],
  [169,183,"The one tender moment, marked “dolce”, sweet. Forget the ballroom."],
  [243,262,"Music from another room, coming closer. Save your full sound for bar 263.","P"],
  [271,274,"The dancers grow tired. Each bar is a little softer, because “dim.” is printed in bar 271."],
  [275,282,"A soft question in the middle, a small laugh on top. The second time is even quieter."],
  [299,307,"The room spins, then empties. Let the circles fade away."]]}
};}
