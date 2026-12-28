/* CHORDS AND THEORY. ch = [bar, chord] (12.5 means half way through bar 12). Bars without a clear single chord are left empty.
   key = where each home key begins. tips = [from bar, to bar, words], safe to edit. */
window.THEORY={
waltzam:{
 key:[[1,"Am"],[33,"A"],[41,"Am"]],
 ch:[[1,"Am"],[2,"Dm"],[3,"G7"],[4,"C"],[5,"Am"],[6,"Dm"],[7,"G7"],[8,"C"],[9,"Am"],[10,"Dm"],[11,"G7"],[12,"C"],[13,"Am"],[14,"Dm"],[15,"G7"],[16,"C"],[17,"E7"],[18,"Am"],[19,"E7"],[20,"Am"],[21,"E7"],[22,"Am"],[23,"E7"],[24,"Am"],[25,"Am"],[26,"Dm"],[27,"G7"],[28,"C"],[29,"Am"],[30,"Dm"],[31,"B7"],[32,"E7"],[33,"E7"],[34,"A"],[35,"E7"],[36,"A"],[37,"E7"],[38,"A"],[39,"E7"],[40,"A"],[41,"Am"],[42,"Dm"],[43,"G7"],[44,"C"],[45,"Am"],[46,"Dm"],[47,"G7"],[48,"C"],[49,"Am"],[50,"Dm"],[51,"E7"],[52,"Am"],[53,"Am"],[54,"Bdim"],[55,"E7"],[56,"Am"]],
 tips:[
  [1,8,"Am is home, Dm steps away, and G7 pulls to C. That short visit to C major is why bar 4 sounds hopeful."],
  [17,24,"Only two chords: E7 pulls, Am answers. The climb in bar 21 is the E major chord, note by note, with one high C at the end."],
  [31,32,"B7 is the only new chord. It pulls to E7, which opens the door to A major."],
  [33,40,"The same game in the major: E7 pulls, A answers."],
  [52,56,"The way home: Am, then B, D, F and A together, then E7, then Am."]]},

gymno1:{
 key:[[1,"D"],[41,"Dm"]],
 ch:[[1,"Gmaj7"],[2,"Dmaj7"],[3,"Gmaj7"],[4,"Dmaj7"],[5,"Gmaj7"],[6,"Dmaj7"],[7,"Gmaj7"],[8,"Dmaj7"],[9,"Gmaj7"],[10,"Dmaj7"],[11,"Gmaj7"],[12,"Dmaj7"],[13,"Gmaj7"],[14,"Dmaj7"],[15,"Gmaj7"],[16,"Dmaj7"],[17,"F♯m"],[18,"Bm"],[19,"Em"],[20,"Em"],[21,"Dm"],[22,"Am"],[23,"Em"],[24,"Em"],[26,"D7"],[27,"Dm"],[29,"Em"],[31,"D7"],[32,"Em"],[33,"F♯m"],[34,"Bm"],[35,"A"],[36,"F♯m"],[37,"Em"],[38,"Am"],[39,"D"],[40,"Em"],[41,"Dm"],[42,"F"],[43,"Am"],[44,"F"],[45,"Em"],[46,"Am"],[47,"Dm"]],
 tips:[
  [1,16,"Two chords take turns: Gmaj7 and Dmaj7. The added seventh makes both sound soft and unfinished, so nothing feels like home."],
  [23,31,"The low D stays while the chords above it change. A bass note that stays like this is called a pedal point."],
  [35,39,"First ending: it arrives on D major."],
  [43,47,"Second ending: the same road, but F natural turns the last chord into D minor."]]},

arabesque:{
 key:[[1,"Am"]],
 ch:[[1,"Am"],[2,"Am"],[3,"Am"],[4,"Am"],[5,"Dm"],[6,"Am"],[7,"C"],[8,"G7"],[9,"G7"],[10,"C"],[11,"C"],[12,"E7"],[13,"Am"],[14,"E7"],[15,"Am"],[16,"A7"],[17,"Dm"],[18,"Dm"],[19,"E7"],[20,"Am"],[21,"Am"],[22,"Dm"],[23,"Am"],[24,"E7sus4"],[25,"Am"],[26,"E7sus4"],[27,"Am"],[28,"Am"],[29,"Dm"],[30,"Am"],[31,"Dm"],[32,"Am"],[33,"Am"]],
 tips:[
  [3,6,"Home is Am. In bar 5 the chord changes to Dm, and the run starts on D."],
  [7,11,"C, G7, C: a quick visit to C major, the bright relative of A minor."],
  [12,15,"E7 pulls, Am answers, twice."],
  [16,17,"C sharp makes A7. It pulls to Dm in bar 17."],
  [18,20,"Dm, then E7, then home. The slowing down makes the pull stronger."]]},

bwv934:{
 key:[[1,"Cm"],[13,"E♭"],[21,"Cm"]],
 ch:[[1,"Cm"],[2,"A♭"],[3,"Ddim"],[4,"G7"],[5,"C7"],[6,"Fm"],[7,"B♭7"],[8,"E♭"],[9,"Fm"],[10,"E♭"],[11,"Fm"],[12,"B♭7"],[13,"E♭7"],[14,"A♭"],[15,"E♭7"],[16,"A♭"],[17,"B♭7"],[18,"E♭"],[19,"B♭7"],[20,"E♭"],[21,"C7"],[22,"C7"],[25,"B♭7"],[26,"Cm"],[27,"Adim"],[28,"D7"],[29,"Gm"],[30,"Cm"],[31,"D7"],[32,"Gm"],[33,"C7"],[34,"Fm"],[35,"G7"],[36,"Cm"],[37,"D7"],[38,"G7"],[40,"Cm"]],
 tips:[
  [1,4,"It starts at home on Cm and stops on G7: a question left open."],
  [7,8,"B♭7 to E♭: the first hint of the new key."],
  [13,14,"D flat in the left hand turns E♭ into E♭7. It pulls to A♭ in bar 14."],
  [17,20,"B♭7 pulls to E♭. The first half ends in E flat major, the relative of C minor."],
  [21,25,"C7 pulls to Fm. Then A natural at the end of bar 24 makes F7, which pulls to B♭."],
  [28,32,"D7 to Gm: a short visit to G minor."],
  [35,40,"G7 brings you home to Cm."]]},

elise:{
 key:[[1,"Am"],[23,"F"],[29,"C"],[34,"Am"]],
 ch:[[2,"Am"],[3,"E"],[4,"Am"],[6,"Am"],[7,"E"],[8,"Am"],[9,"G7"],[10,"Am"],[11,"E"],[12,"E"],[13,"E"],[15,"Am"],[16,"E"],[17,"Am"],[19,"Am"],[20,"E"],[21,"Am"],[22,"Am"],[23,"F"],[24,"B♭"],[25,"C7"],[26,"F"],[27,"F7"],[29,"C"],[30,"C"],[32,"C"],[34,"E"],[35,"E"],[36,"E"],[37,"E"],[39,"Am"],[40,"E"],[41,"Am"],[43,"Am"],[44,"E"],[45,"Am"],[46,"C"],[47,"G7"],[48,"Am"],[49,"E"],[50,"E"],[51,"E"],[53,"Am"],[54,"E"],[55,"Am"],[57,"Am"],[58,"E"],[59,"Am"],[60,"A7"],[61,"Dm"],[62,"G♯dim"],[63,"Am"],[64,"Dm"],[65,"E♭dim"],[66,"Am"],[67,"Am"],[68,"A7"],[69,"Dm"],[70,"Dm"],[71,"B♭"],[72,"E♭"],[73,"B♭"],[74,"Bdim"],[75,"Am"],[76,"E"],[77,"Am"],[78,"Am"],[79,"Am"],[83,"Am"],[84,"E"],[85,"Am"],[87,"Am"],[88,"E"],[89,"Am"],[90,"C"],[91,"G7"],[92,"Am"],[93,"E"],[94,"E"],[95,"E"],[97,"Am"],[98,"E"],[99,"Am"],[101,"Am"],[102,"E"],[103,"Am"]],
 tips:[
  [1,8,"Only two chords: Am is home and E pulls back to it."],
  [8,11,"C begins at the end of bar 8, then G7, Am, E: one short trip through C major and home again."],
  [23,28,"F major. B♭ is the new note that tells you so."],
  [59,66,"The low A keeps sounding while the chords get darker. From bar 64 a second bass note moves under it: D, D sharp, E. Only at the end of bar 66 does the A give way to G sharp."],
  [70,76,"Now the bass climbs: A, B♭, B, C, then E. Each step adds tension."],
  [77,79,"One chord, Am, climbs over three octaves. Only D, C and B at the end of each bar step down to the next start."]]},

prel4:{
 key:[[1,"Em"]],
 ch:[[1,"Em"],[2.5,"B7"],[4,"E7"],[5,"Am"],[6.5,"D♯dim"],[7,"D7"],[8,"Dm"],[9.5,"Am"],[10,"B7"],[10.5,"Am"],[11,"B7"],[11.5,"Am"],[12,"B7"],[13,"Em"],[15.5,"E7"],[17,"B7"],[17.5,"Em"],[18,"Am"],[19,"Em"],[19.5,"Am"],[20,"Em"],[20.5,"B7"],[21,"C"],[21.5,"C7"],[21.75,"Am"],[22,"Em"],[23,"C7"],[24,"B7"],[25,"Em"]],
 tips:[
  [1,8,"Do not chase chord names here. Most chords change by one finger that moves one half step down. Follow that finger."],
  [10,12,"B7 waits and waits. It wants to go to Em, and bar 13 answers."],
  [20,21,"B7 promises Em, but C comes instead. This surprise is called a deceptive cadence."],
  [23,25,"A strange C7 with B flat in the bass, then B7, then Em. The last chord is home at last."]]},

inv1:{
 key:[[1,"C"],[7,"G"],[11,"Am"],[15,"C"]],
 ch:[[1,"C"],[2,"G"],[2.5,"G7"],[3,"C"],[5,"D7"],[6.5,"D7"],[7,"G"],[8,"D7"],[9,"G7"],[13,"E7"],[15,"Am"],[16,"Dm"],[17,"G7"],[18,"C"],[21,"C7"],[21.5,"F"],[21.75,"G7"],[22,"C"]],
 tips:[
  [1,2,"The idea spells out C, then G: home and its strongest neighbour."],
  [5,7,"D7 pulls to G. The first part ends in G major."],
  [13,15,"E7 pulls to Am: a short visit to A minor."],
  [20,22,"C7 leans toward F, then G7 brings C home."]]},

waltzb:{
 key:[[1,"Bm"],[33,"D"],[39,"Bm"],[42,"D"],[47,"Bm"],[65,"B"],[89,"Bm"],[113,"D"],[119,"Bm"],[122,"D"],[127,"Bm"]],
 ch:[[1,"Bm"],[2,"F♯7"],[3,"F♯7"],[4,"Bm"],[5,"Bm"],[6,"Bdim"],[7,"Em"],[8,"F♯7"],[9,"Bm"],[10,"F♯7"],[11,"F♯7"],[12,"Bm"],[13,"Bm"],[14,"C♯dim"],[15,"F♯7"],[16,"Bm"],[17,"Bm"],[18,"F♯7"],[19,"F♯7"],[20,"Bm"],[21,"Bm"],[22,"Bdim"],[23,"Em"],[24,"F♯7"],[25,"Bm"],[26,"F♯7"],[27,"F♯7"],[28,"Bm"],[29,"Bm"],[30,"C♯dim"],[31,"F♯7"],[32,"Bm"],[33,"A7"],[34,"D"],[35,"A7"],[36,"D"],[37,"A7"],[38,"D"],[39,"Em"],[40,"F♯7"],[41,"F♯7"],[42,"Bm"],[43,"A7"],[44,"D"],[45,"A7"],[46,"D"],[47,"Em"],[48,"F♯7"],[49,"Bm"],[50,"F♯7"],[51,"F♯7"],[52,"Bm"],[53,"Bm"],[54,"Bdim"],[55,"Em"],[56,"F♯7"],[57,"Bm"],[58,"F♯7"],[59,"F♯7"],[60,"Bm"],[61,"Bm"],[62,"C♯dim"],[63,"F♯7"],[64,"Bm"],[65,"B"],[66,"F♯7"],[67,"B"],[68,"F♯7"],[69,"B"],[70,"F♯7"],[71,"B"],[72,"F♯7"],[73,"B"],[74,"F♯7"],[75,"B"],[76,"F♯7"],[77,"G♯m"],[78,"F♯"],[79,"C♯7"],[80,"F♯7"],[81,"B"],[82,"F♯7"],[83,"B"],[84,"F♯7"],[85,"B"],[86,"F♯7"],[87,"B"],[88,"F♯7"],[89,"Bm"],[90,"F♯7"],[91,"Bm"],[92,"F♯7"],[93,"Bm"],[94,"G7"],[95,"F♯"],[96,"F♯7"],[97,"Bm"],[98,"F♯7"],[99,"F♯7"],[100,"Bm"],[101,"Bm"],[102,"Bdim"],[103,"Em"],[104,"F♯7"],[105,"Bm"],[106,"F♯7"],[107,"F♯7"],[108,"Bm"],[109,"Bm"],[110,"C♯dim"],[111,"F♯7"],[112,"Bm"],[113,"A7"],[114,"D"],[115,"A7"],[116,"D"],[117,"A7"],[118,"D"],[119,"Em"],[120,"F♯7"],[121,"F♯7"],[122,"Bm"],[123,"A7"],[124,"D"],[125,"A7"],[126,"D"],[127,"Em"],[128,"F♯7"],[129,"Bm"],[130,"F♯7"],[131,"F♯7"],[132,"Bm"],[133,"Bm"],[134,"Bdim"],[135,"Em"],[136,"F♯7"],[137,"Bm"],[138,"F♯7"],[139,"F♯7"],[140,"Bm"],[141,"Bm"],[142,"C♯dim"],[143,"F♯7"],[144,"Bm"]],
 tips:[
  [1,8,"Home is Bm and the pull is F♯7. The tune lives between these two."],
  [33,38,"A7 pulls to D: D major, the bright relative of B minor."],
  [65,72,"B major. Same home note, but D sharp makes it sunny. Only two chords: B and F♯7."],
  [89,92,"D sharp becomes D natural. One note, and B major is dark again."],
  [94,97,"G7, F♯7, Bm: the clouds come back."]]},

gnoss1:{
 key:[[1,"Fm"]],
 ch:[[1,"Fm"],[2,"Fm"],[3,"Fm"],[4,"Fm"],[5,"Fm"],[6,"Fm"],[7,"Cm"],[8,"Fm"],[9,"Fm"],[10,"Fm"],[11,"Fm"],[12,"Fm"],[13,"Fm"],[14,"Fm"],[15,"Fm"],[16,"Cm"],[17,"Fm"],[18,"Fm"],[19,"B♭m"],[20,"B♭m"],[21,"Fm"],[22,"Fm"],[23,"B♭m"],[24,"B♭m"],[25,"Fm"],[26,"Fm"],[27,"Fm"],[28,"Fm"],[29,"Fm"],[30,"Fm"],[31,"Fm"],[32,"Fm"],[33,"Fm"],[34,"Fm"],[35,"Fm"],[36,"Fm"],[37,"Fm"],[38,"Fm"],[39,"B♭m"],[40,"B♭m"],[41,"Fm"],[42,"Fm"],[43,"B♭m"],[44,"B♭m"],[45,"Fm"],[46,"Fm"],[47,"Fm"],[48,"Fm"],[49,"Fm"],[50,"Fm"],[51,"Fm"],[52,"Fm"],[53,"Fm"],[54,"Fm"],[55,"B♭m"],[56,"B♭m"],[57,"Fm"],[58,"Fm"],[59,"B♭m"],[60,"B♭m"],[61,"Fm"],[62,"Fm"],[63,"Fm"],[64,"Fm"],[65,"Fm"],[66,"Fm"],[67,"Fm"],[68,"Fm"],[69,"Fm"],[70,"Fm"],[71,"Fm"],[72,"Fm"],[73,"Fm"],[74,"Fm"],[75,"B♭m"],[76,"B♭m"],[77,"Fm"],[78,"Fm"],[79,"B♭m"],[80,"B♭m"],[81,"Fm"],[82,"Fm"]],
 tips:[
  [1,6,"One chord, Fm, for six groups. The colour comes from the melody: B natural does not belong to F minor and sounds foreign."],
  [7,8,"Cm for a moment, then home."],
  [19,26,"The loud idea moves between B♭m and Fm. B♭m stands on the fourth note of the scale."],
  [27,30,"The rising line uses D, E and B natural against an Fm chord. These notes do not fit, and that is why it sounds like a question."]]},

noct:{
 key:[[1,"E♭"],[9,"B♭"],[10,"E♭"]],
 ch:[[1,"E♭"],[1.5,"E♭"],[2,"C7"],[2.25,"C7"],[2.75,"Fm"],[3,"B♭7"],[3.25,"G7"],[3.5,"Cm"],[3.75,"Adim"],[4,"B♭7"],[4.25,"B♭7"],[4.5,"E♭"],[4.75,"E♭"],[5,"E♭"],[5.5,"E♭"],[6,"C7"],[6.25,"C7"],[6.75,"Fm"],[7,"B♭7"],[7.25,"G7"],[7.5,"Cm"],[7.75,"Adim"],[8,"B♭7"],[8.25,"B♭7"],[8.5,"E♭"],[8.75,"E♭"],[9,"B♭"],[9.25,"Gm"],[9.5,"F"],[9.75,"F"],[10,"A♭"],[10.25,"A♭m"],[10.5,"E♭"],[10.75,"E♭"],[11,"Edim"],[11.5,"F7"],[11.75,"Gm"],[12,"Cm"],[12.25,"F7"],[12.75,"B♭7"],[13,"E♭"],[13.5,"E♭"],[14,"C7"],[14.25,"C7"],[14.75,"Fm"],[15,"B♭7"],[15.25,"G7"],[15.5,"Cm"],[15.75,"Adim"],[16,"B♭7"],[16.25,"B♭7"],[16.5,"E♭"],[16.75,"E♭"],[17,"B♭"],[17.25,"Gm"],[17.5,"F"],[17.75,"F"],[18,"A♭"],[18.25,"A♭m"],[18.5,"E♭"],[18.75,"E♭"],[19,"Edim"],[19.5,"F7"],[19.75,"Gm"],[20,"Cm"],[20.25,"F7"],[20.75,"B♭7"],[21,"E♭"],[21.5,"E♭"],[22,"C7"],[22.25,"C7"],[22.75,"Fm"],[23,"B♭7"],[23.25,"G7"],[23.5,"Cm"],[23.75,"Adim"],[24,"B♭7"],[24.25,"B♭7"],[24.5,"E♭"],[24.75,"E♭"],[25,"A♭m"],[25.5,"E♭"],[25.75,"E♭"],[26,"A♭m"],[26.5,"E♭"],[26.75,"E♭"],[27,"B♭7"],[27.25,"B♭7"],[27.5,"E♭"],[27.75,"F7"],[28,"B♭7"],[28.25,"B♭7"],[28.5,"E♭"],[28.75,"E♭"],[29,"A♭m"],[29.5,"E♭"],[29.75,"E♭"],[30,"A♭m"],[30.25,"A♭m"],[30.5,"E♭"],[30.75,"F7"],[31,"B♭7"],[31.25,"G7"],[31.5,"Cm"],[31.75,"F7"],[32,"B♭7"],[32.25,"B♭7"],[32.5,"B♭7"],[32.75,"E♭"],[33,"E♭"],[33.25,"E♭"],[33.5,"E♭"],[33.75,"E♭"]],
 tips:[
  [1,4,"Home is E♭. C7 pulls to Fm, B♭7 pulls back home. Each strange chord is a pull to the next one."],
  [9,10,"A visit to B♭ major. A♭m in bar 10 is a borrowed dark chord. Enjoy it."],
  [12,13,"B♭7 leads the tune back home."],
  [25,26,"A♭m and E♭ take turns: a dark colour over a calm bass that stays on E flat."],
  [29,31,"The dark A♭m returns over a very low A flat. Then B♭7 in bar 31 makes the last big pull home."]]},

minute:{
 key:[[1,"D♭"]],
 ch:[[5,"D♭"],[6,"D♭"],[7,"D♭"],[8,"D♭"],[9,"A♭7"],[10,"A♭7"],[11,"A♭7"],[12,"A♭7"],[13,"D♭"],[14,"D♭"],[15,"D♭"],[16,"D♭"],[17,"A♭7"],[18,"A♭7"],[19,"A♭7"],[20,"A♭7"],[21,"F7"],[22,"B♭m"],[23,"A♭7"],[24,"D♭"],[27,"A♭7"],[28,"D♭"],[29,"F7"],[30,"B♭m"],[31,"A♭7"],[32,"D♭"],[33,"E♭m"],[35,"A♭7"],[36,"D♭"],[37,"D♭"],[38,"A♭7"],[40,"D♭"],[41,"D♭"],[43,"A♭7"],[44,"D♭"],[45,"D♭"],[46,"A♭7"],[48,"D♭"],[49,"D♭7"],[50,"Fm"],[51,"C7"],[52,"Fm"],[53,"B♭m"],[54,"A♭7"],[55,"A♭7"],[56,"D♭"],[57,"D♭"],[58,"A♭7"],[59,"A♭7"],[60,"D♭"],[61,"B♭m"],[62,"A♭7"],[63,"A♭7"],[64,"Fdim"],[65,"B♭7"],[66,"E♭7"],[67,"E♭dim"],[68,"A♭7"],[78,"D♭"],[79,"D♭"],[80,"D♭"],[81,"D♭"],[82,"A♭7"],[83,"A♭7"],[84,"A♭7"],[85,"A♭7"],[86,"D♭"],[87,"D♭"],[88,"D♭"],[89,"D♭"],[90,"A♭7"],[91,"A♭7"],[92,"A♭7"],[93,"A♭7"],[94,"F7"],[95,"B♭m"],[96,"A♭7"],[97,"D♭"],[100,"A♭7"],[101,"D♭"],[102,"F7"],[103,"B♭m"],[104,"A♭7"],[105,"D♭"],[106,"E♭m"],[108,"A♭7"],[109,"D♭"],[110,"F7"],[111,"B♭m"],[112,"A♭7"],[113,"D♭"],[116,"A♭7"],[117,"D♭"],[118,"F7"],[119,"B♭m"],[120,"A♭7"],[121,"D♭"],[122,"E♭m"],[123,"D♭"],[124,"A♭7"],[125,"D♭"]],
 tips:[
  [5,12,"Two chords do nearly everything: D♭ is home and A♭7 pulls."],
  [21,24,"F7 to B♭m, then A♭7 to D♭: a small detour and back."],
  [29,32,"The low line climbs A, B♭, C, D♭. It pulls you up, back to home."],
  [50,52,"C7 to Fm: a sad moment in the slow part."],
  [65,68,"B♭7, E♭7, A♭7: each chord pulls to the next, like falling dominoes, all the way home."]]},

clair:{
 key:[[1,"D♭"],[37,"C♯m"],[43,"D♭"]],
 ch:[[1,"D♭"],[3,"B♭m"],[4,"A♭7"],[5,"E♭m"],[6,"E♭m"],[7,"B♭m"],[8,"A♭7"],[9,"D♭"],[10,"G♭"],[11,"D♭"],[12,"G♭"],[13,"D♭7"],[14,"B♭m"],[15,"E♭m"],[16,"G♭"],[17,"E♭m"],[18,"E♭m"],[19,"A♭7"],[20,"Adim"],[21,"G♭"],[22,"Cdim"],[23,"E♭m"],[24,"E♭m"],[25,"B♭m"],[26,"A♭7"],[27,"D♭7"],[28,"D♭7"],[29,"D♭"],[30,"E♭7"],[31,"G♭"],[32,"G♭"],[33,"E♭m"],[35,"D♭7"],[36,"D♭7"],[37,"C♯m"],[38,"F♯m"],[39,"F♯m"],[40,"B7"],[41,"F♯m"],[42,"F♯m"],[43,"A♭7"],[44,"A♭7"],[45,"E♭m"],[46,"A♭7"],[47,"E♭m"],[48,"E♭m"],[49,"E♭m"],[50,"E♭dim"],[51,"Fm"],[52,"F7"],[53,"B♭m"],[54,"A♭7"],[55,"E♭m"],[56,"Fm"],[57,"B♭m"],[58,"A♭7"],[59,"D♭7"],[60,"G♭"],[61,"D♭7"],[62,"B♭m"],[63,"B♭m"],[64,"E♭m"],[65,"A♭7"],[66,"D♭"],[67,"Fm"],[68,"D♭"],[69,"D♭m"],[70,"D♭m"],[71,"D♭"],[72,"D♭"]],
 tips:[
  [1,4,"Home is D♭, but Debussy hides it: the bass is not on the home note."],
  [13,14,"D♭7 pulls away to B♭m, where the free part begins."],
  [19,24,"Follow the lowest note: A♭, A, B♭, C, D♭, E♭. The bass climbs in every bar, and that lifts everything."],
  [27,30,"Home returns, spread into waves."],
  [37,42,"C♯m is the same key note as D♭, turned dark. That is why the climax feels urgent."],
  [43,46,"The bass rocks on A♭ and E♭, the notes that pull to D♭. You float above home without landing."],
  [51,53,"The opening again, with one new colour: A natural in bar 52 makes F7, which pulls to B♭m."],
  [66,72,"Home, but twice a dark chord with C flat and F flat passes over it, in bar 67 and in bars 69 to 70. In bar 71 the light returns."]]},

grande:{
 key:[[1,"E♭"],[21,"A♭"],[38,"E♭"],[53,"A♭"],[70,"D♭"],[87,"A♭"],[103,"D♭"],[168,"G♭"],[184,"E♭"],[208,"A♭"],[225,"E♭"]],
 ch:[[1,"B♭7"],[2,"B♭7"],[3,"B♭7"],[4,"B♭7"],[5,"B♭7"],[6,"E♭"],[7,"B♭7"],[8,"E♭7"],[10,"E♭"],[11,"B♭7"],[12,"E♭"],[13,"B♭7"],[14,"E♭"],[15,"B♭7"],[16,"E♭7"],[17,"D♭"],[18,"E♭"],[19,"B♭7"],[20,"E♭"],[21,"E♭7"],[22,"A♭"],[23,"A♭"],[24,"A♭dim"],[25,"A♭"],[26,"Ddim"],[27,"A♭"],[28,"E♭7"],[29,"A♭"],[30,"A♭"],[31,"A♭"],[32,"A♭dim"],[33,"A♭"],[34,"Ddim"],[35,"A♭"],[36,"E♭7"],[37,"Fm"],[38,"B♭7"],[39,"E♭"],[40,"B♭7"],[41,"E♭7"],[43,"E♭"],[44,"B♭7"],[45,"E♭"],[46,"B♭7"],[47,"E♭"],[48,"B♭7"],[49,"E♭7"],[50,"D♭"],[51,"E♭"],[52,"B♭7"],[53,"E♭7"],[54,"A♭"],[55,"A♭"],[56,"A♭dim"],[57,"A♭"],[58,"Ddim"],[59,"A♭"],[60,"E♭7"],[61,"A♭"],[62,"A♭"],[63,"A♭"],[64,"A♭dim"],[65,"A♭"],[66,"Ddim"],[67,"A♭"],[68,"E♭7"],[69,"A♭"],[70,"A♭7"],[71,"A♭7"],[72,"G♭"],[73,"D♭"],[74,"A♭7"],[75,"A♭7"],[76,"D♭"],[77,"D♭"],[78,"A♭7"],[79,"A♭7"],[80,"G♭"],[81,"D♭"],[83,"A♭7"],[85,"D♭"],[86,"D♭"],[87,"E♭7"],[88,"E♭7"],[89,"A♭"],[91,"E♭7"],[92,"E♭7"],[93,"E♭7"],[94,"A♭"],[95,"E♭7"],[96,"E♭7"],[97,"A♭"],[99,"E♭7"],[100,"E♭7"],[103,"A♭7"],[104,"A♭7"],[105,"G♭"],[106,"D♭"],[107,"A♭7"],[108,"A♭7"],[109,"D♭"],[110,"D♭"],[111,"A♭7"],[112,"A♭7"],[113,"G♭"],[114,"D♭"],[116,"A♭7"],[118,"D♭"],[119,"D♭7"],[120,"D♭7"],[121,"G♭"],[122,"G♭"],[123,"A♭7"],[124,"A♭7"],[125,"A♭7"],[126,"D♭"],[127,"D♭7"],[128,"D♭7"],[129,"G♭"],[130,"G♭"],[131,"A♭7"],[132,"A♭7"],[133,"A♭7"],[134,"D♭"],[135,"D♭"],[136,"B♭m"],[137,"F7"],[138,"B♭m"],[139,"Cdim"],[141,"F7"],[142,"B♭m"],[143,"B♭m"],[144,"B♭m"],[145,"F7"],[146,"B♭m"],[147,"Cdim"],[148,"B♭m"],[149,"F7"],[150,"B♭m"],[152,"D♭7"],[153,"D♭7"],[154,"G♭"],[155,"G♭"],[156,"A♭7"],[157,"A♭7"],[158,"A♭7"],[159,"D♭"],[160,"D♭7"],[161,"D♭7"],[162,"G♭"],[163,"G♭"],[164,"A♭7"],[165,"A♭7"],[166,"A♭7"],[167,"D♭"],[168,"D♭"],[169,"G♭"],[170,"A♭m"],[171,"D♭7"],[172,"G♭"],[173,"G♭"],[174,"A♭m"],[175,"D♭7"],[176,"G♭"],[177,"G♭"],[178,"Fdim"],[179,"D♭7"],[180,"G♭"],[181,"G♭"],[182,"A♭m"],[183,"D♭7"],[184,"G♭"],[187,"B♭"],[190,"Edim"],[191,"B♭"],[193,"B♭7"],[194,"E♭"],[196,"E♭7"],[198,"E♭"],[199,"B♭7"],[200,"E♭"],[201,"B♭7"],[202,"E♭"],[203,"B♭7"],[204,"E♭7"],[205,"D♭"],[206,"E♭"],[207,"B♭7"],[208,"E♭7"],[209,"A♭"],[210,"A♭"],[211,"A♭dim"],[212,"A♭"],[213,"Ddim"],[214,"A♭"],[215,"E♭7"],[216,"A♭"],[217,"A♭"],[218,"A♭"],[219,"A♭dim"],[220,"A♭"],[221,"Ddim"],[222,"A♭"],[223,"E♭7"],[224,"Fm"],[225,"B♭7"],[226,"E♭"],[227,"B♭7"],[228,"E♭7"],[230,"E♭"],[231,"B♭7"],[232,"E♭"],[233,"B♭7"],[234,"E♭"],[235,"B♭7"],[236,"E♭7"],[238,"Edim"],[240,"E♭"],[241,"B♭7"],[243,"E♭"],[244,"E♭"],[245,"E♭"],[246,"E♭"],[247,"E♭"],[248,"Cm"],[249,"E♭7"],[251,"A♭"],[252,"Fm"],[253,"Fm"],[254,"A♭"],[255,"A♭m"],[261,"B♭7"],[263,"E♭7"],[264,"E♭dim"],[265,"Fdim"],[266,"E♭"],[267,"B♭7"],[268,"E♭"],[269,"B♭7"],[270,"E♭7"],[271,"A♭"],[272,"A♭m"],[273,"E♭"],[274,"E♭"],[276,"E♭"],[278,"E♭"],[280,"E♭"],[282,"E♭"],[284,"B♭7"],[285,"B♭7"],[287,"Fdim"],[290,"Ddim"],[293,"Cm"],[294,"E♭"],[295,"Cm"],[296,"E♭"],[297,"E♭"],[298,"E♭"],[299,"E♭"],[300,"E♭"],[301,"E♭"],[302,"E♭"],[303,"E♭"],[304,"E♭"],[305,"E♭"],[306,"E♭"],[307,"E♭"],[309,"E♭"],[310,"E♭"]],
 tips:[
  [5,12,"B♭7 pulls, E♭ answers: a bright, simple dance."],
  [21,29,"The dance moves to A♭ major. E♭7 pulls, A♭ answers."],
  [70,77,"D♭ major now. A♭7 pulls, D♭ answers. It is always the same pair in a new place."],
  [87,94,"E♭7 is the loud pull, A♭ is the soft answer."],
  [119,126,"D♭7 pulls to G♭ in bars 121 and 122. Then A♭7 brings you back to D♭."],
  [136,143,"B♭m, the dark relative of D♭ major. F7 pulls, B♭m answers."],
  [169,176,"G♭ major, the softest key in the piece."],
  [185,192,"Only B♭ stays, again and again. It is the note that pulls to E♭, the main key."],
  [243,262,"The low E♭ never moves while the chords above it change. This is a pedal point."],
  [299,311,"Only E♭ remains. The music cannot leave home any more."]]}
};
