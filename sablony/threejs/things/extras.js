// Plodiny, popínavé rostliny, stopy v terénu a stromy s obyvateli. Zápis f: 'made' vysvětluje made.js, ostatní čísla čte crop.js.
const M = 'made', print = 'soil#3a2c20';
const GROUPS = {
  'plodiny a záhony': {
    'kukurice': { n: 'Kukuřice', f: 'corn', h: 2.1, leaf: '#6a9a3a', leaf2: '#4e7a2c', crop: true, solid: 'none' },
    'repka': { f: 'flower', n: 'Řepka', h: 1.3, flower: 'spike', color: '#f2d81e', color2: '#e0c010', stems: 6, size: 0.09, leaf: '#7a9a5a', leaf2: '#5a7a44', leaves: 7, crop: true },
    'brambory-rostlina': { n: 'Bramborová nať', f: 'clump', h: 0.62, leafs: 46, leafSize: 0.32, wide: 0.55, spread: 0.7, mound: 0.72, flower: '#efeaf4', leaf: '#5a8a3c', leaf2: '#3e6a2c', crop: true },
    'cukrova-repa': { n: 'Cukrová řepa', f: 'clump', h: 0.61, leafs: 18, leafSize: 0.75, wide: 0.48, spread: 0.45, fruit: '#d8c8a4', fruits: 1, fruitSize: 0.2, root: true, stem: '#a8c87a', leaf: '#5a9a3c', leaf2: '#3e7a2c', crop: true },
    'dyne-rostlina': { n: 'Dýně na záhonu', f: 'clump', h: 0.39, flat: true, leafs: 26, leafSize: 0.62, wide: 0.95, spread: 2.1, fruit: '#e07a1e', fruits: 3, fruitSize: 0.42, ribs: 7, leaf: '#6a9a44', leaf2: '#4a7a30', crop: true },
    'zeli-rostlina': { n: 'Zelí na záhonu', f: 'clump', h: 0.32, ball: '#b8d49a', leaf: '#8ab88a', leaf2: '#5e8f66', crop: true },
    'salat-rostlina': { n: 'Salát na záhonu', f: 'clump', h: 0.23, leafs: 22, leafSize: 0.75, wide: 0.9, spread: 0.55, leaf: '#9ac84a', leaf2: '#6fa032', crop: true },
    'mrkev-rostlina': { n: 'Mrkev na záhonu', f: 'clump', h: 0.35, leafs: 30, leafSize: 0.5, wide: 0.28, spread: 0.45, fruit: '#e0762a', fruits: 1, fruitSize: 0.11, root: true, leaf: '#5f9a3a', leaf2: '#3f7a2a', crop: true },
    'zahon': { n: 'Zeleninový záhon', f: M, h: 0.74, p: 'b plank 0 0 -.62 2.5 .22 .05 mz; b plank -1.22 0 0 .05 .22 1.2 mx; b soil 0 .02 0 2.42 .17 1.2 bev=0; @ zeli-rostlina -.95 .18 -.33 n=3 step=0,0,.33; @ mrkev-rostlina -.48 .18 -.42 n=5 step=0,0,.21; @ salat-rostlina 0 .18 -.4 n=4 step=0,0,.27; @ cukrova-repa .5 .18 -.33 n=3 step=0,0,.33 k=.75; @ salat-rostlina 1 .18 -.4 n=4 step=0,0,.27; b wood 1.05 .15 .5 .02 .3 .02; b paper 1.05 .36 .515 .16 .1 .01' },
    'radek-zeleniny': { n: 'Řádek zeleniny', f: M, h: 0.42, p: 'p soil 0 0 0 3 .14 .5 k=3 wob=.08; @ zeli-rostlina -1.2 .1 0 n=6 step=.48,0,0' },
    'vinna-reva': { n: 'Vinná réva', f: 'vine', h: 1.6, form: 'wall', width: 0.95, stems: 7, leafs: 24, leafSize: 0.15, leafWide: 1, thick: 0.013, fruit: '#5a2f6a', cluster: true, fruits: 1, leaf: '#7aa040', leaf2: '#567d2c', fall: ['#d08a2a', '#a8401e'] },
    'vinice': { n: 'Vinice (řada)', f: M, h: 1.9, p: 'c wood -2 0 0 .045 1.9 n=3 step=2,0,0; t steel .004 -2,.7,0 2,.7,0; t steel .004 -2,1.2,0 2,1.2,0; t steel .004 -2,1.65,0 2,1.65,0; @ vinna-reva -1.5 0 .0 n=4 step=1,0,0' },
    'chmel': { n: 'Chmel', f: 'vine', h: 5.5, form: 'pole', around: 0.16, turns: 5, stems: 3, leafs: 60, leafSize: 0.2, leafWide: 0.9, thick: 0.01, fruit: '#b8c86a', fruits: 14, fruitSize: 0.035, leaf: '#6a9a3c', leaf2: '#4a7a2c' },
    'chmelnice': { n: 'Chmelnice (řada)', f: M, h: 6, p: 'c wood -2.4 0 0 .07 6 mx; t steel .008 -2.4,5.85,0 2.4,5.85,0; t steel .006 -2.4,5.8,0 -4,0,0 mx; t rope .005 -1.5,0,0 -1.5,5.85,0 n=4 step=1,0,0; @ chmel -1.5 0 0 n=4 step=1,0,0' },
  },
  'popínavé rostliny': {
    'popinava-rostlina': { n: 'Popínavá rostlina na zeď', f: 'vine', h: 2.5, form: 'wall', width: 0.95, stems: 14, leafs: 72, leafSize: 0.15, leaf: '#4f8a3a', leaf2: '#35682a', fall: ['#c8341e', '#8f2418'] },
    'brectan-na-zdi': { like: 'popinava-rostlina', n: 'Břečťan na zdi', h: 2.8, ever: true, leaf: '#2f5a2a', leaf2: '#1f4220', leafSize: 0.12, leafs: 90 },
    'popinava-ruze': { like: 'popinava-rostlina', n: 'Popínavá růže', h: 2.3, flower: '#e06a8a', flowers: 5, leafs: 40 },
    'popinavy-ker': { like: 'popinava-rostlina', n: 'Popínavý keř', h: 1.8, width: 1.5, stems: 14, leafs: 48, flower: '#f2efe4', flowers: 3 },
    'visici-liany': { n: 'Visící liány', f: 'vine', h: 3.2, form: 'hang', width: 0.7, stems: 10, leafs: 26, leafSize: 0.12, thick: 0.014, deep: 0.3, leaf: '#4f8a3a', leaf2: '#2f5f2a', ever: true, solid: 'none' },
    'liany-s-kvety': { like: 'visici-liany', n: 'Liány s květy', h: 2.6, flower: '#b88ae0', flowers: 6, leafs: 20 },
    'pobrezni-liany': { n: 'Pobřežní liány', f: 'vine', h: 0.16, form: 'ground', width: 8, stems: 9, leafs: 26, leafSize: 0.1, leafWide: 1, thick: 0.01, flower: '#c86ab8', flowers: 2, leaf: '#5a9a4a', leaf2: '#3a7a3a', ever: true, solid: 'none' },
    'liana-kolem': { n: 'Liána kolem kmene', f: 'vine', h: 4, form: 'pole', around: 0.34, turns: 2, stems: 3, leafs: 40, thick: 0.02, leaf: '#4f8a3a', leaf2: '#2f5f2a', ever: true, solid: 'none' },
    'strom-popinavy': { n: 'Strom s popínavými rostlinami', f: M, h: 8.9, solid: 0.03, p: '@ buk 0 0 0 k=.5; @ liana-kolem 0 0 0' },
    'strom-s-lianami': { n: 'Strom s visícími liánami', f: M, h: 7, solid: 0.03, p: '@ dub 0 0 0 k=.5; @ visici-liany 1.8 1.6 .6 ry=30; @ visici-liany -1.6 1.9 -.8 ry=100; @ visici-liany .2 1.7 1.9 ry=170; @ visici-liany -.6 1.9 -2 ry=20' },
    'strom-s-dutinou': { n: 'Strom s dutinou', f: M, h: 7.4, solid: 0.03, p: '@ dub 0 0 0 k=.5; @ dutina 0 1.25 .27' },
    'strom-s-hnizdem': { n: 'Strom s hnízdem', f: M, h: 4.8, solid: 0.03, p: '@ briza 0 0 0 k=.45 ; t bark#d8d4c8 .035 0,3.4,0 .35,3.65,.25 .8,3.9,.5 end=.015; t bark#d8d4c8 .025 .35,3.65,.25 .45,3.85,.65 end=.01; @ ptaci-hnizdo .46 3.72 .4 k=1.8; @ kos .8 3.93 .5 ry=60' },
    'dutina': { n: 'Dutina', f: M, h: 0.38, big: 0.4, p: 's rubber 0 .22 0 .14 sq=.8,1.25,.35; l bark 0 .22 .02 .1,-.03 .15,-.035 .175,0 .15,.035 .1,.03 rx=90; s bark .1 .38 .02 .05; s bark -.11 .1 .02 .05' },
  },
  'stopy v terénu': {
    'stopy-lidske': { n: 'Lidské stopy', f: M, h: 0.006, big: 2, p: `x ${print} -.11 .001 -1 .006 -.035,-.13 .035,-.13 .04,-.05 .03,0 .045,.07 .035,.13 0,.145 -.035,.13 -.045,.07 -.03,0 -.04,-.05 rx=-90 bev=0 n=3 step=0,0,.75; x ${print} .11 .001 -.63 .006 -.035,-.13 .035,-.13 .04,-.05 .03,0 .045,.07 .035,.13 0,.145 -.035,.13 -.045,.07 -.03,0 -.04,-.05 rx=-90 bev=0 n=3 step=0,0,.75` },
    'stopy-bose': { n: 'Bosé stopy', f: M, h: 0.0077, big: 2, p: `x ${print} -.1 .001 -.9 .006 -.025,-.11 .025,-.11 .03,-.05 .018,0 .038,.06 .03,.095 -.03,.095 -.036,.05 -.03,-.05 rx=-90 bev=0 n=3 step=0,0,.7; s ${print} -.123 .002 -1.012 .0125 sq=1,.3,1.2 n=3 step=0,0,.7; s ${print} -.099 .002 -1.013 .0085 sq=1,.3,1.2 n=3 step=0,0,.7; s ${print} -.08 .002 -1.006 .008 sq=1,.3,1.2 n=3 step=0,0,.7; x ${print} .1 .001 -.55 .006 -.025,-.11 .025,-.11 .03,-.05 .036,.05 .03,.095 -.03,.095 -.038,.06 -.018,0 -.03,-.05 rx=-90 bev=0 n=3 step=0,0,.7; s ${print} .123 .002 -.662 .0125 sq=1,.3,1.2 n=3 step=0,0,.7; s ${print} .099 .002 -.663 .0085 sq=1,.3,1.2 n=3 step=0,0,.7` },
    'stopy-tlap': { n: 'Otisky tlap', f: M, h: 0.012, big: 1.5, p: `s ${print} -.07 .002 -.8 .028 sq=1.1,.22,.9 n=3 step=0,0,.6; s ${print} -.1 .002 -.835 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} -.08 .002 -.85 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} -.058 .002 -.85 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} -.038 .002 -.835 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} .07 .002 -.58 .028 sq=1.1,.22,.9 n=3 step=0,0,.6; s ${print} .1 .002 -.615 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} .08 .002 -.63 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} .058 .002 -.63 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6; s ${print} .038 .002 -.615 .0125 sq=.8,.4,1.2 n=3 step=0,0,.6` },
    'stopy-kopyt': { n: 'Stopy kopyt', f: M, h: 0.013, big: 2, p: `s ${print} -.09 .002 -1 .026 sq=.55,.25,1.5 n=4 step=0,0,.6; s ${print} -.058 .002 -1 .026 sq=.55,.25,1.5 n=4 step=0,0,.6; s ${print} .06 .002 -.7 .026 sq=.55,.25,1.5 n=4 step=0,0,.6; s ${print} .092 .002 -.7 .026 sq=.55,.25,1.5 n=4 step=0,0,.6` },
    'zvireci-stezka': { n: 'Zvířecí stezka', f: M, h: 0.12, big: 5, p: 'x soil#6a5238 0 .002 0 .012 -.35,-2.6 .1,-2.6 .3,-1.2 .15,.2 .4,1.4 .25,2.6 -.2,2.6 -.12,1.3 -.35,.1 -.2,-1.2 rx=-90 bev=0; @ stopy-kopyt 0 .012 -1.3; @ stopy-kopyt .08 .012 1.1; s stone .5 .0 -1 .05; s stone -.42 .0 .6 .06; s stone .6 0 1.8 .04' },
    'koleje-v-blate': { n: 'Vyjeté koleje', f: M, h: 0.062, big: 5, p: 'x mud#3e3022 -.75 .003 0 .01 -.16,-2.5 .15,-2.5 .18,0 .16,2.5 -.15,2.5 -.18,0 rx=-90 bev=0 mx; p mud#5a4632 -.95 0 0 .1 .05 5 k=2.4 wob=.3 mx; p mud#5a4632 -.55 0 0 .1 .045 5 k=2.4 wob=.3 mx' },
  },
  'poškozené věci': {
    'roztrhana-latka': { n: 'Roztrhaná látka', f: M, h: 1.6, p: 't wood .02 -.7,1.58,0 .7,1.58,0; x cloth 0 0 0 .012 -.62,1.56 .62,1.56 .6,.9 .52,.62 .56,.42 .44,.66 .36,.3 .27,.72 .2,.95 .12,.6 .05,.22 -.04,.5 -.13,.38 -.2,.75 -.32,.55 -.4,.12 -.47,.5 -.58,.7 -.6,1.1 bev=0; x cloth#5f2a24 .08 .02 .06 .012 -.1,0 .05,-.02 .12,.06 .02,.12 -.12,.08 rx=-84 bev=0' },
    'rozbita-elektronika': { n: 'Rozbitá elektronika', f: M, h: 0.46, p: 'b plastic#2a2c30 0 0 0 .7 .46 .08 rx=-8; x screen 0 .05 .045 .006 -.3,0 -.08,.02 -.02,.16 .06,.03 .3,0 .3,.36 .12,.36 .05,.22 -.05,.36 -.3,.36 rx=-8 bev=0; b plastic#3f7a44 .05 .16 .05 .3 .16 .006 rx=-8; c steel -.05 .2 .06 .015 .02 n=3 step=.07,0,0; t copper .003 .1,.2,.06 .2,.12,.14 .28,.02,.2; t paint#b8302a .003 -.1,.18,.06 -.16,.1,.16 -.22,.015,.24; x screen .2 .004 .26 .004 0,0 .1,.03 .05,.1 rx=-90 bev=0; x screen -.12 .004 .3 .004 0,0 .07,-.02 .08,.06 .02,.05 rx=-90 bev=0' },
    'hromada-trosek': { n: 'Hromada trosek', f: M, h: 0.92, p: 'p concrete 0 0 0 1.8 .45 1.3 k=2 wob=.35; b wood -.5 .1 .3 1.3 .05 .14 rz=24 ry=20; b wood .3 .25 -.2 1.1 .05 .12 rz=-18 ry=-40; b brick .5 .3 .35 .24 .08 .12 ry=30 rz=12; b brick .1 .42 .25 .24 .08 .12 ry=80; b brick -.6 .3 -.2 .24 .08 .12 ry=-20 rx=14; b concrete .7 .05 -.4 .5 .2 .4 rz=20 ry=15; t rust .012 .3,.3,-.1 .7,.6,.1 .8,.75,.3; t rust .012 -.2,.35,0 -.3,.7,.2' },
  },
};
export const EXTRA_GROUPS = Object.keys(GROUPS);
export const EXTRAS = Object.fromEntries(Object.entries(GROUPS).flatMap(([g, list]) => Object.entries(list).map(([id, d]) => [id, { ...d, g }])));
