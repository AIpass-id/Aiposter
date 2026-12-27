/** Programs of strong posters. Claude learns the level and the technique from them. */
export const examples = [
  {
    about: "A ticket for a stone age park, 1080 by 1920. The product stands free in its world, and the dark cave floor carries the texts, so no box is needed.",
    code: `const night="#2b1710", rock="#5a2f1c", clay="#b5562b", sand="#f2c27a", cream="#fff1d6", fire="#ffb21e";
// Far: evening sky with a huge pale sun, a volcano and hills
const sky='<rect width="1080" height="1920" fill="'+linear("#f6b45c","#d9632f",90)+'"/>';
const sun='<circle cx="700" cy="980" r="470" fill="#ffffff"/><circle cx="700" cy="980" r="540" fill="#ffe3a8" opacity=".35"/>';
const volcano='<path d="M-60 1330L170 860q50 -40 110 0L520 1330Z" fill="#a4451f"/><path d="M170 860q50 -40 110 0l38 74q-30 40 -58 6q-22 60 -52 4q-34 34 -74 -8Z" fill="'+fire+'"/>';
const smoke=cloud(150,760,260,"#8e3a1e",.5)+cloud(330,690,200,"#8e3a1e",.35);
const hills=waves(1220,["#8a3d1f",rock],{step:120,height:46});
// Middle: the rock he stands on
const ground='<path d="M0 1330Q200 1262 420 1300T860 1275T1080 1300V1920H0Z" fill="'+night+'"/>';
// Near: cave roof with stalactites, palms, bones
const roof='<path d="M0 0H1080V230Q1050 260 1030 400Q1010 270 965 215Q940 260 925 310Q900 200 830 160Q560 110 250 160Q170 170 130 215Q100 225 75 200Q40 240 0 250Z" fill="'+night+'"/>';
const fern=(x,y,a,l,c)=>leaf(x,y,a,l,c,{kind:"palm"});
const plants=fern(1090,1380,-125,420,"#3f5a2a")+fern(1100,1400,-155,380,"#56762f")+fern(-20,1370,-60,330,"#3f5a2a")+fern(-30,1390,-30,260,"#56762f");
const bone=(x,y,r,s)=>'<g transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')" fill="'+cream+'"><rect x="-70" y="-13" width="140" height="26" rx="10"/><circle cx="-74" cy="-15" r="20"/><circle cx="-74" cy="15" r="20"/><circle cx="74" cy="-15" r="20"/><circle cx="74" cy="15" r="20"/></g>';
return poster(sky,sun,volcano,smoke,hills,ground,
 photo(1,{x:350,y:640,w:680,h:760,cut:true}),
 roof,plants,bone(930,1850,-14,1),bone(140,1840,16,.8),
 title([["MISS THE"],["STONE AGE?",{fill:fire}]],{x:92,y:290,w:800,h:300,fill:cream,align:"left",outline:night,outlineWidth:10,depth:[night,14]}),
 // The texts stand in the dark cave floor, on two edges.
 text("ENTRY TICKET",{x:80,y:1440,w:920,h:92,weight:900,align:"left",lines:1,fill:cream}),
 text("One day with the first people on earth",{x:80,y:1566,w:400,h:160,size:44,weight:500,align:"left",lines:3,leading:1.3,fill:sand}),
 tag(530,1562,470,104,fire,{label:"Rp30.000",fill:night,hole:night,rotate:-2}),
 button("JOIN NOW",{x:530,y:1692,w:470,h:76,flat:true,fill:cream,color:night,weight:900,size:36}));`,
  },
  {
    about: "Toy money, 1080 by 1080. The whole poster is a game board, with a few large playing pieces at the edges.",
    code: `const ink = "#12352b", red = "#e5322d", paper = "#d9efdc";
const cols = ["#8a4b2a", "#7cc7ea", "#d9498f", "#f08a24", "#e5322d", "#f7cf2e", "#2a9d57", "#2456a6"];
// The poster is the game board: colored squares around the edge.
const ring = 74, n = 9, step = (1080 - ring * 2) / n;
const cell = (i, side) => {
  const c = cols[(i + side * 3) % 8], a = ring + i * step;
  const strip = 26;
  const q = side === 0 ? [a, 0, step, ring, a, ring - strip, step, strip] : side === 1 ? [1080 - ring, a, ring, step, 1080 - ring, a, strip, step]
    : side === 2 ? [a, 1080 - ring, step, ring, a, 1080 - ring, step, strip] : [0, a, ring, step, ring - strip, a, strip, step];
  return \`<rect x="\${q[0]}" y="\${q[1]}" width="\${q[2]}" height="\${q[3]}" fill="#f4fbf2" stroke="\${ink}" stroke-width="4"/><rect x="\${q[4]}" y="\${q[5]}" width="\${q[6]}" height="\${q[7]}" fill="\${c}" stroke="\${ink}" stroke-width="4"/>\`;
};
const corner = (x, y, c) => \`<rect x="\${x}" y="\${y}" width="\${ring}" height="\${ring}" fill="\${c}" stroke="\${ink}" stroke-width="4"/>\`;
const board = \`<rect width="1080" height="1080" fill="\${paper}"/>\` + times(4, (s) => times(n, (i) => cell(i, s))) + corner(0, 0, "#f7cf2e") + corner(1006, 0, red) + corner(0, 1006, red) + corner(1006, 1006, "#f7cf2e");
const sun = \`<circle cx="540" cy="585" r="400" fill="#bfe3c6"/>\`;
const bill = (x, y, s, r, c) => lifted(\`<g transform="translate(\${x} \${y}) rotate(\${r}) scale(\${s})"><path d="M-100 -46Q-50 -64 0 -46T100 -46V46Q50 64 0 46T-100 46Z" fill="\${c}"/><path d="M-84 -32Q-42 -48 0 -32T84 -32V32Q42 48 0 32T-84 32Z" fill="none" stroke="#ffffff" stroke-width="5"/><circle r="24" fill="#ffffff"/><circle r="13" fill="\${c}"/></g>\`, 7);
const die = (x, y, s, r, pips) => lifted(\`<g transform="translate(\${x} \${y}) rotate(\${r}) scale(\${s})"><path d="M-50 -50L-22 -84H82L50 -50Z" fill="#ffffff"/><path d="M50 -50L82 -84V18L50 50Z" fill="#c9d3cd"/><rect x="-54" y="-54" width="108" height="108" rx="14" fill="#f3f6f3"/>\${pips.map(([a, b]) => \`<circle cx="\${a * 28}" cy="\${b * 28}" r="11" fill="\${red}"/>\`).join("")}</g>\`, 9);
const house = (x, y, s, c) => lifted(\`<g transform="translate(\${x} \${y}) scale(\${s})"><path d="M50 -10L92 -34V32L50 60Z" fill="\${shade(c, -0.35)}"/><path d="M0 -60L42 -84L98 -36L50 -8Z" fill="\${shade(c, -0.18)}"/><path d="M-50 -8L0 -60L50 -8V60H-50Z" fill="\${c}"/><rect x="-14" y="16" width="28" height="44" fill="\${shade(c, -0.45)}"/></g>\`, 8);
const pawn = (x, y, s, c) => lifted(\`<g transform="translate(\${x} \${y}) scale(\${s})"><path d="M-46 80Q-46 56 -22 50Q-10 10 -16 -18H16Q10 10 22 50Q46 56 46 80Z" fill="\${c}"/><rect x="-28" y="-30" width="56" height="16" rx="8" fill="\${shade(c, -0.25)}"/><circle cy="-54" r="32" fill="\${c}"/><circle cx="-10" cy="-64" r="9" fill="#ffffff" opacity=".6"/></g>\`, 8);
return poster(
  board, sun,
  bill(900, 140, 0.95, 18, "#f08a24"), bill(985, 330, 0.8, -28, "#2456a6"),
  title([["NEED"], ["MONEY?", { fill: "#f7cf2e" }]], { x: 122, y: 118, w: 560, h: 270, fill: "#ffffff", align: "left", outline: ink, outlineWidth: 9, depth: [ink, 12] }),
  die(790, 285, 1.0, -12, [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]]),
  photo(1, { x: 140, y: 432, w: 800, h: 340, radius: 14, frame: [["#ffffff", 16]], rotate: -4 }),
  house(1000, 775, 0.95, "#2a9d57"), pawn(82, 420, 1.0, "#f7cf2e"),
  text("PLAY MONEY", { x: 112, y: 830, w: 450, h: 68, weight: 900, fill: ink, align: "left", lines: 1 }),
  text("For every board game night at home", { x: 112, y: 916, w: 420, h: 84, weight: 500, fill: ink, align: "left", size: 40, lines: 2 }),
  tag(590, 818, 385, 88, red, { label: "Rp40.000", rotate: -2 }),
  button("ORDER NOW", { x: 590, y: 930, w: 385, h: 70, fill: ink, flat: true, weight: 900, size: 36 }),
);`,
  },
  {
    about: "A sticker of a duck with headphones, 1080 by 1920. The photo becomes the label of a record on its player.",
    code: `const ink="#17130f", sun="#ffcf3f", cream="#fff3c4", red="#e8452c", deep="#f0a91e";
// The world: a record on its player, sound waves, peeled stickers.
const waveRings = times(6,(i)=>\`<circle cx="540" cy="955" r="\${430+i*120}" fill="none" stroke="#ffffff" stroke-width="26" opacity="\${0.5-i*0.07}"/>\`);
const record = lifted(\`<g><circle cx="540" cy="955" r="380" fill="\${ink}"/>\${times(7,(i)=>\`<circle cx="540" cy="955" r="\${292+i*12}" fill="none" stroke="#3a332c" stroke-width="3"/>\`)}<path d="M540 955L270 696A380 380 0 0 1 409 599Z" fill="#ffffff" opacity=".12"/><path d="M540 955L810 1214A380 380 0 0 1 671 1311Z" fill="#ffffff" opacity=".12"/></g>\`,14);
const arm = lifted(\`<g><circle cx="962" cy="620" r="62" fill="#ffffff"/><circle cx="962" cy="620" r="30" fill="\${red}"/><path d="M962 620L985 860L858 1070" fill="none" stroke="#ffffff" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/><rect x="816" y="1040" width="62" height="96" rx="10" transform="rotate(28 847 1088)" fill="\${red}"/></g>\`,8);
const note = (x,y,s,r,c)=>lifted(\`<g transform="translate(\${x} \${y}) rotate(\${r}) scale(\${s})"><g stroke="#ffffff" stroke-width="22" stroke-linejoin="round" fill="#ffffff"><path d="M-30 60V-70L60 -90V40H44V-52L-14 -39V60Z"/><ellipse cx="-42" cy="62" rx="34" ry="25"/><ellipse cx="32" cy="42" rx="34" ry="25"/></g><path d="M-30 60V-70L60 -90V40H44V-52L-14 -39V60Z" fill="\${c}"/><ellipse cx="-42" cy="62" rx="34" ry="25" fill="\${c}"/><ellipse cx="32" cy="42" rx="34" ry="25" fill="\${c}"/></g>\`,7);
// The texts stand on a dark front of the player.
const tape = lifted(\`<rect x="0" y="1330" width="1080" height="700" fill="\${ink}"/><path d="M0 1330H1080" stroke="\${red}" stroke-width="14"/>\`,0);
return poster(
  background("#ffd95c",deep,{texture:"none",y:.52}), waveRings,
  note(945,120,1.25,14,red), note(40,760,.95,-16,ink), note(1015,470,.8,-10,ink), note(110,1215,.95,12,red),
  text("FOR MUSIC LOVERS",{x:80,y:180,w:560,h:44,weight:900,align:"left",fill:ink,spacing:.12,lines:1,size:44}),
  record, photo(1,{x:265,y:680,w:550,shape:"circle",frame:[["#ffffff",18]],flat:true}), arm,
  title([["NEED A",{fill:"#ffffff"}],["STICKER?",{fill:sun}]],{x:92,y:254,w:760,h:350,outline:ink,outlineWidth:11,depth:[ink,16],align:"left"}),
  tape,
  text("DUCK STICKER",{x:80,y:1400,w:920,h:96,weight:900,align:"left",fill:sun,lines:1}),
  text("Premium material that never tears",{x:80,y:1560,w:400,h:180,weight:500,align:"left",fill:cream,size:44,lines:3,leading:1.35}),
  tag(530,1546,470,108,red,{label:"Rp40.000",hole:ink,rotate:0}),
  button("BUY NOW",{x:530,y:1690,w:470,h:76,fill:"#ffffff",color:ink,flat:true,weight:900,size:36}),
);`,
  },
];
