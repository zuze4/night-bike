// Tunable numbers and small shared helpers.
// ---------- config ----------
export const MOBILE = matchMedia('(pointer: coarse)').matches;
export const ROAD_HALF = 4.5;
export const MAX_SPEED = 12;              // units/s (about 43 km/h on display)
export const PEDAL_ACCEL = 4, COAST_DRAG = 0.9, BRAKE = 10;
export const STEER_RATE = 5;              // sideways units/s at full speed
export const WHEEL_R = 0.37;
export const ROUTE_LEN = 5000;            // metres from the gate to the viewpoint; js/route.js has the turns and hills
export const SHOWN_LEN = 30000;           // metres shown on the screen for the whole ride: the length of the real road, so the number falls six times as fast as the wheels turn
export const GOAL_Z = -ROUTE_LEN;         // where the bicycle starts to brake; the paved viewpoint begins just after
export const GATE_Z = -36;                // the mountain gate, seen from where the ride begins
export const SHRINE_Z = -600;             // the shrine, up the steps on the right
export const VIEW_DOTS = 960 * 540;        // the picture's largest size (body in index.html); anything larger is drawn with no more dots than this, and stretched
export const FULL_DOTS = 1280 * 720;      // the same when it fills the whole screen; a slow computer gets fewer (keepPace() in js/core.js)
export const view = { wide: 1, high: 1, top: 0, dots: VIEW_DOTS }; // the picture in screen dots; its largest size is set on body in index.html
const measure = () => { const b = document.body.getBoundingClientRect(); view.wide = Math.max(1, Math.round(b.width)); view.high = Math.max(1, Math.round(b.height)); view.top = b.top; view.dots = document.documentElement.classList.contains('full') ? FULL_DOTS : VIEW_DOTS; };
measure(); addEventListener('resize', measure);
export const PARAMS = new URLSearchParams(location.search);
export const EASY = PARAMS.has('steady');  // ?steady: never falls, never tires and follows the road by itself, for trying things out
// The ride is by daylight: a pale, wet morning with mist among the trees. ?night: the dark it was made for at first. Everything that differs hangs on DAY.
export const DAY = false ? {
  fog: 0.0045, back: 0.92, most: 0.62, low: 0.55, film: 5.3, // film: how much thicker it is while the rider wakes, so that the slopes behind the man stay hidden; most: however far, no more mist than this lies before a thing (0.62 hides nearly half of it), so that there is green at the end of every view; low: how much more of it lies on the ground
                  // how thick the mist is, and how bright the sky straight above is beside the horizon
  walls: 0.3,                             // how much of the walls of fog is left
  shade: [0.10, 0.16], edges: 0.26, colour: 1.12, grain: 0.05, // how dark the top and bottom and the edges of the picture get, how much of the colour is kept, and how strong the grain is
  shrine: 0.8,                            // how much of its colour the shrine keeps
  signs: 0.55,                            // how bright the road signs are without the lamp
  valley: 0xb4c0c4,                       // the mist over the valley at the viewpoint
} : null;
export const FOREST_LIT = { value: 1 }; // how much of the full sun lies on the forest that is a picture
export const FOREST = !!DAY && PARAMS.get('forest') !== 'old'; // the forest grown in Blender (js/forest.js); ?forest=old: the one before
export const WOODS = !DAY && PARAMS.get('forest') !== 'old'; // by night the same trees stand behind the old ones, where only the lamp finds them (js/forest.js)
export const THICK = FOREST && PARAMS.get('mist') !== 'old'; // more mist on the way back, and what it hides is not drawn (?mist=old: the one before)
export const MORNING = !!DAY && !PARAMS.has('start'); // ?back=METRES goes straight to the way back; Day Bike begins at the viewpoint, with js/wake.js; ?start=0 still rides up from the gate, for testing
export const START_Z = -Math.min(ROUTE_LEN - 20, Math.max(0, MORNING ? ROUTE_LEN : Number(PARAMS.get('start')) || 0)); // ?start=600 for testing
export const FIELD = 84;                  // side of the grass square that follows the rider
export const FIELD_AHEAD = 32;
export const GRASS_N = MOBILE ? 5500 : DAY ? 8000 : 11500;
// Picture quality, chosen on the title screen. pixels: dots drawn per screen dot, and the most it may be; samples: smoothing of edges; mirror: size of the reflections, as a share of the screen; sharpen: 0 is off, 1.5 is a lot; grass: share of the blades; calm: the reflections are drawn every second frame
export const QUALITY = {
  low: { pixels: 0.6, most: MOBILE ? 1 : 0.9, samples: 0, mirror: 0.3, sharpen: 0.9, grass: 0.5, calm: true }, // for computers and phones without a graphics card of their own
  standard: { pixels: 1, most: MOBILE ? 1.5 : 2, samples: 2, mirror: MOBILE ? 0.3 : 0.4, sharpen: 0, grass: 1, calm: false },
  high: { pixels: 1.25, most: 2, samples: 2, mirror: 0.4, sharpen: 1.3, grass: 1, calm: false },
};
export const PACE = { slow: 1 / 50, aim: 1 / 64, poor: 1 / 36, least: 0.72, watch: 45, good: 1 / 57, calm: 14, back: 1.15, raises: 4 }; // when frames take longer than slow (seconds), fewer dots are drawn so that they take aim, but never less than this share; slower than poor even so: the quality below is needed; watch: frames measured each time; after calm measurements in a row that were good, this much is given back, but only so many times, as each change holds up a frame
export const BLOOM = { strength: 0.28, radius: 0.6, threshold: 1.0 };
export const NIGHT = { exposure: 1.3, fog: 0.088, lamp: 300, reach: 46, spill: 11, sky: 0.34, shade: [0.22, 0.32], edges: 0.5 }; // how bright the night is (?night): the whole picture; how thick the fog; the lamp of the bicycle, how many metres it goes, and what strays from it to the sides; the light of the sky; how dark the top and bottom and the edges get
export const EXPOSURE = DAY ? 1.055 : NIGHT.exposure;               // brightness of the whole picture
export const SEEN = DAY ? { ahead: THICK ? 42 : FOREST ? 60 : 84, side: 38, grass: THICK ? 40 : 58, behind: 9.5, step: 4 } : { ahead: 55, side: 18, grass: 34, behind: 9.5, step: 4 }; // metres: plants farther ahead or farther from the road, and grass farther ahead, are lost in the dark and are not drawn; they are sorted out anew each time the rider has moved this step
export const DUST_N = 140;
// The sky, blended by distance ridden. The "sun" is the moon, a smear of light behind the fog; elev is its height in degrees.
export const SKY_KEYS = DAY ? [
  { at: 0.0, top: 0xb4c0c6, horizon: 0xbcc6c9, sun: 0xfff0d8, sunI: 2.9, hemiS: 0xe6edee, hemiG: 0x6e6a50, hemiI: 4.2, elev: 34, glow: 0.35 },
  { at: 0.975, top: 0xaebac1, horizon: 0xb9c3c6, sun: 0xffecd0, sunI: 2.8, hemiS: 0xe3ebec, hemiG: 0x6e6a50, hemiI: 4.1, elev: 38, glow: 0.35 },
  { at: 1.0, top: 0xa9bac6, horizon: 0xc3cccd, sun: 0xfff2dc, sunI: 3.0, hemiS: 0xe4edf0, hemiG: 0x6e6a50, hemiI: 4.1, elev: 38, glow: 0.35 },
] : [
  { at: 0.0, top: 0x06090a, horizon: 0x11181a, sun: 0x0c1012, sunI: 0.1, hemiS: 0x6f8586, hemiG: 0x14181a, hemiI: NIGHT.sky, elev: 17, glow: 1 },
  { at: 0.975, top: 0x06090a, horizon: 0x11181a, sun: 0x120f0d, sunI: 0.1, hemiS: 0x7f807a, hemiG: 0x191614, hemiI: NIGHT.sky, elev: 23, glow: 1 },
  { at: 1.0, top: 0x070b10, horizon: 0x182126, sun: 0x5a6c78, sunI: 0.7, hemiS: 0x7f98a0, hemiG: 0x191a18, hemiI: NIGHT.sky * 1.5, elev: 17, glow: 1 }, // the sky opens at the viewpoint
];
export const HOME_SKY = [ // the way back: the sun climbs, the mist turns gold and then lets the blue through
  { at: 0.0, top: 0xa3b8c8, horizon: 0xc2cac8, sun: 0xfff0dc, sunI: 3.4, hemiS: 0xdfe9ee, hemiG: 0x6a6a48, hemiI: 3.5, elev: 21, glow: 0.5 },
  { at: 0.18, top: 0x86b4d6, horizon: 0xced8dc, sun: 0xffe9c8, sunI: 7.4, hemiS: 0xdcebe6, hemiG: 0x7c8040, hemiI: 3.9, elev: 23, glow: 0.8 },
  { at: 0.55, top: 0x68a8de, horizon: 0xcbdbe1, sun: 0xffedd2, sunI: 8.0, hemiS: 0xdaeef0, hemiG: 0x78883c, hemiI: 4.1, elev: 28, glow: 0.8 },
  { at: 1.0, top: 0x559fe4, horizon: 0xc6e0ea, sun: 0xfff3e2, sunI: 8.2, hemiS: 0xdcf0fa, hemiG: 0x788a3c, hemiI: 4.2, elev: 35, glow: 0.7 },
];
export const HAZE = { from: THICK ? 1.92 : 1, to: THICK ? 1.38 : 0.62, pocket: 0.4, dip: [1.2, 4.5], sun: [0.01, 0.12], glow: 0.55, colour: 0.62, cool: [0.93, 1.0, 1.09], sun_at: Math.PI, blur: 0.28 }; // on the way back: how thick the mist is at first and later (1 as DAY.fog), how much more lies in a dip of so many metres, over which share of the way the sun comes through, how golden the mist is towards it, how much of the colour is kept, the cool tone laid over the whole picture (red, green, blue), how far round the sun has gone since the film, so that much of the way leads towards it, and how much of the blur of speed is left
export const FOG = DAY ? DAY.fog : NIGHT.fog;                 // how thick the fog is; larger hides things sooner
export const FOG_DRIFT = 0.22;            // how fast it moves; 1 is a wind, 0 hangs still
export const MOON = -0.95;                // radians to the right of straight ahead, when standing at the viewpoint: over the valley on the left

export const rand = (a, b) => a + Math.random() * (b - a);
export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// The viewpoint at km 30: a paved terrace on the left with the valley behind it, a gravel car park on the right. The road itself runs on.
// The way back (js/home.js): the road is ridden from the viewpoint to the gate, and road space is turned half round. BACK.value is 1 then; onMap() turns a place back to where it is on the way up. hill() below always takes the way up; the GLSL has onMap() too.
export const HOMING = { value: 0 }; // 1 from the end of the film on, whichever way the road is ridden
export const BACK = { value: 0 }, FLIP = ROUTE_LEN - 1, onMap = z => BACK.value ? -FLIP - z : z;
const VALLEY = { edge: 17, deep: 34, over: 18, before: 4, after: 44, soft: 14 }; // metres from the road to the edge of the terrace, how far the ground falls and over what width, where the view opens and closes (from the goal), and how gradually
export const PARK = { from: 6.2, to: 24, before: 8, after: 24 };
export const SLAB_AT = { x: -12.6, z: GOAL_Z - 22, turn: 0.78 }; // the carved slab: it faces the road, and whoever comes up it
const BITE = { z: GOAL_Z - 29.5, wide: 6, deep: 3.4 }; // behind the slab the steep ground comes closer: where, over how many metres, how much
export const rim = z => VALLEY.edge + 0.7 * Math.sin(z * 0.31) + 0.4 * Math.sin(z * 0.83) - BITE.deep * Math.exp(-(((z - BITE.z) / BITE.wide) ** 2));
const valley = z => smooth(GOAL_Z - VALLEY.after - VALLEY.soft, GOAL_Z - VALLEY.after, z) * (1 - smooth(GOAL_Z + VALLEY.before, GOAL_Z + VALLEY.before + VALLEY.soft, z));
// The mountain that stands behind the shrine and on both sides of it: metres high, and where it begins and ends across the road.
const PEAK = { high: 34, from: 15, wide: 45 };
const peak = (x, z) => { const d = z - SHRINE_Z, a = PEAK.from - 5 * Math.max(smooth(14, 24, d), 1 - smooth(-32, -22, d)); return x < 9 ? 0 : PEAK.high * smooth(a, a + PEAK.wide, x) * smooth(-95, -40, d) * (1 - smooth(35, 80, d)); };
export const hill = (x, z) => peak(x, z) + smooth(8, 110, Math.abs(x)) *
  (9 + 7 * Math.sin(x * 0.021 + z * 0.013) + 5 * Math.sin(z * 0.027 - x * 0.011 + 2)) * (x < 0 ? 1 - valley(z) : 1) - (x < 0 ? VALLEY.deep * smooth(rim(z), rim(z) + VALLEY.over, -x) * valley(z) : 0); // x is metres from the road centre; on the left the ground falls away at the viewpoint

export const LAIR = { at: 4633, off: 6.15, wide: [5.0, 8.2], long: [-3.6, 1.5] }; // where her bicycle lies on the way back (js/clues.js), metres ridden up and from the middle of the road; nothing else grows there: from where to where across the road, and along it
// The same hill function in GLSL, plus noise. Keep in step with hill().
export const NOISE = `
  float hash2(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float gnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1,0)), f.x), mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), f.x), f.y); }
`;
export const LEAFY = 'float leafy(vec2 p){ p = mod(p, 1000.0); return gnoise(p * 1.7) * 0.4 + gnoise(p * 4.3 + 9.0) * 0.35 + gnoise(p * 9.7 + 3.0) * 0.25; }\n'; // patches the size of a spray of leaves, by which one thing dissolves into another (js/jungle.js)
export const GLSL = `
  uniform float uBack; vec2 onMap(vec2 p){ return mix(p, vec2(-p.x, ${(-FLIP).toFixed(1)} - p.y), uBack); }
  #define ROAD_HALF ${ROAD_HALF.toFixed(2)}
  float peak(vec2 p){ float d = p.y - (${SHRINE_Z.toFixed(1)}), a = ${PEAK.from.toFixed(1)} - 5.0 * max(smoothstep(14.0, 24.0, d), 1.0 - smoothstep(-32.0, -22.0, d));
    return ${PEAK.high.toFixed(1)} * smoothstep(a, a + ${PEAK.wide.toFixed(1)}, p.x) * smoothstep(-95.0, -40.0, d) * (1.0 - smoothstep(35.0, 80.0, d)); }
  float rim(float z){ return ${VALLEY.edge.toFixed(1)} + 0.7 * sin(z * 0.31) + 0.4 * sin(z * 0.83) - ${BITE.deep.toFixed(2)} * exp(-(z - (${BITE.z.toFixed(1)})) * (z - (${BITE.z.toFixed(1)})) / ${(BITE.wide ** 2).toFixed(1)}); }
  float valley(float z){ return smoothstep(${(GOAL_Z - VALLEY.after - VALLEY.soft).toFixed(1)}, ${(GOAL_Z - VALLEY.after).toFixed(1)}, z) * (1.0 - smoothstep(${(GOAL_Z + VALLEY.before).toFixed(1)}, ${(GOAL_Z + VALLEY.before + VALLEY.soft).toFixed(1)}, z)); }
  float hill(vec2 p){ return peak(p) + smoothstep(8.0, 110.0, abs(p.x)) *
    (9.0 + 7.0 * sin(p.x * 0.021 + p.y * 0.013) + 5.0 * sin(p.y * 0.027 - p.x * 0.011 + 2.0)) * (p.x < 0.0 ? 1.0 - valley(p.y) : 1.0) - (p.x < 0.0 ? ${VALLEY.deep.toFixed(1)} * smoothstep(rim(p.y), rim(p.y) + ${VALLEY.over.toFixed(1)}, -p.x) * valley(p.y) : 0.0); }
  float yard(float off, float z){ return (1.0 - smoothstep(15.5, 18.5, abs(off))) * smoothstep(${(GATE_Z - (DAY ? 27 : 9)).toFixed(1)}, ${(GATE_Z - (DAY ? 22 : 6)).toFixed(1)}, z) * (1.0 - smoothstep(${(GATE_Z + 22).toFixed(1)}, ${(GATE_Z + 25).toFixed(1)}, z)); } // open ground at the gate
  float bare(float off, float z){ return (1.0 - smoothstep(15.5, 18.5, abs(off))) * smoothstep(${(GATE_Z - 9).toFixed(1)}, ${(GATE_Z - 6).toFixed(1)}, z) * (1.0 - smoothstep(${(GATE_Z + 22).toFixed(1)}, ${(GATE_Z + 25).toFixed(1)}, z)); } // the same without the lawn that is there by day, on the side towards the park
  float terrace(float off, float z){ return smoothstep(-4.6, -5.0, off) * smoothstep(${(GOAL_Z - VALLEY.after - 2).toFixed(1)}, ${(GOAL_Z - VALLEY.after + 2).toFixed(1)}, z) * (1.0 - smoothstep(${(GOAL_Z + VALLEY.before - 2).toFixed(1)}, ${(GOAL_Z + VALLEY.before + 3).toFixed(1)}, z)); }
  float park(float off, float z){ return smoothstep(${(PARK.from - 0.5).toFixed(1)}, ${(PARK.from + 0.3).toFixed(1)}, off) * (1.0 - smoothstep(${(PARK.to - 1).toFixed(1)}, ${(PARK.to + 1).toFixed(1)}, off)) * smoothstep(${(GOAL_Z - PARK.after - 1.5).toFixed(1)}, ${(GOAL_Z - PARK.after + 1.5).toFixed(1)}, z) * (1.0 - smoothstep(${(GOAL_Z + PARK.before - 1.5).toFixed(1)}, ${(GOAL_Z + PARK.before + 1.5).toFixed(1)}, z)); }
  float opened(float off, float z){ return max(terrace(off, z), park(off, z)); } // no forest at the viewpoint
  float hiding(float off, float z){ return ${MORNING ? `step(${LAIR.wide[0].toFixed(1)}, off) * step(off, ${LAIR.wide[1].toFixed(1)}) * step(${(-LAIR.at + LAIR.long[0]).toFixed(1)}, z) * step(z, ${(-LAIR.at + LAIR.long[1]).toFixed(1)})` : '0.0'}; } // where her bicycle lies
  float shrined(float off, float z){ return smoothstep(5.0, 5.8, off) * (1.0 - smoothstep(-1.0, 1.0, off - mix(22.5, 11.0, smoothstep(${(SHRINE_Z + 12).toFixed(1)}, ${(SHRINE_Z + 18).toFixed(1)}, z)))) * smoothstep(${(SHRINE_Z - 21).toFixed(1)}, ${(SHRINE_Z - 18).toFixed(1)}, z) * (1.0 - smoothstep(${(SHRINE_Z + 34).toFixed(1)}, ${(SHRINE_Z + 44).toFixed(1)}, z)); } // the clearing round the shrine
${NOISE}`;
