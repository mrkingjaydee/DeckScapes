import { getGamepadNavigationTrees } from "@decky/ui";

export type BulbType =
  "incandescent" | "led" | "c9" | "fairy";

export type HangingStyle =
  "scalloped" | "roof" | "natural";

export type Palette =
  "multi" | "warm" | "redgreen" | "ice";

export type Sequence =
  "steady" | "alternating" | "fade" |
  "chase" | "breathing" | "twinkle";

export type Speed = "normal" | "fast";

export interface LightOptions {
  style: HangingStyle;
  palette: Palette;
  sequence: Sequence;
  speed: Speed;
}

const defaults: LightOptions = {
  style: "scalloped",
  palette: "multi",
  sequence: "steady",
  speed: "normal"
};

type Stop = [number, string, number?];

const incPal = [
  ["#a62e36","#dc4548","#f4786b","#ffb4a0","#ffe5cf"],
  ["#227746","#42b86b","#81d99a","#b9edb5","#efffdc"],
  ["#375b9e","#547fc8","#86a8ef","#b8d0ff","#edf0ff"],
  ["#b38921","#e5b53e","#ffda74","#ffe9af","#fff6dc"],
  ["#b45a20","#eb8d36","#ffb669","#ffd5a0","#fff0ce"]
];

const ledPal = [
  ["#b90019","#ff0025","#ff1837","#ff5368","#ffbec8"],
  ["#007e27","#00e538","#16ff50","#55ff83","#caffd6"],
  ["#1027bc","#1245ff","#285cff","#527fff","#b0c7ff"],
  ["#b6a000","#efdf00","#fff000","#fff94a","#fffec2"],
  ["#ca4000","#ff6200","#ff8010","#ffa23c","#ffe0aa"]
];

const c9Pal = [
  ["#bc1021","#df172d","#fa3043","#ff5965","#ff929b","#ffd5cf","#ff5145"],
  ["#078638","#09b449","#10d661","#38ed80","#92f8ae","#d1ffe0","#65ff80"],
  ["#124ec1","#126bea","#258df9","#50adff","#94d1ff","#d1edff","#55caff"],
  ["#ce8b00","#edaa00","#ffc51a","#ffdd48","#fff08b","#fff8d1","#ffe74f"],
  ["#d54b08","#ed6810","#ff831d","#ffa74a","#ffca83","#ffe5bb","#ffb34b"]
];

const radiant = [
  ["#ff2943","#ff6978","#ffb1b6","#fff0e8"],
  ["#19ef58","#67ff94","#bcffd1","#f0fff4"],
  ["#247dff","#68bdff","#b5e3ff","#effaff"],
  ["#ffdc16","#fff05d","#fff9bd","#ffffeb"],
  ["#ff8718","#ffb954","#ffe0a0","#fff4dc"]
];

const clear = [
  "#81909e","#acbbc6","#d6e0e7","#edf4fa","#ffffff"
];

const incShape =
  "M-8 24 L8 24 L8.6 56 Q8.8 64 4.7 71 " +
  "Q2.9 74 2.4 79 Q5.3 82 2.3 85 Q0 87 -2.6 85 " +
  "Q-5.2 82 -2.4 79 Q-2.9 74 -4.7 71 " +
  "Q-8.8 64 -8.6 56Z";

const ledShape =
  "M-8 30 L8 30 L8 48 Q8 49.5 6.5 49.7 " +
  "Q0 50.8 -6.5 49.7 Q-8 49.5 -8 48Z";

const c9Shape =
  "M-12 14 Q-14.5 18 -15.8 22 L-15.6 22.4 " +
  "Q-17.5 26 -17.8 30 L-17.5 30.4 " +
  "Q-18.5 34 -17.8 38 L-17.5 38.4 " +
  "Q-17 42 -15.8 46 L-15.5 46.4 " +
  "Q-13.8 50 -11.5 55 L-11.2 55.2 " +
  "Q-9 59 -7 62 Q0 74 7 62 Q9 59 11.2 55.2 " +
  "L11.5 55 Q13.8 50 15.5 46.4 L15.8 46 " +
  "Q17 42 17.5 38.4 L17.8 38 " +
  "Q18.5 34 17.5 30.4 L17.8 30 " +
  "Q17.5 26 15.6 22.4 L15.8 22 Q14.5 18 12 14Z";

function path(d: string, fill: string, opacity = 1) {
  return `<path d="${d}" fill="${fill}" opacity="${opacity}"/>`;
}

function stroke(d: string, color: string, width: number, opacity = 1) {
  return `<path d="${d}" fill="none" stroke="${color}"
    stroke-width="${width}" opacity="${opacity}"
    stroke-linecap="round"/>`;
}

function ellipse(
  y: number, rx: number, ry: number,
  fill: string, opacity = 1, x = 0
) {
  return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"
    fill="${fill}" opacity="${opacity}"/>`;
}

function stops(values: Stop[]) {
  return values.map(([p,c,o]) =>
    `<stop offset="${p}" stop-color="${c}"
      stop-opacity="${o ?? 1}"/>`
  ).join("");
}

interface Artwork {
  defs: string;
  base: string;
  lit: string;
  front: string;
}

function artwork(
  type: BulbType,
  palette: Palette,
  k: number,
  id: string
): Artwork {
  let defs = "";
  const warm = palette === "warm";
  const ice = palette === "ice";

  function g(name: string, values: Stop[], vertical = false) {
    const key = id + name;
    defs += `<linearGradient id="${key}"
      x1="0" y1="0" x2="${vertical ? 0 : 1}"
      y2="${vertical ? 1 : 0}">
      ${stops(values)}</linearGradient>`;
    return `url(#${key})`;
  }

  function r(name: string, values: Stop[], extra = "") {
    const key = id + name;
    defs += `<radialGradient id="${key}" ${extra}>
      ${stops(values)}</radialGradient>`;
    return `url(#${key})`;
  }

  function clip(_shape: string, content: string) {
    return `<g clip-path="url(#${id}clip)">${content}</g>`;
  }

  function defineClip(shape: string) {
    defs += `<clipPath id="${id}clip">
      <path d="${shape}"/></clipPath>`;
  }

  let base = "", lit = "", front = "";

  if (type === "incandescent") {
    const c = warm ? clear : ice ?
      ["#527eaa","#76b3e9","#a3d7ff","#d2eeff","#f3fcff"] :
      incPal[k];

    const glass = g("glass", [
      [0,c[0],.35],[.055,c[2],.65],[.105,c[4],.94],
      [.15,c[3],.66],[.21,c[1],.43],[.29,c[0],.35],
      [.46,c[0],.19],[.62,c[1],.22],[.77,c[2],.38],
      [.87,c[3],.7],[.93,c[4],.85],[.97,c[1],.56],
      [1,c[0],.28]
    ]);

    const a = warm ?
      ["#ffe1a3","#ffca76","#ffb34f"] :
      [c[3],c[2],c[1]];

    const e = warm ?
      ["#fff9e7","#fff0c9","#ffd78d","#e8ac5b"] :
      [c[4],c[3],c[2],c[1]];

    const halo = r("halo",[
      [0,a[0],.8],[.3,a[1],.52],
      [.65,a[2],.13],[1,a[2],0]
    ]);

    const core = r("core",[
      [0,e[0]],[.12,e[1],.98],[.3,e[2],.88],
      [.55,e[3],.52],[1,e[3],0]
    ],'cx=".46" cy=".43" r=".6"');

    const shine = g("shine",[
      [0,c[4],.2],[.13,c[4],.95],[.5,c[3],.82],
      [.8,c[3],.38],[1,c[2],0]
    ],true);

    const shoulder = r("shoulder",[
      [0,c[4],.8],[.3,c[3],.4],
      [.75,c[1],.13],[1,c[1],0]
    ]);

    defineClip(incShape);

    base = path(incShape,glass);

    lit = ellipse(45,37,37,halo) +
      clip(incShape,
        ellipse(43,11.5,28,core) +
        ellipse(61,8.4,6,shoulder,.65) +
        ellipse(82.2,2.8,2.7,shoulder,1,-.8)
      );

    front =
      path("M-7.3 25 L-7.6 56 Q-7.6 64 -4.5 69 Q-3.2 71 -2.6 74 Q-3.6 67 -4.7 62 Q-5.6 56 -5.4 25Z",shine) +
      stroke("M-6.8 28 L-7 52 Q-7.1 61 -5.2 65",c[4],.85,.6) +
      path("M6.8 26 L7.4 56 Q7.4 63 4.3 70 Q3.1 73 2.8 76 Q4.1 65 4.8 57 L4.9 26Z",shine,.58) +
      stroke("M-8 24 Q0 29 8 24",c[3],.7,.65) +
      stroke("M-7.9 58 Q-1 64 7.8 58",c[3],.65,.38) +
      stroke("M-6.5 63 Q-5.3 68 -3.5 71",c[4],.66,.9) +
      stroke("M-2.8 81.5 Q-2 80.2 -.4 80.8",c[4],.65,.86) +
      `<rect x="-13.5" width="27" height="22" rx="2.3"
        fill="#294b37"/>
       <path d="M-6.5 3V19 M0 3V19 M6.5 3V19"
        stroke="#50735b" stroke-width="1.7"/>
       <rect x="-15" y="21" width="30" height="6.5"
        rx="1.8" fill="#40664c"/>`;

  } else if (type === "led") {
    const c = warm ? clear : ice ?
      ["#124b95","#208aff","#60baff","#a8e0ff","#ecfaff"] :
      ledPal[k];

    const e = warm ?
      ["#ffce73","#ffe19b","#fff1c8","#fff9e6","#fffff7"] : c;

    const values = [
      [0,0,.48],[.055,2,.65],[.12,4,.85],
      [.18,3,.65],[.25,2,.23],[.38,1,.08],
      [.62,1,.1],[.78,2,.24],[.9,4,.7],
      [.96,2,.55],[1,0,.4]
    ];

    const glass = g("glass",values.map(
      ([p,j,o]): Stop => [p,c[j],o*(warm ? 1 : .6425)]
    ));

    const halo = r("halo",[
      [0,e[3]],[.23,e[2],.888],[.48,e[1],.5325],
      [.82,e[1],.1195],[1,e[1],0]
    ]);

    const halo2 = r("halo2",[
      [0,e[3],.65],[.28,e[2],.6175],
      [.55,e[1],.325],[1,e[1],0]
    ]);

    const core = r("core",[
      [0,e[3]],[.12,e[3],.98],[.3,e[2],.95],
      [.7,e[1],.9],[1,e[1],0]
    ]);

    const hot = r("hot",[
      [0,e[4]],[.16,e[3]],[.42,e[2]],
      [.8,e[2],.65],[1,e[1],0]
    ]);

    const recess = r("recess",[
      [0,c[0],.65],[.45,c[1],.35],
      [.8,c[3],.7],[1,c[4],.9]
    ],'cx=".5" cy=".2" r=".8"');

    const shine = g("shine",[
      [0,"#fff",.3],[.2,"#fff",.8],
      [.7,c[4],.55],[1,c[3],.15]
    ],true);

    const metal = g("metal",[
      [0,"#76858b"],[.25,"#e1e8eb"],
      [.5,"#849197"],[.75,"#c2cdd0"],[1,"#62747a"]
    ]);

    defineClip(ledShape);

    base = path(ledShape,glass) +
      (warm ? "" : path(ledShape,c[1],.133)) +
      `<g opacity=".65">
       <path d="M-4.8 30 L-4.8 37 L-1.8 38 L-1.8 30Z
        M1.6 30 L1.6 38 L5 36 L5 30Z
        M-3.8 36 L3.8 36 Q2 40 0 40 Q-2 40 -3.8 36Z"
        fill="${metal}"/>
       <rect x="-1.1" y="36.2" width="2.2" height="1.6"
        rx=".4" fill="${warm ? "#e8dba3" : c[2]}"/>
       <path d="M0 36.4 Q1 33.5 3.5 34.5"
        stroke="#d1bd8d" stroke-width=".35" fill="none"/>
       </g>` +
      path("M-7.7 49.3 Q-3.9 46 -2.1 44 Q0 41 2.1 44 Q3.9 46 7.7 49.3 Q0 51 -7.7 49.3Z",recess);

    lit = ellipse(40,27.55,30.2,halo) +
      ellipse(40,19,23,halo2) +
      clip(ledShape,
        path(ledShape,e[2],.5525) +
        ellipse(39,10,15,core) +
        ellipse(41,8.5,12,hot,.65) +
        ellipse(44.5,5,5,hot,.8075)
      );

    front =
      path("M-7.1 30 L-7.1 48 L-5.4 48.4 L-5.4 30Z",shine) +
      path("M6.9 30 L6.9 48 L5.8 48.5 L5.8 30Z",shine,.63) +
      stroke("M-3.2 46.3 Q0 42.5 3.2 46.3",c[4],.55,.7) +
      stroke("M-7.4 49 Q0 50.5 7.4 49",c[4],.65,.75) +
      `<rect x="-10" y="-1" width="20" height="29"
        rx="2.5" fill="#294d39"/>
       <path d="M-5.5 3V23 M-1.8 3V23 M1.8 3V23 M5.5 3V23"
        stroke="#50735b" stroke-width="1.3"/>
       <path d="M-10.7 25 Q-11.5 29 -9.3 32 L9.3 32
        Q11.5 29 10.7 25Z" fill="#40664c"/>`;

  } else if (type === "c9") {
    const c = warm ?
      ["#96a8b7","#b2c1cc","#cbd7e0","#e2eaf0",
       "#f1f5f8","#ffffff","#ffdf91"] :
      ice ?
      ["#306b9d","#4799d9","#63b8ff","#94d8ff",
       "#c6edff","#f4fdff","#9bd7ff"] :
      c9Pal[k];

    const v = warm ?
      ["#ffd47c","#ffe8ac","#fff5d4","#fffdf2"] :
      ice ? ["#63b8ff","#a9e0ff","#d9f3ff","#f4fdff"] :
      radiant[k];

    const body = g("body",[
      [0,c[0]],[.08,c[2]],[.19,c[4]],[.29,c[2]],
      [.48,c[1]],[.68,c[2]],[.87,c[3]],
      [.96,c[1]],[1,c[2]]
    ]);

    const halo = r("halo",[
      [0,warm ? "#ffe7af" : c[3],1],
      [.3,warm ? "#ffc96d" : c[2],.675],
      [.65,warm ? "#efa94d" : c[1],.1625],
      [1,c[1],0]
    ]);

    const core = r("core",[
      [0,warm ? "#fff8e3" : c[5]],
      [.18,warm ? "#ffe6ad" : c[3]],
      [.42,warm ? "#ffd17c" : c[2],.9],
      [.73,warm ? "#ffbb55" : c[1],.45],
      [1,c[1],0]
    ]);

    const tip = g("tip",[
      [0,c[6],0],[.35,c[6],.06],[.65,c[6],.4],
      [.85,c[6],.88],[1,c[6],1]
    ],true);

    const rad = g("radiance",[
      [0,v[0],.95],[.2,v[1]],[.43,v[2]],
      [.6,v[1]],[.85,v[0]],[1,v[1]]
    ]);

    const hot = r("hot",[
      [0,v[3]],[.22,v[2]],[.5,v[1],.9],[1,v[0],0]
    ],'cx=".42" cy=".36" r=".75"');

    const socket = g("socket",[
      [0,"#18392d"],[.2,"#466b53"],[.4,"#294d39"],
      [.85,"#214431"],[1,"#19392c"]
    ]);

    for (let f=0;f<8;f++) {
      defs += `<linearGradient id="${id}facet${f}"
        x1="${f%2}" y1="${f%4<2 ? 0 : 1}"
        x2="${1-f%2}" y2="${f%4<2 ? 1 : 0}">
        ${stops([
          [0,c[f%3+2]],[.08,c[f%2+4]],[.19,c[3]],
          [.43,c[1+f%2]],[.79,c[2+f%2]],
          [.94,c[4]],[1,c[2]]
        ])}</linearGradient>`;
    }

    defineClip(c9Shape);

    let facets="", illumination="", reflections="";

    const pt = (x:number,y:number) =>
      `${19*Math.sin(x/24)} ${y}`;

    const tri = (a:string,b:string,c:string) =>
      `M${a} L${b} L${c}Z`;

    for (let row=0;row<12;row++) {
      for (let j=-3;j<=3;j++) {
        const a=j*7+(row%2)*3.5;
        const z=19+row*5;

        const t=pt(a,z-5);
        const l=pt(a-3.5,z);
        const rr=pt(a+3.5,z);
        const b=pt(a,z+5);
        const m=pt(a-.6,z+.6);

        const sparkle =
          Math.abs(Math.sin(row*13.7+j*8.3))**4;

        const q=.25+.75*sparkle;

        const idx=[
          Math.abs(row*3+j*5)%8,
          Math.abs(row*5+j*3+1)%8,
          Math.abs(row*7+j*3+2)%8,
          Math.abs(row*3+j*7+3)%8
        ];

        [
          tri(t,l,m),tri(t,rr,m),
          tri(l,b,m),tri(rr,b,m)
        ].forEach((d,f)=>{
          facets += path(
            d,`url(#${id}facet${idx[f]})`,
            f===3 ? .55 : 1
          );
        });

        facets += stroke(`M${l} L${t} L${rr}`,c[4],.28,.65);

        facets += path(tri(
          pt(a-3.1,z-.2),pt(a-.7,z-3.8),pt(a-1.3,z-.9)
        ),c[5],.15+.8*sparkle);

        illumination += path(
          tri(t,l,m),warm ? "#fff3c9" : c[5],q*.71
        );

        reflections +=
          path(tri(t,rr,m),v[1],.45) +
          path(tri(
            pt(a-3.1,z-.2),pt(a,z-4.7),pt(a-.5,z-.8)
          ),v[3],q) +
          stroke(`M${l} L${t}`,v[2],.45,q) +
          path(tri(m,rr,b),v[0],.3);
      }
    }

    base = path(c9Shape,body) + clip(c9Shape,facets);

    lit =
      (ellipse(36,47.61,56.8675,halo) + ellipse(36,47.61,56.8675,halo,.25)) +
      ellipse(36,56.8675,63.48,halo,.5) +
      clip(c9Shape,
        ellipse(29,23,42,core,.76) +
        ellipse(36,19,37,core,.4) +
        illumination +
        path(c9Shape,rad,.85) +
        ellipse(37,21,39,hot,.8) +
        path(c9Shape,tip,.8) +
        reflections
      );

    front =
      `<rect x="-12.5" width="25" height="16" rx="3"
        fill="${socket}"/>
       <path d="M-8 3V13 M-3 3V13 M2 3V13 M7 3V13"
        stroke="#50735b" stroke-width="1.4"/>`;

  } else {
    const c = warm ? "#ffdb8a" : ice ? "#80ccff" :
      ["#ff344b","#24ef75","#327aff","#ffdf43","#ff922b"][k];

    const resin = g("resin",[
      [0,"#e6edf0",.75],[.24,"#fff",.85],
      [.46,"#c6d5dc",.13],[.72,"#b6c7ce",.23],
      [1,"#edf4f8",.65]
    ],true);

    const halo = r("halo",[
      [0,warm ? "#fff5d1" : c,.65],
      [.27,c,.4225],
      [.6,warm ? "#ffbf65" : c,.1235],
      [1,c,0]
    ]);

    base = path(
      "M-10 0 Q-9 -4 -5 -5.5 Q0 -7 5 -5.5 " +
      "Q9 -4 10 0 Q9 4 5 5.5 Q0 7 -5 5.5 " +
      "Q-9 4 -10 0Z",resin
    ) + `<rect x="-3" y="-2" width="6" height="4"
      rx=".7" fill="#dbcda0" opacity=".8"/>`;

    lit = ellipse(0,36,36,halo) +
      ellipse(0,9,5.5,c,.85) +
      ellipse(0,4,2.6,"#fffdf0");

    front = stroke(
      "M-8 -2 Q-5 -5 2 -4.8","#fff",.8,.8
    );
  }

  return {defs,base,lit,front};
}

interface Layout {
  markup: string;
  count: number;
}

const cache = new Map<string,Layout>();
let serial = 0;

function createLayout(
  type: BulbType,
  style: HangingStyle,
  palette: Palette
): Layout {
  const key = `${type}:${style}:${palette}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const prefix = `ds${++serial}_`;
  const fairy = type === "fairy";
  const count = fairy ? 45 : type === "c9" ? 18 : 24;
  const W = 720;
  const scale = fairy ? .3135 : .48;
  const definitions: string[] = [];
  const parts: string[] = [];
  const colors = new Set<number>();

  // Smooth asymmetric, full-width cord geometry.
  const loosePoints = [
    [0,0],
    [85,12],
    [165,36],
    [240,29],
    [320,5],
    [390,0],
    [470,13],
    [550,37],
    [630,26],
    [720,0]
  ];

  function looseCord(x:number) {
    const px=Math.max(0,Math.min(720,x/W*720));

    let i=0;

    while (
      i<loosePoints.length-2 &&
      px>loosePoints[i+1][0]
    ) i++;

    const a=loosePoints[i];
    const b=loosePoints[i+1];

    const prev=loosePoints[Math.max(0,i-1)];
    const next=loosePoints[
      Math.min(loosePoints.length-1,i+2)
    ];

    const w=b[0]-a[0];
    const t=(px-a[0])/w;
    const t2=t*t;
    const t3=t2*t;

    const m0=(b[1]-prev[1])/(b[0]-prev[0]);
    const m1=(next[1]-a[1])/(next[0]-a[0]);

    return Math.max(0,
      (2*t3-3*t2+1)*a[1] +
      (t3-2*t2+t)*w*m0 +
      (-2*t3+3*t2)*b[1] +
      (t3-t2)*w*m1
    );
  }

  function cord(x:number) {
    if (style === "roof") return 1;
    if (style === "natural") {
      return looseCord(x);
    }
    return 25*Math.abs(Math.sin(Math.PI*x/(W/4)));
  }

  // Three full-width fairy-light swags.
  function fairyCord(x:number,s:number) {
    const u=x/W;
    const sag=4*u*(1-u);
    let y:number;

    if (s===0) {
      y=28+42*sag+3*Math.sin(2*Math.PI*u)*sag;
    } else if (s===1) {
      y=41+77*sag*(.78+.45*u) -
        1.5*Math.sin(2*Math.PI*u)*sag;
    } else {
      y=55+17*sag+9*Math.sin(Math.PI*u)*sag;
    }

    return y*.82;
  }

  for (let s=0;s<(fairy ? 3 : 1);s++) {
    for (let strand=0;strand<2;strand++) {
      let d="";
      for (let x=0;x<=W;x+=2) {
        const y = fairy ?
          fairyCord(x,s)+.72*Math.sin(x/2.7+strand*Math.PI) :
          cord(x)+.67*Math.sin(x/1.92+strand*Math.PI) *
            (style==="natural"
              ? Math.min(1,x/4,(W-x)/4)
              : 1);

        d += `${x===0 ? "M" : "L"}${x} ${y.toFixed(2)} `;
      }

      parts.push(stroke(
        d,
        fairy ? ["#93603e","#cf9763"][strand] :
          ["#294b34","#52714b"][strand],
        fairy ? .85 : .82
      ));
    }
  }

  for (let i=0;i<count;i++) {
    const s=i%3;

    const x=fairy ?
      (Math.floor(i/3)+.23+s*.33)*W/(count/3) :
      (i+.5)*W/count;

    const y=fairy ? fairyCord(x,s) : cord(x);

    const angle=fairy ?
      Math.atan2(fairyCord(x+1,s)-fairyCord(x-1,s),2)
        *180/Math.PI :
      style==="roof" ? 0 :
      style==="natural" ?
        Math.sin(i*4.7)*4 :
      12*Math.cos(Math.PI*x/(W/4));

    const k=palette==="redgreen" ? i%2 :
      palette==="ice" ? 2 :
      palette==="warm" ? 0 : i%5;

    const id=prefix+k+"_";

    if (!colors.has(k)) {
      colors.add(k);
      const a=artwork(type,palette,k,id);

      definitions.push(
        a.defs,
        `<g id="${id}base">${a.base}</g>`,
        `<g id="${id}lit">${a.lit}</g>`,
        `<g id="${id}front">${a.front}</g>`
      );
    }

    parts.push(`
      <g transform="translate(${x} ${y})
        rotate(${angle}) scale(${scale})">
        <use href="#${id}base"/>
        <use href="#${id}lit" data-emission="${i}"/>
        <use href="#${id}front"/>
      </g>`);
  }

  const result = {
    markup: `<svg xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 720 112"
      width="100%" height="100%">
      <defs>${definitions.join("")}</defs>
      ${parts.join("")}
    </svg>`,
    count
  };

  cache.set(key,result);

  // Bound cache size.
  if (cache.size>16) {
    const first=cache.keys().next().value;
    if (first!==undefined) cache.delete(first);
  }

  return result;
}

// Cache rasterized C9 artwork independently of animation.
const optimizedC9Cache =
  new Map<string, Promise<Layout>>();

const SPRITE_X = -70;
const SPRITE_Y = -34;
const SPRITE_W = 140;
const SPRITE_H = 140;
const SPRITE_RESOLUTION = 360;

async function rasterizeLayer(
  doc: Document,
  definitions: string,
  content: string
): Promise<string> {
  const source = `
    <svg xmlns="http://www.w3.org/2000/svg"
      width="${SPRITE_RESOLUTION}"
      height="${SPRITE_RESOLUTION}"
      viewBox="${SPRITE_X} ${SPRITE_Y}
        ${SPRITE_W} ${SPRITE_H}">
      <defs>${definitions}</defs>
      ${content}
    </svg>
  `;

  const img = doc.createElement("img");

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(
      new Error("C9 sprite decoding failed")
    );

    img.src =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(source);
  });

  const canvas = doc.createElement("canvas");

  canvas.width = SPRITE_RESOLUTION;
  canvas.height = SPRITE_RESOLUTION;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("C9 sprite canvas unavailable");
  }

  context.drawImage(
    img, 0, 0,
    SPRITE_RESOLUTION,
    SPRITE_RESOLUTION
  );

  const result = canvas.toDataURL("image/png");

  canvas.width = 0;
  canvas.height = 0;

  return result;
}

async function rasterizeC9(
  doc: Document,
  layout: Layout
): Promise<Layout> {
  const host = doc.createElement("div");
  host.innerHTML = layout.markup;

  const svg = host.querySelector("svg");
  const definitions = svg?.querySelector("defs");

  if (!svg || !definitions) {
    throw new Error("C9 artwork definitions missing");
  }

  const layers = Array.from(definitions.children)
    .filter(element =>
      element.tagName.toLowerCase() === "g"
    );

  if (!layers.length) {
    throw new Error("C9 artwork layers missing");
  }

  // Preserve every original gradient and clipping path
  // when generating the transparent sprites.
  const resources = Array.from(definitions.children)
    .filter(element =>
      element.tagName.toLowerCase() !== "g"
    )
    .map(element => element.outerHTML)
    .join("");

  for (const layer of layers) {
    const png = await rasterizeLayer(
      doc,
      resources,
      layer.innerHTML
    );

    layer.innerHTML = `
      <image
        x="${SPRITE_X}"
        y="${SPRITE_Y}"
        width="${SPRITE_W}"
        height="${SPRITE_H}"
        href="${png}"
        preserveAspectRatio="none"
      />
    `;
  }

  // The gradients and complex facets are now baked
  // into the sprites and no longer need rendering.
  Array.from(definitions.children)
    .filter(element =>
      element.tagName.toLowerCase() !== "g"
    )
    .forEach(element => element.remove());

  return {
    markup: svg.outerHTML,
    count: layout.count
  };
}

function getOptimizedC9(
  doc: Document,
  layout: Layout
): Promise<Layout> {
  const key = layout.markup;
  const cached = optimizedC9Cache.get(key);

  if (cached) return cached;

  const pending = rasterizeC9(doc, layout)
    .catch(error => {
      optimizedC9Cache.delete(key);
      throw error;
    });

  optimizedC9Cache.set(key, pending);

  // Limit retained artwork to control memory usage.
  if (optimizedC9Cache.size > 8) {
    const first = optimizedC9Cache.keys().next().value;

    if (first !== undefined) {
      optimizedC9Cache.delete(first);
    }
  }

  return pending;
}

export function startLights(
  doc: Document,
  type: BulbType,
  brightness: number,
  options: LightOptions = defaults
): () => void {
  if (type !== "c9") {
    return mountLights(
      doc, type, brightness, options
    );
  }

  if (!doc.defaultView || !doc.body) {
    return () => {};
  }

  let cancelled = false;
  let cleanup: (() => void) | null = null;

  const original = createLayout(
    type, options.style, options.palette
  );

  getOptimizedC9(doc, original).then(layout => {
    if (cancelled) return;

    cleanup = mountLights(
      doc, type, brightness, options, layout
    );

  }).catch(error => {
    if (cancelled) return;

    console.warn(
      "[DeckScapes] C9 sprite optimization failed",
      error
    );

    // Retain the original renderer as a fallback.
    cleanup = mountLights(
      doc, type, brightness, options, original
    );
  });

  return () => {
    cancelled = true;
    cleanup?.();
  };
}


// Adaptive status indicator readability.
// Independent of third-party themes and plugins.
function startAdaptiveStatusShadow(
  doc: Document,
  overlay: HTMLElement
): () => void {
  const win = doc.defaultView;
  if (!win) return () => {};

  const headerSelector =
    "._1E_SL1bTibeQ3PQRBZoS_-.GamepadMode";

  const statusSelector = [
    "._1Ka4TMacsEnWHBXCx3gp52",
    "._2HnVd7wV6yVaTiXfrBe3gq:has(svg):not(:has(.avatarHolder))",
    "._3alLbwNuYFj9rbo1Lh31eQ",
    "._1_6kL0vUt78Sy-ZAp63E3e",
    "._1HhLUvHH6BZLIOyOE80TVh"
  ].join(",");

  const marker =
    "data-deckscapes-adaptive-shadow";

  const style = doc.createElement("style");

  style.textContent = `
    [data-deckscapes-adaptive-shadow],
    [data-deckscapes-adaptive-shadow] span,
    [data-deckscapes-adaptive-shadow] div {
      text-shadow:
        0 1px 2px rgba(0,0,0,.75),
        0 0 1px rgba(0,0,0,.35) !important;
    }

    svg[data-deckscapes-adaptive-shadow],
    [data-deckscapes-adaptive-shadow] svg:not(svg svg) {
      filter:
        drop-shadow(0 1px 2px rgba(0,0,0,.65));
    }
  `;

  overlay.appendChild(style);

  const marked = new Set<Element>();

  function alpha(color: string): number {
    if (!color || color === "transparent") return 0;

    const values = color.match(/[0-9.]+%?/g);

    if (color.startsWith("rgba(") &&
        values && values.length === 4) {
      const value = values[3];
      return value.endsWith("%")
        ? parseFloat(value)/100
        : parseFloat(value);
    }

    if (color.startsWith("rgb(")) return 1;
    return 1;
  }

  function hasProtectiveSurface(
    el: Element,
    header: Element
  ): boolean {
    let current: Element | null = el;

    while (current) {
      const css = win!.getComputedStyle(current);

      if (alpha(css.backgroundColor) >= .18)
        return true;

      if (css.backgroundImage !== "none")
        return true;

      const blur = css.getPropertyValue(
        "backdrop-filter"
      ).trim();

      if (blur && blur !== "none")
        return true;

      if (current === header) break;
      current = current.parentElement;
    }

    return false;
  }

  function refresh() {
    const desired = new Set<Element>();
    const header =
      doc.querySelector("[data-deckscapes-sidebar-preview]") ??
      doc.querySelector(headerSelector);

    if (header) {
      const elements = Array.from(
        header.querySelectorAll(
          header.hasAttribute("data-deckscapes-sidebar-preview")
            ? statusSelector + ",button,[role='button'],span,svg:not(svg svg)"
            : statusSelector
        )
      );

      for (const el of elements) {
        const css = win!.getComputedStyle(el);
        const bounds = el.getBoundingClientRect();

        if (!bounds.width || !bounds.height)
          continue;

        if (css.display === "none" ||
            css.visibility === "hidden" ||
            Number(css.opacity) === 0)
          continue;

        if (
          header.hasAttribute("data-deckscapes-sidebar-preview") ||
          !hasProtectiveSurface(el, header)
        ) {
          desired.add(el);
        }
      }
    }

    for (const el of marked) {
      if (!desired.has(el)) {
        el.removeAttribute(marker);
        marked.delete(el);
      }
    }

    for (const el of desired) {
      if (!marked.has(el)) {
        el.setAttribute(marker, "");
        marked.add(el);
      }
    }
  }

  // Reevaluate on interface changes, not every frame.
  let pending = 0;

  function schedule() {
    if (pending) return;

    pending = win!.requestAnimationFrame(() => {
      pending = 0;
      refresh();
    });
  }

  const observer = new MutationObserver(records => {
    const relevant = records.some(record =>
      !overlay.contains(record.target)
    );

    if (relevant) schedule();
  });

  const root = doc.querySelector(".BasicUI");

  if (root) {
    observer.observe(root, {
      childList: true,
      subtree: true
    });
  }

  win.addEventListener("resize", schedule);

  refresh();

  return () => {
    observer.disconnect();

    if (pending)
      win.cancelAnimationFrame(pending);

    win.removeEventListener("resize", schedule);

    for (const el of marked)
      el.removeAttribute(marker);

    marked.clear();
    style.remove();
  };
}


// Keep lights visible while the native Quick Access
// sidebar is open, without restarting the renderer.
function startSidebarLayering(
  doc: Document,
  overlay: HTMLElement
): () => void {
  const win = doc.defaultView;

  if (!win) return () => {};

  const previewMarker =
    "data-deckscapes-sidebar-preview";

  const floatingMarker =
    "data-deckscapes-floating-status";

  let floatingStatus: Element | null = null;

  const previewStyle = doc.createElement("style");

  previewStyle.textContent = `
    [data-deckscapes-sidebar-preview] {
      overflow: visible !important;
    }

    [data-deckscapes-sidebar-preview] >
    :not([data-deckscapes-lights]) {
      position: relative;
      z-index: 2;
    }

    [data-deckscapes-floating-status] {
      z-index: 6000 !important;
    }

    [data-deckscapes-floating-status="static"] {
      position: relative !important;
    }
  `;

  overlay.appendChild(previewStyle);

  let activeHeader: Element | null = null;
  let sidebarWindow: Window | null = null;
  let disposed = false;
  let pending = 0;

  function findFloatingStatus(): Element | null {
    const viewport = win!.innerWidth;

    if (!viewport) return null;

    const avatars = doc.querySelectorAll(
      '[class*="avatarHolder"]'
    );

    const controls = [
      "._1Ka4TMacsEnWHBXCx3gp52",
      "._2HnVd7wV6yVaTiXfrBe3gq:has(svg):not(:has(.avatarHolder))",
      "._3alLbwNuYFj9rbo1Lh31eQ",
      "._1_6kL0vUt78Sy-ZAp63E3e",
      "._1HhLUvHH6BZLIOyOE80TVh"
    ].join(",");

    for (const avatar of avatars) {
      let el = avatar.parentElement;

      for (let depth = 0; el && depth < 9; depth++) {
        if (el === doc.body ||
            el.classList.contains("BasicUI")) break;

        const rect = el.getBoundingClientRect();

        if (rect.width >= viewport * 0.85) break;

        const compact =
          rect.width >= 120 &&
          rect.width <= viewport * 0.75 &&
          rect.height >= 20 &&
          rect.height <= 120 &&
          rect.top >= -10 &&
          rect.top <= 80 &&
          rect.bottom > 0 &&
          rect.right >= viewport * 0.75;

        if (compact && el.querySelector(controls)) {
          const css = win!.getComputedStyle(el);
          const bg = css.backgroundColor;

          const alpha = bg.startsWith("rgba(")
            ? Number(bg.slice(5, -1).split(",").pop())
            : bg === "transparent" ? 0 : 1;

          const blur =
            css.backdropFilter ||
            css.getPropertyValue("-webkit-backdrop-filter");

          const glass =
            (alpha > 0 && alpha < 1) ||
            Boolean(blur && blur !== "none");

          if (glass &&
              css.display !== "none" &&
              css.visibility !== "hidden" &&
              Number(css.opacity) > 0) {
            return el;
          }
        }

        el = el.parentElement;
      }
    }

    return null;
  }

  let cachedFallbackPanel: Element | null = null;
  let cachedFallbackHost: Element | null = null;

  function findFallbackLayer(): string | null {
    const viewport = win!.innerWidth;
    if (!viewport) return null;

    const nativeHeader = doc.querySelector(
      "._1E_SL1bTibeQ3PQRBZoS_-.GamepadMode"
    );

    const root = nativeHeader?.closest(".BasicUI");

    if (!root) return null;

    const rootZ = Number(
      win!.getComputedStyle(root).zIndex
    );

    if (!Number.isFinite(rootZ)) return null;

    function validPanel(el: Element): boolean {
      const r = el.getBoundingClientRect();

      if (r.width < 100 ||
          r.width > viewport * 0.75 ||
          r.height < 18 ||
          r.height > 100 ||
          r.top < -10 ||
          r.top > 60 ||
          r.right < viewport * 0.75) {
        return false;
      }

      const css = win!.getComputedStyle(el);

      if (css.display === "none" ||
          css.visibility === "hidden" ||
          Number(css.opacity) === 0) {
        return false;
      }

      const bg = css.backgroundColor;

      const alpha = bg.startsWith("rgba(")
        ? Number(bg.slice(5, -1).split(",").pop())
        : bg === "transparent" ? 0 : 1;

      const blur =
        css.backdropFilter ||
        css.getPropertyValue("-webkit-backdrop-filter");

      const glass =
        (alpha > 0 && alpha < 1) ||
        Boolean(blur && blur !== "none");

      if (!glass) return false;

      const icons = el.querySelectorAll("svg").length;
      const content = el.textContent ?? "";

      const statusText =
        /[0-9]+\s*%|[0-9]{1,2}:[0-9]{2}/.test(content);

      return icons >= 2 && statusText;
    }

    function hostLayer(host: Element): number | null {
      if (host.parentElement !== doc.body ||
          host === overlay ||
          host.contains(root!)) {
        return null;
      }

      const css = win!.getComputedStyle(host);
      const z = Number(css.zIndex);

      if (css.display === "none" ||
          css.visibility === "hidden" ||
          Number(css.opacity) === 0 ||
          css.position === "static" ||
          !Number.isFinite(z) ||
          z <= rootZ + 1 ||
          z >= 9998) {
        return null;
      }

      return z - 1;
    }

    if (cachedFallbackPanel?.isConnected &&
        cachedFallbackHost?.isConnected &&
        cachedFallbackHost.contains(cachedFallbackPanel)) {

      const z = hostLayer(cachedFallbackHost);

      if (z !== null && validPanel(cachedFallbackPanel)) {
        return String(z);
      }
    }

    cachedFallbackPanel = null;
    cachedFallbackHost = null;

    // Inspect only independent overlay hosts.
    // Do not scan the main Steam interface.
    for (const host of Array.from(doc.body.children)) {
      const z = hostLayer(host);

      if (z === null) continue;

      const candidates = [
        host,
        ...Array.from(host.querySelectorAll(
          "div,section,header,nav,[role='group']"
        )).slice(0, 300)
      ];

      for (const panel of candidates) {
        if (!validPanel(panel)) continue;

        let ancestor = panel.parentElement;
        let visible = true;

        while (ancestor && ancestor !== host) {
          const css = win!.getComputedStyle(ancestor);

          if (css.display === "none" ||
              css.visibility === "hidden" ||
              Number(css.opacity) === 0) {
            visible = false;
            break;
          }

          ancestor = ancestor.parentElement;
        }

        if (!visible) continue;

        cachedFallbackPanel = panel;
        cachedFallbackHost = host;

        return String(z);
      }
    }

    return null;
  }

  const watchedHeaders = new Set<Element>();

  const headerVisibilityObserver =
    new MutationObserver(() => {
      schedule();
    });

  function onHeaderTransition(event: Event) {
    if (event.target !== event.currentTarget) return;

    const property =
      (event as TransitionEvent).propertyName;

    if (property === "opacity" ||
        property === "visibility" ||
        property === "all") {
      schedule();
    }
  }

  function watchHeaderVisibility(headers: Element[]) {
    const unchanged =
      headers.length === watchedHeaders.size &&
      headers.every(el => watchedHeaders.has(el));

    if (unchanged) return;

    headerVisibilityObserver.disconnect();

    for (const el of watchedHeaders) {
      el.removeEventListener(
        "transitionend", onHeaderTransition
      );
      el.removeEventListener(
        "transitioncancel", onHeaderTransition
      );
    }

    watchedHeaders.clear();

    for (const el of headers) {
      watchedHeaders.add(el);

      headerVisibilityObserver.observe(el, {
        attributes: true,
        attributeFilter: [
          "style",
          "class",
          "hidden",
          "aria-hidden"
        ]
      });

      el.addEventListener(
        "transitionend", onHeaderTransition
      );

      el.addEventListener(
        "transitioncancel", onHeaderTransition
      );
    }
  }

  let previousTextEntryActive = false;

  let lastStableFallback: string | null = null;
  let fallbackBeforeSearch: string | null = null;
  let preserveFallbackUntil = 0;
  const searchRecoveryTimers = new Set<number>();

  function cancelSearchRecovery() {
    for (const timer of searchRecoveryTimers) {
      win!.clearTimeout(timer);
    }

    searchRecoveryTimers.clear();
  }

  function scheduleSearchRecovery() {
    cancelSearchRecovery();

    for (const delay of [100, 300, 600]) {
      const timer = win!.setTimeout(() => {
        searchRecoveryTimers.delete(timer);

        if (!disposed) {
          schedule();
        }
      }, delay);

      searchRecoveryTimers.add(timer);
    }
  }

  function refreshLayer() {
    if (disposed) return;

    const sidebarOpen =
      sidebarWindow !== null &&
      !sidebarWindow.document.hidden;

    const headers = Array.from(doc.querySelectorAll(
      "._1E_SL1bTibeQ3PQRBZoS_-.GamepadMode"
    ));

    watchHeaderVisibility(headers);

    const header = headers.find(el => {
      const bounds = el.getBoundingClientRect();
      const css = win!.getComputedStyle(el);

      return bounds.width > 0 &&
        bounds.height > 0 &&
        bounds.bottom > 0 &&
        bounds.top < 100 &&
        css.display !== "none" &&
        css.visibility !== "hidden" &&
        Number(css.opacity) > 0;
    }) ?? null;

    const steamRoot = header?.closest(".BasicUI");

    const focused = doc.activeElement;

    const textEntryActive = Boolean(
      focused?.matches(
        'input:not([type]), input[type="text"], input[type="search"], textarea, [role="searchbox"], [contenteditable="true"]'
      )
    );

    if (textEntryActive !== previousTextEntryActive) {
      previousTextEntryActive = textEntryActive;

      if (textEntryActive) {
        fallbackBeforeSearch = lastStableFallback;
        preserveFallbackUntil = 0;
        cancelSearchRecovery();
      } else {
        preserveFallbackUntil =
          fallbackBeforeSearch !== null
            ? win!.performance.now() + 500
            : 0;

        scheduleSearchRecovery();
      }
    }

    const preserveFallback =
      !textEntryActive &&
      fallbackBeforeSearch !== null &&
      win!.performance.now() < preserveFallbackUntil;

    const bounds = header?.getBoundingClientRect();

    const headerVisible = Boolean(
      header && bounds &&
      bounds.width > 0 && bounds.height > 0 &&
      win!.getComputedStyle(header).visibility !== "hidden" &&
      win!.getComputedStyle(header).display !== "none"
    );

    const previewHeader =
      headerVisible && header && steamRoot &&
      !textEntryActive && !preserveFallback
        ? header : null;

    if (activeHeader !== previewHeader) {
      activeHeader?.removeAttribute(previewMarker);

      activeHeader = previewHeader;
      activeHeader?.setAttribute(previewMarker, "");
    }

    const nextFloating =
      textEntryActive || preserveFallback
        ? null
        : findFloatingStatus();

    if (floatingStatus !== nextFloating) {
      floatingStatus?.removeAttribute(floatingMarker);
      floatingStatus = nextFloating;

      if (floatingStatus) {
        const position =
          win!.getComputedStyle(floatingStatus).position;

        floatingStatus.setAttribute(
          floatingMarker,
          position === "static" ? "static" : "positioned"
        );
      }
    }

    const floatingContainsHeader = Boolean(
      floatingStatus &&
      previewHeader &&
      floatingStatus.contains(previewHeader)
    );

    const floatingParent = floatingContainsHeader
      ? floatingStatus?.parentElement
      : null;

    // Header background: -1
    // Christmas lights: 1
    // Header foreground controls: 2
    const parent = (preserveFallback ? doc.body : null) ??
      floatingParent ?? previewHeader ??
      (sidebarOpen
        ? doc.body
        : steamRoot ?? doc.body);

    const fallbackLayer =
      preserveFallback
        ? fallbackBeforeSearch
        : !textEntryActive &&
          !previewHeader &&
          parent === doc.body
            ? findFallbackLayer()
            : null;

    if (!textEntryActive && !preserveFallback) {
      lastStableFallback = fallbackLayer;
    }

    const zIndex = textEntryActive
      ? "0"
      : floatingParent
        ? "1"
        : previewHeader
        ? "1"
        : fallbackLayer !== null
          ? fallbackLayer
          : sidebarOpen || !steamRoot
            ? "9998"
            : "5999";

    if (overlay.style.zIndex !== zIndex) {
      overlay.style.zIndex = zIndex;
    }

    if (parent && overlay.parentElement !== parent) {
      parent.appendChild(overlay);
    }
  }

  function bindSidebar() {
    if (disposed) return;

    let nextWindow: Window | null = null;

    try {
      const trees = getGamepadNavigationTrees();

      nextWindow = trees.find(
        (tree: { id?: string } | null | undefined) => tree?.id === "QuickAccess-NA"
      )?.m_Root?.m_element?.ownerDocument
        ?.defaultView ?? null;
    } catch {
      // Preserve normal layering if Steam's
      // navigation tree is temporarily unavailable.
    }

    if (nextWindow !== sidebarWindow) {
      sidebarWindow?.removeEventListener(
        "visibilitychange", refreshLayer
      );

      sidebarWindow = nextWindow;

      sidebarWindow?.addEventListener(
        "visibilitychange", refreshLayer
      );
    }

    refreshLayer();
  }

  function schedule() {
    if (disposed || pending) return;

    pending = win!.requestAnimationFrame(() => {
      pending = 0;
      bindSidebar();
    });
  }

  // Retry discovery when Steam creates or replaces
  // its interface. Ignore our own overlay mutations.
  const observer = new MutationObserver(records => {
    const relevant = records.some(record => {
      if (overlay.contains(record.target))
        return false;

      const changed = [
        ...Array.from(record.addedNodes),
        ...Array.from(record.removedNodes)
      ];

      return changed.some(node =>
        node !== overlay &&
        !overlay.contains(node)
      );
    });

    if (relevant) schedule();
  });

  observer.observe(doc.body, {
    childList: true,
    subtree: true
  });

  win.addEventListener("focus", schedule);
  win.addEventListener("resize", schedule);
  doc.addEventListener("focusin", schedule);
  doc.addEventListener("focusout", schedule);

  bindSidebar();

  return () => {
    disposed = true;

    cancelSearchRecovery();

    headerVisibilityObserver.disconnect();

    for (const el of watchedHeaders) {
      el.removeEventListener(
        "transitionend", onHeaderTransition
      );
      el.removeEventListener(
        "transitioncancel", onHeaderTransition
      );
    }

    watchedHeaders.clear();

    floatingStatus?.removeAttribute(floatingMarker);
    floatingStatus = null;

    observer.disconnect();

    sidebarWindow?.removeEventListener(
      "visibilitychange", refreshLayer
    );

    win.removeEventListener("focus", schedule);
    win.removeEventListener("resize", schedule);
    doc.removeEventListener("focusin", schedule);
    doc.removeEventListener("focusout", schedule);

    if (pending) {
      win.cancelAnimationFrame(pending);
    }

    activeHeader?.removeAttribute(previewMarker);
    activeHeader = null;
    previewStyle.remove();

    sidebarWindow = null;
  };
}

function mountLights(
  doc: Document,
  type: BulbType,
  brightness: number,
  options: LightOptions = defaults,
  preparedLayout?: Layout
): () => void {
  const win=doc.defaultView;
  if (!win || !doc.body) return ()=>{};

  const {style,palette,sequence,speed}=options;

  const power=Math.max(.1,Math.min(1,brightness/100));
  const layout=preparedLayout ??
    createLayout(type,style,palette);
  const overlay=doc.createElement("div");

  overlay.setAttribute("aria-hidden","true");
  overlay.setAttribute("data-deckscapes-lights","");

  Object.assign(overlay.style,{
    position:"fixed",
    top:"0",
    left:"0",
    width:"100%",
    aspectRatio:"720 / 112",
    pointerEvents:"none",
    zIndex:"9998",
    overflow:"hidden",
    contain:"layout paint style"
  });

  overlay.innerHTML=layout.markup;



  const nodes=Array.from(
    overlay.querySelectorAll<SVGElement>("[data-emission]")
  );

  nodes.forEach(node=>{
    node.setAttribute("opacity",String(power));
  });

  const steamHeader = doc.querySelector(
    "._1E_SL1bTibeQ3PQRBZoS_-.GamepadMode"
  );

  const steamRoot = steamHeader?.closest(".BasicUI");

  if (steamRoot && steamRoot.contains(steamHeader)) {
    overlay.style.zIndex = "5999";
    steamRoot.appendChild(overlay);
  } else {
    // Preserve the original global overlay when the
    // expected Steam interface is unavailable.
    overlay.style.zIndex = "9998";
    doc.body.appendChild(overlay);
  }

  const stopAdaptiveShadow =
    startAdaptiveStatusShadow(doc, overlay);

  const stopSidebarLayering =
    startSidebarLayering(doc, overlay);

  // Steady illumination has no active timer.
  if (sequence==="steady") {
    return ()=>{
      stopSidebarLayering();
      stopAdaptiveShadow();
      overlay.remove();
    };
  }

  // Animated sequences update only cached illumination.
  const start=win.performance.now();
  let stopped=false;
  let frame=0;
  let last=-Infinity;

  const previous=new Float32Array(nodes.length);
  previous.fill(-1);

  function tick(now:number) {
    if (stopped) return;

    // Target 30fps rather than the display refresh rate.
    if (now-last>=32) {
      last=now;
      const t=(now-start)/1000*(speed==="fast" ? 1.7 : 1);

      nodes.forEach((node,i)=>{
        let p=1;

        switch (sequence) {
          case "alternating":
            p=(Math.floor(t/1.4)+i)%2===0 ? 1 : 0;
            break;
          case "fade": {
            const wave=.5+.5*Math.cos(
              t*Math.PI/1.4+i*Math.PI
            );

            if (type==="c9") {
              const a=wave**2.5;
              const b=(1-wave)**2.5;
              p=a/(a+b);
            } else {
              p=wave;
            }
            break;
          }
          case "chase":
            p=((i-Math.floor(t/.25))%layout.count+
              layout.count)%layout.count<3 ? 1 : 0;
            break;
          case "breathing":
            p=.12+.88*(.5+.5*Math.cos(t*2*Math.PI/6));
            break;
          case "twinkle": {
            const wave=.5+.5*Math.sin(
              t*(1.1+.25*Math.sin(i*7.3))+i*2.399
            );

            if (type==="c9") {
              p=wave**2.8;
            } else {
              p=.2+.8*wave**1.4;
            }
            break;
          }
        }

        const value=Math.round(p*power*100)/100;

        if (Math.abs(previous[i]-value)>.005) {
          previous[i]=value;
          node.setAttribute("opacity",String(value));
        }
      });
    }

    frame=win!.requestAnimationFrame(tick);
  }

  frame=win.requestAnimationFrame(tick);

  return ()=>{
    stopped=true;
    win.cancelAnimationFrame(frame);
    stopSidebarLayering();
    stopAdaptiveShadow();
    overlay.remove();
  };
}
