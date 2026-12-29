// What happens on the ride, and where. Change this file (and the numbers in config.js) to make a new night.
export const TITLE = { name: 'Night Bike', line: 'ป่ามืด หมอกหนา และบางอย่างที่มองคุณอยู่', credit: 'by กรี สตูดิโอ\nnight bike build 1.2', stamp: 'Demo' };

// The sheet of paper to read while the game loads.
export const PAPER = {
  title: 'อุทยานแห่งชาติเขาใหญ่...', link: 'https://khaoyainationalpark.com/', // each line of text is a paragraph
  text: `ผืนป่ามรดกโลก UNESCO และอุทยานแห่งชาติแห่งแรกของไทยที่ก่อตั้งขึ้นตั้งแต่ปี พ.ศ. 2505 ทอดยาวกว่า 2,166 ตารางกิโลเมตร ครอบคลุม 4 จังหวัด
ยามกลางวัน ป่าดงพญาเย็นแห่งนี้คือสวรรค์ของสายหมอก น้ำตก และสัตว์ป่า...
แต่เมื่อแสงสุดท้ายลับขอบฟ้า กฎเกณฑ์ของมนุษย์จะสิ้นสุดลง ทุกโค้งถนนอาจมีทั้งช้างป่า และ ‘บางสิ่ง’ ....`,
};
// What stands by the percentage meanwhile, one after the other: getting the bicycle ready.
export const READY = ['เช็กลมยาง ล้อหน้าและล้อหลัง', 'ลองบีบเบรก ซ้ายและขวา', 'สวมหมวกกันน็อก รัดสายให้แน่น', 'เปิดไฟหน้าและไฟท้าย', 'เติมน้ำใส่กระติกให้เต็ม', 'หยอดน้ำมันโซ่', 'สวมถุงมือ จับแฮนด์ให้มั่น'];

// The old television at the viewpoint: what glows in its snow, what the player is told, and the words when the picture is clear.
export const TV = { call: ['เข้ามาใกล้ๆ', 'จูนสัญญาณ'], off: 'ลงเดิน', walk: 'แตะค้างเพื่อเดิน ลากซ้ายขวาเพื่อหันตัว หรือใช้ W A S D', lost: 'เดินไปหาแสงจากทีวี ข้างป้ายหิน', tune: 'ลากซ้ายขวา หรือกด A D ค้าง เพื่อหมุนหาสัญญาณ', end: ['To be', 'continued...'] };

// The gate at the start: what its boards say, and the colours of the flags.
export const GATE = {
  name: 'อุทยานแห่งชาติเขาใหญ่', english: 'KHAO YAI NATIONAL PARK', hours: 'OPEN 06.00 AM. CLOSE 09.00 PM.',
  notices: [['ประกาศ', 'ด่านปิด 21.00 น.', 'ห้ามเข้าหลังเวลาปิด', 'ห้ามหยุดรถกลางทาง'], ['ระวัง', 'หมอกหนา ถนนลื่น', 'หากพบผู้ใดยืนริมทาง', 'อย่าจอดรับ']],
  flags: [0xb08a1e, 0x8e1712, 0x9a9a92],
};

// The shrine up the steps on the right, after the first turns.
export const SHRINE = { name: 'ศาลเจ้าพ่อเขาใหญ่', sign: 'ศาลเจ้าพ่อ  เขาใหญ่' };

// The carved stone at the viewpoint, and the number on the first kilometre stone (the gate counts as this one).
export const STONE = { above: 'มรดกโลก', round: ['WORLD HERITAGE', 'PATRIMOINE MONDIAL'], lines: ['อุทยานแห่งชาติเขาใหญ่', 'YOU ARE IN', 'DONG PHAYAYEN-KHAO YAI', 'FOREST COMPLEX', 'JULY 14ᵗʰ 2005'] }; // cut into the stone at km 30, as on the real one
export const KM = { first: 25 };

// Words on the screen during the ride: [metres ridden, words]; the whole ride is 5000 m. None now: nothing tells the rider what to feel.
export const LINES = [];

// Something runs after the rider through the leaves: [metres ridden, seconds, side (-1 left, 1 right)]. It is only heard, and it stops the moment the rider looks round.
// None before km 10 of the real road (1667 m).
export const CHASES = [[1730, 6, -1], [2320, 5, 1], [3090, 6, -1], [3560, 5, 1], [4105, 7, 1], [4345, 5, -1]];

// Radios dropped at the foot of the orange road lamps: [which lamp, counted from the gate, 'laugh' or 'music']. Lamp 1 stands at 95 m and then there is one every 420 m,
// so lamp 3 is about a minute and a quarter into the ride. The next version builds its stages on these.
export const RADIOS = [[3, 'laugh'], [5, 'music'], [6, 'laugh'], [8, 'music'], [10, 'laugh'], [11, 'music']];

// Yellow eyes that stare from the trees: [metres ridden, side (-1 left, 1 right), metres above the ground]. None before km 10. What they belong to is never said:
// one pair is as low as a dog, the next as high as a man, and the last higher than either.
export const GAZES = [[1860, -1, 0.95], [2290, 1, 1.75], [2930, 1, 0.75], [4030, -1, 1.4], [4300, 1, 2.6]];

// The false scare at km 12 of the real road: red eyes in the dark that float up to the rider and turn out to be a barn owl: metres ridden, and the side (-1 left, 1 right). What happens is in js/owl.js.
export const OWL = { at: 2000, side: -1 };

// The trick again, but this time hares leap across and the bicycle nearly goes down: metres ridden, metres a second across, seconds after one has leapt until the next does,
// and where each sits: [metres beyond that, side (-1 left, 1 right), nothing if it leaps, 'stay' for a hare that does not, 'ghost' for the one that is no hare]; those that leap come first.
// One at km 18; at km 22 four pairs of eyes close together. What happens is in js/rabbit.js.
export const RABBITS = [{ at: 3000, speed: 9.5, gap: 0, sit: [[0, 1]] }, { at: 3667, speed: 14, gap: 0.13, press: 0.5, sit: [[0, -1], [0.9, 1], [2.6, 1, 'stay'], [4.4, -1, 'ghost']] }];

// A motorcycle that comes up from behind, goes by and dies away ahead, though nobody is on the road (it is first heard here, metres ridden, and goes by about 100 metres on, at km 27), and the place at km 28 where the bicycle nearly goes over. What happens is in js/behind.js.
export const PURSUIT = 4405, STUMBLE = 4667;

// The ghost: [metres ridden, how clear she is, 0 to 1]. Four times, and once more among the hares at km 22 (RABBITS), none before km 15 of the real road (2500 m): first a shadow that may be nothing, at the end 40% and never more.
// She stands on whichever side is darker, where the lamp does not reach, and sinks back into the dark (GLIMPSE in js/dread.js). Which of her four looks appears is drawn by lot.
export const FIGURES = [[2620, 0.10], [3180, 0.20], [4225, 0.33], [4570, 0.40]];

// Animals that cross the road, one at a time: [metres ridden, 'squirrel' or 'snake', the side it comes from (-1 left, 1 right)]. None before km 15.
export const CROSSINGS = [[2660, 'squirrel', -1], [2870, 'snake', 1], [3260, 'squirrel', 1], [3420, 'snake', -1], [3520, 'squirrel', -1], [3990, 'squirrel', 1], [4110, 'snake', 1], [4330, 'squirrel', -1], [4800, 'squirrel', 1]];

// How the forest wakes up, in kilometres of the real road (30 to the viewpoint; the game is six times shorter). From each km on:
// wind and insects: how loud; wood: how much creaks, snaps and rustles; low: the deep chord; behind: whether something breathes and whispers behind the rider;
// first: the animals that call as soon as the rider gets there, in this order; wild: how often each animal is picked after that; every: seconds between calls. The animals are WILD in js/sound.js.
export const FOREST = [
  { km: 0, wind: 1.6, insects: 0, wood: 0, low: 0, behind: false, first: [], wild: {}, every: [9, 9] }, // nothing but breath and wind
  { km: 5, wind: 1, insects: 1, wood: 0.5, low: 0.6, behind: false, first: ['screech'], wild: { screech: 1 }, every: [11, 20] },
  { km: 10, wind: 1, insects: 1, wood: 1, low: 0.8, behind: true, first: ['elephant'], wild: { elephant: 3, screech: 1.5 }, every: [10, 17] },
  { km: 15, wind: 1, insects: 0.9, wood: 1, low: 0.9, behind: true, first: ['monkey', 'screech'], wild: { monkey: 3, screech: 2.5, elephant: 0.8 }, every: [9, 16] },
  { km: 20, wind: 1, insects: 0.8, wood: 1, low: 1, behind: true, first: ['cow', 'tiger'], wild: { cow: 2, tiger: 2.5, monkey: 1.2, screech: 1.2, elephant: 1.2, crow: 2 }, every: [8, 15] },
  { km: 25, wind: 1, insects: 0.6, wood: 1, low: 1, behind: true, first: ['tiger', 'elephant'], wild: { tiger: 3, elephant: 1.5, cow: 1, monkey: 1, screech: 1, crow: 1.8 }, every: [8, 14] },
  { km: 28.7, wind: 1.4, insects: 0, wood: 0, low: 1, behind: true, first: [], wild: {}, every: [9, 9] }, // and all at once they are silent
];

// Where the wind dies and the forest holds its breath: [from km, to km] of the real road, one km is about 14 seconds. Only the wheels, the rider's breath and what is meant to come there are heard.
export const CALMS = [[3.1, 4.2], [9.1, 10], [14.7, 15.6], [19.3, 20.3], [24.7, 25.6]];

// Calls that come at fixed places, on top of the ones above: [km of the real road, which animal in js/sound.js]. The last howl comes when the screen says 200 m, when all else is silent.
export const CALLS = [
  [6, 'wolf'], [7.4, 'wolf'], [8.8, 'wolf'],
  [10.7, 'crow'], [11.2, 'crow'], [12.9, 'crow'], [13.6, 'crow'], [14.4, 'crow'], [16.6, 'crow'], [18.5, 'crow'], // none near the owl at km 12; from km 20 on the crows come by lot, see FOREST
  [21.2, 'wolf'], [23.7, 'wolf'], [29.8, 'wolf'],
];

// The friend who sets off with the rider. who: 'woman', 'man' or 'both' (add ?friend=man and so on to the address to look at the others).
// parts: from where to where the friend is there, metres ridden: from the gate to km 8, riding together at first and then slowly drawn away until the tail light is lost;
// then, after the hares and the ghost of km 22, a red light that floats out of the trees on one `side` (-1 left, 1 right) and turns out, under the road lamp at 3875 m, to be the friend:
// `near` metres ahead, and from there drawn away again until km 28. looks: where each looks back.
export const FRIEND = { rides: true, who: 'woman', parts: [{ from: 0, to: 1333 }, { from: 3710, to: 4695, side: -1, near: 30 }], looks: { woman: [70, 330, 760, 3866], man: [150, 520, 900] } };
// A great tree cracks, groans and comes down somewhere ahead: metres ridden (km 29). It is the one that lies across the road at the end.
export const TIMBER = 4833;

// Not used at the moment (js/tower.js): which tower windows still have a light (0 to 1): three rows from the bottom, ten round the tower, the first facing the road.
export const LIT = [
  1, 0, 0, 0, 0, 0, 0, 0, 0, 0.5,
  0, 0.35, 0, 0, 0, 0, 0, 0, 0, 0,
  0.8, 0, 0, 0, 0, 0, 0, 0, 0.6, 0,
];
