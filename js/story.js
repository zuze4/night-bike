// What happens on the ride, and where. Change this file (and the numbers in config.js) to make a new night.
export const TITLE = { name: 'Day Bike', line: 'เช้าวันถัดมา คุณตื่นขึ้นที่จุดชมวิว กม.30', credit: 'day bike (build version 1.0)\nby i - no money studio', stamp: 'Demo' };
export const NIGHT_TITLE = { name: 'Night Bike', line: 'ป่ามืด หมอกหนา และบางอย่างที่มองคุณอยู่', credit: 'night bike (build version 1.3)\nby i - no money studio', stamp: 'Demo' }; // with ?night: part 1

// The morning after, at the viewpoint (js/wake.js): [who speaks, the words, what happens meanwhile]. 'away': he looks away; 'bikes': both look to the bicycles.
// He says "เธอ" though the rider has only said "เพื่อน": the first clue, and nothing points it out.
export const WAKE = {
  call: [['นักปั่น', 'คุณ... ได้ยินผมไหม']],
  hand: ['นักปั่น', 'จับมือผมไว้ ค่อยๆ ลุก'], grab: 'จับมือ',
  talk: [
    ['นักปั่น', 'นอนอยู่ตรงนี้ทั้งคืนเลยเหรอ'],
    ['คุณ', 'ผมมากับเพื่อน... เพื่อนอยู่ไหน'],
    ['นักปั่น', 'ผมขึ้นมาตั้งแต่เช้ามืด ไม่เจอใครเลยนะ', 'away'],
    ['นักปั่น', 'ลงไปที่ด่านกันเถอะ เธออาจรออยู่ข้างล่างแล้วก็ได้', 'bikes'],
  ],
};

// The way back, km 30 down to the gate (js/home.js, js/morning.js), in metres ridden from the viewpoint. guide: the man rides ahead, so many metres, and looks back at these places.
// birds: hornbills fly over, from which side (-1 left, 1 right). deer: where one grazes, on which side, its size, and metres farther from the road.
export const HOME = {
  guide: { near: 8.5, looks: [60, 640, 1500, 2600, 3560, 4400] },
  birds: [[430, -1], [1980, 1], [3300, -1], [4480, 1]],
  deer: [[905, 1, 0.95, 0], [911, 1, 0.78, 2.2], [2290, -1, 1, 0.6], [2950, 1, 0.9, 0], [3790, -1, 0.95, 0], [3796, -1, 0.75, 1.8], [3802, -1, 0.85, 3.4]],
  sound: { wind: 0.7, insects: 0.15, wood: 0, low: 0, behind: false, first: ['hornbill'], wild: { hornbill: 2, monkey: 1, crow: 1 }, every: [18, 34] }, // what is heard besides the birds of the morning, like DAWN
  song: [0.35, 1],                      // how loud those birds are in the mist at the top, and once the sun is out
  gate: ['หน้าด่าน', 'จุดชมวิว กม.30'],  // the two ends, as shown beside the metres left
  again: ['คุณ', 'ถึง กม.30 แล้ว... ต้องกลับลงไปที่ด่าน'], // at the top, where the rider is always alone
  back: 'ปั่นกลับลงไป',
};
// What happens on the way back, by lot (js/events.js): what the man says to it, and for how long; news: the message that arrives on the telephone a night too late, once in a game. The rider followed somebody ahead of them last night, and follows somebody now.
export const EVENTS = {
  time: 4.2,
  elephants: ['นักปั่น', 'หยุดก่อน ช้าง... ให้เขาข้ามไปก่อน'],
  monkeys: ['นักปั่น', 'ลิงเจ้าถิ่น เก็บของดีๆ นะ'],
  stolen: ['นักปั่น', 'เฮ้ย มันคว้ารูปไป'],
  fowl: ['นักปั่น', 'ไก่ป่า... มีลูกมาด้วย ค่อยๆ นะ'],
  pack: ['กลุ่มนักปั่น', 'อรุณสวัสดิ์ครับ'],
  knew: ['นักปั่นคนท้าย', 'อ้าวพี่ เมื่อคืนก็เห็นปั่นอยู่บนนี้'], // once in a game, to the man; he told the rider he came up at dawn
  news: { who: 'เพื่อน', sent: 'ส่งเมื่อคืน 23:47', lines: ['หยุดรอก่อน เราอยู่ข้างหลัง', 'คนที่ปั่นนำหน้าอยู่ ไม่ใช่เรา'] },
};
// What the man says when he shows one of the clues (js/guide.js), and for how many seconds it can be read.
export const POINT = { who: 'นักปั่น', time: 4, lines: ['เดี๋ยวก่อน ตรงนั้นมีอะไรอยู่นะ', 'จอดก่อน คุณเห็นนั่นไหม', 'ดูข้างหน้าตรงนั้นสิ'] };
// What can be photographed on the way back (js/photo.js): the note that is kept with the picture, how many metres high its picture is, from how many metres away it counts, and what the man says when the telephone is down again.
// He shows two or three of them, others each time; nothing points to the rest. He seems a helpful man, and only the helmet makes him stumble: part 3 says why. EVIDENCE_AT: what is only there by day, metres ridden on the way UP and metres from the middle of the road (js/clues.js).
export const EVIDENCE = [
  { id: 'bike', size: 1.25, reach: 15, note: 'จักรยานของเพื่อน ถูกซ่อนไว้หลังพุ่มไม้', said: ['นักปั่น', 'รถล้มอยู่ตรงนี้... แล้วคนขี่ไปไหนล่ะ'] },
  { id: 'tracks', size: 5.5, reach: 14, note: 'รอยล้อมอเตอร์ไซค์ เลี้ยวเข้าไปในป่า' },
  { id: 'radio', size: 0.56, reach: 10, note: 'วิทยุสื่อสาร ยังเปิดอยู่', said: ['นักปั่น', 'น่าจะของเจ้าหน้าที่ เดี๋ยวลองถามที่ด่านดู'] },
  { id: 'prints', size: 1.9, reach: 12, note: 'รอยเท้าวิ่งขึ้นมาจากข้างทาง แล้วหายไปกลางถนน' },
  { id: 'glove', size: 0.36, reach: 10, note: 'ถุงมือข้างขวา ข้างเดียว', said: ['นักปั่น', 'ถ่ายเก็บไว้นะ เผื่อเจ้าหน้าที่ถาม'] },
  { id: 'helmet', size: 0.42, reach: 13, note: 'หมวกกันน็อกของเพื่อน', said: ['นักปั่น', 'เธอ... คงทำหล่นไว้'] },
  { id: 'dress', size: 2.5, reach: 17, note: 'ชุดไทยที่ศาล หายไปหนึ่งชุด' },
];
// At the gate (js/report.js). asks: his questions; those with always come up every time, of the others `more` are drawn by lot for each new game, and they stay the same until it is over. id: the picture that answers it; then: what is said; where: what he says when the rider has no such picture and has to go back for it.
// other and no: when a picture is no answer; the replies to what means nothing are in FAKES. again, short, none: when the rider comes back, is sent back, has nothing to show.
const HE = 'เจ้าหน้าที่', ME = 'คุณ';
export const REPORT = {
  officer: HE, choose: 'เลือกรูปให้เจ้าหน้าที่ดู', lack: 'ไม่มีรูปแบบนั้น', more: 2,
  first: [['นักปั่น', 'ผมเล่าให้เขาฟังคร่าวๆ แล้ว คุณเอารูปให้เขาดูสิ']],
  open: [[HE, 'เพื่อนคุณหายไปตั้งแต่เมื่อคืนใช่ไหม'], [ME, 'ครับ เราปั่นขึ้นไปด้วยกันสองคน'], [HE, 'ค่อยๆ เล่า ผมจะจดไว้ทีละเรื่อง']],
  again: [[HE, 'กลับมาแล้วเหรอ ได้อะไรเพิ่มมาบ้าง']],
  asks: [
    { id: 'bike', always: true, ask: 'เธออาจกลับลงไปก่อนแล้วก็ได้ มีอะไรบอกว่าเธอยังอยู่บนเขา', then: [[ME, 'จักรยานของเธอ มีคนเอาไปซ่อนไว้ข้างทาง แถว กม.27'], [HE, 'คนจะกลับบ้าน ไม่ทิ้งรถไว้บนเขาหรอก']], where: 'ถ้าเธอยังอยู่ รถก็ต้องอยู่ ลองดูข้างทางช่วงใกล้ยอดเขา' },
    { id: 'helmet', always: true, ask: 'แล้วคุณกับเธอ คลาดกันตรงไหน', then: [[ME, 'แถว กม.8 ครับ หมอกลงแล้วผมก็มองไม่เห็นเธอ หมวกเธอตกอยู่ตรงนั้น'], [HE, 'กม.8... ไกลจากรถเธอมากเลยนะ']], where: 'ลองนึกดูว่าเห็นเธอครั้งสุดท้ายตรงไหน น่าจะแถว กม.8' },
    { id: 'glove', ask: 'ตรงที่คลาดกัน มีของคนอื่นตกอยู่ด้วยไหม', then: [[ME, 'ถุงมือครับ ข้างขวาข้างเดียว ไม่ใช่ของเธอ'], [HE, 'ใหญ่กว่ามือผู้หญิงนะ... เก็บรูปนี้ไว้ให้ดี']], where: 'กลับไปดูบนถนนแถว กม.8 ให้ละเอียดอีกที' },
    { id: 'prints', ask: 'เธออาจเดินหลงเข้าป่าไปเองหรือเปล่า', then: [[ME, 'รอยเท้านี้วิ่งขึ้นมาจากข้างทาง แล้วหายไปกลางถนน'], [HE, 'คนหลงทางเขาเดิน ไม่ได้วิ่ง... เธอหนีอะไรมา']], where: 'พื้นยังเปียกอยู่ ถ้าเธอเดินผ่านก็ต้องมีรอย ลองดูแถว กม.10' },
    { id: 'tracks', always: true, ask: 'ถ้ามีคนพาเธอไป ก็ต้องมีรถ แต่เมื่อคืนไม่มีรถผ่านด่านสักคัน', then: [[ME, 'มีรอยล้อมอเตอร์ไซค์ เลี้ยวจากถนนเข้าไปในป่า'], [HE, 'ทางนั้นไม่มีในแผนที่ มีแต่พวกลักลอบล่าสัตว์ที่ใช้กัน']], where: 'รถไม่ลงมาทางนี้ ก็ต้องเลี้ยวออกข้างทาง ลองดูแถว กม.27' },
    { id: 'radio', ask: 'พวกนั้นไม่เคยมาคนเดียว มีอะไรบอกไหมว่ามันมากันหลายคน', then: [[ME, 'วิทยุสื่อสารครับ ตกอยู่ตามทางหลายเครื่อง ยังเปิดอยู่เลย'], [HE, 'ของเจ้าหน้าที่ไม่ได้ใช้รุ่นนี้']], where: 'มันต้องคุยกันด้วยอะไรสักอย่าง ลองดูใต้เสาไฟข้างทาง' },
    { id: 'dress', ask: 'เมื่อกี้คุณบอกว่าเมื่อคืนเห็นผู้หญิงใส่ชุดไทย แน่ใจนะ', then: [[ME, 'แน่ใจครับ ราวชุดที่ศาลก็หายไปหนึ่งชุด'], [HE, 'ชุดนั้นหายไปนานก่อนเพื่อนคุณมาอีก... เรื่องนี้คนละเรื่องกัน']], where: 'ชุดแบบนั้นมีแขวนอยู่ที่ศาลเจ้าพ่อ ลองแวะไปดู' },
  ],
  other: { dress: 'ชุดที่ศาลหายไปหนึ่งชุดเหรอ... เรื่องนั้นคนละเรื่องกับเพื่อนคุณ' },
  no: ['เก็บไว้ก่อน อันนี้ยังไม่ตอบที่ผมถาม', 'ไม่น่าใช่รูปนี้นะ'],
  short: [[HE, 'เท่านี้ผมยังเรียกกำลังขึ้นไปไม่ได้ ไปหามาให้ครบก่อน']],
  sum: [[HE, 'หมวกอยู่ กม.8 แต่รถขึ้นไปถึง กม.27 แปลว่ามีคนปั่นมันขึ้นไป'], [ME, 'ก็เธอไงครับ เมื่อคืนผมปั่นตามเธอไปจนเกือบถึงยอดเขา'], [HE, 'แล้วคุณเห็นหน้าเธอไหม'], [ME, '...']],
  call: [[HE, 'ศูนย์ จากหน้าด่าน มีคนหายหนึ่งราย ขอกำลังขึ้นไปที่ กม.8']],
  last: [[HE, 'แล้วคนที่ปั่นลงมากับคุณล่ะ ผมขอชื่อเขาไว้ด้วย']],
  end: ['To be continued...', 'ยังไม่พบตัวเพื่อน'],
};
// What lies about in the morning and has nothing to do with it (js/decoys.js): kept like the others when photographed. at: metres ridden on the way UP, metres from the middle of the road; high: where on it one looks, metres up. reply: what the officer says of it at the gate, and until then nobody says that it means nothing.
// The man who rides along shows some of these too, and is more eager about them than about the real ones.
export const FAKES = [
  { id: 'sandal', at: [400, -3.75], size: 0.7, reach: 10, note: 'รองเท้าแตะข้างเดียว', said: ['นักปั่น', 'หรือเธอวิ่งจนรองเท้าหลุด'], reply: 'รองเท้าแตะเหรอ... คนมาปั่นจักรยานเขาไม่ใส่กันนะ' },
  { id: 'cloth', at: [985, 5.2], high: 0.75, size: 1.6, reach: 14, note: 'ผ้าแดงผูกไว้กับหลักไม้', said: ['นักปั่น', 'เหมือนมีคนทำเครื่องหมายไว้นะ'], reply: 'ผ้าแดงนั่นผมผูกเอง ไหล่ทางตรงนั้นมันทรุด' },
  { id: 'bag', at: [2140, -5.1], high: 0.22, size: 1.1, reach: 12, note: 'เป้เก่า เปียกทั้งใบ', said: ['นักปั่น', 'ใช่ของเพื่อนคุณหรือเปล่า'], reply: 'เป้ใบนี้มีคนแจ้งหายไว้ตั้งแต่เดือนก่อน เจ้าของเป็นลุงคนหนึ่ง' },
  { id: 'antler', at: [2600, -4.9], high: 0.08, size: 1.1, reach: 11, note: 'เขากวาง หักตกอยู่ข้างเดียว', said: ['นักปั่น', 'มันสู้กับอะไรมา'], reply: 'กวางมันผลัดเขาทุกปี ไม่มีอะไรหรอก' },
  { id: 'rope', at: [3080, 4.95], high: 0.06, size: 1.1, reach: 11, note: 'เชือกเส้นใหญ่ ขดทิ้งไว้', said: ['นักปั่น', 'เชือก... ถ่ายไว้เถอะ อาจสำคัญ'], reply: 'เชือกของเราเอง เอาไว้ลากต้นไม้ล้มออกจากถนน' },
  { id: 'umbrella', at: [3600, -5.2], high: 0.35, size: 1.5, reach: 13, note: 'ร่มหัก ถูกทิ้งไว้ข้างทาง', said: ['นักปั่น', 'เมื่อคืนมีคนอื่นอยู่แถวนี้ด้วยหรือเปล่า'], reply: 'ร่มจากลานชมวิว ลมพัดลงมาอยู่เรื่อย' },
  { id: 'bottle', at: [4180, 4.2], high: 0.06, size: 0.6, reach: 9, note: 'ขวดน้ำ ยังมีน้ำเหลืออยู่', said: ['นักปั่น', 'ยังมีน้ำเหลือ แสดงว่าเพิ่งทิ้งไม่นาน'], reply: 'ขวดน้ำเหรอ วันหยุดทีไรผมเก็บได้เป็นถุงๆ' },
];
export const EVIDENCE_AT = { tracks: 4492 };
export const CAMERA = { open: 'ถ่ายรูป', shoot: 'กดชัตเตอร์', close: 'ปิด', album: 'อัลบั้มรูป', clues: 'หลักฐาน', most: 8, full: 'เก็บได้ 8 ชิ้น เลือกรูปที่จะทิ้ง', fresh: 'รูปใหม่', drop: 'ทิ้ง', sure: 'ทิ้งเลย', given: 'ให้เจ้าหน้าที่แล้ว', others: 'ภาพอื่น', talk: 3.6 }; // words on the telephone; seconds he can be read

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
  leaving: ['ขอบคุณที่มาเยือน', 'ขอให้เดินทางโดยสวัสดิภาพ'], badge: 'อุทยานแห่งชาติ', // by day, on the side that is seen from inside the park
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

// Radios dropped at the foot of the orange road lamps: [which lamp, counted from the gate, 'laugh', 'music' or 'bell': static, and a bicycle bell in it]. Lamp 1 stands at 95 m and then there is one every 420 m,
// so lamp 3 is about a minute and a quarter into the ride. The next version builds its stages on these.
export const RADIOS = [[3, 'laugh'], [5, 'music'], [6, 'laugh'], [8, 'bell'], [10, 'laugh'], [11, 'music']];

// Yellow eyes that stare from the trees: [metres ridden, side (-1 left, 1 right), metres above the ground]. None before km 10. What they belong to is never said:
// one pair is as low as a dog, the next as high as a man, and the last higher than either.
export const GAZES = [[1860, -1, 0.95], [2290, 1, 1.75], [2930, 1, 0.75], [4030, -1, 1.4], [4300, 1, 2.6]];

// The false scare at km 12 of the real road: red eyes in the dark that shut, and open again right in front of the rider: a barn owl: metres ridden, and the side (-1 left, 1 right). What happens is in js/owl.js.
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

// The same for the morning at the viewpoint.
export const DAWN = { wind: 1, insects: 0.25, wood: 0, low: 0, behind: false, first: ['monkey', 'crow'], wild: { monkey: 2, crow: 1 }, every: [9, 17] };

// Where the wind dies and the forest holds its breath: [from km, to km] of the real road, one km is about 14 seconds. Only the wheels, the rider's breath and what is meant to come there are heard.
export const CALMS = [[3.1, 4.2], [9.1, 10], [14.7, 15.6], [19.3, 20.3], [24.7, 25.6]];

// Calls that come at fixed places, on top of the ones above: [km of the real road, which animal in js/sound.js]. The last howl comes when the screen says 200 m, when all else is silent.
export const CALLS = [
  [6, 'wolf'], [7.4, 'wolf'], [8.8, 'wolf'],
  [10.7, 'crow'], [11.2, 'crow'], [12.9, 'crow'], [13.6, 'crow'], [14.4, 'crow'], [16.6, 'crow'], [18.5, 'crow'], // none near the owl at km 12; from km 20 on the crows come by lot, see FOREST
  [21.2, 'wolf'], [23.7, 'wolf'], [29.8, 'wolf'],
];

// The great trees close to the road (js/giants.js): [metres ridden, metres from its middle (under 0 left), which]. 'she', 'mouth' and 'hand' look like somebody, 'old' is only huge. The same 'she' comes six times and is a tree.
export const GIANTS = [
  [230, -7.4, 'old'], [345, 7.3, 'mouth'], [470, -7.0, 'hand'], [775, -6.7, 'she'], [860, 7.6, 'old'], [1010, -7.4, 'mouth'], [1210, 6.6, 'she'], [1300, -7.6, 'old'], [1460, 6.9, 'hand'], [1650, -6.6, 'she'], [1745, 7.5, 'old'], [1905, 7.3, 'mouth'],
  [2085, 6.6, 'she'], [2235, -7.2, 'hand'], [2345, 7.6, 'old'], [2495, -6.6, 'she'], [2690, 7.4, 'mouth'], [2815, -7.6, 'old'], [2955, 6.6, 'she'], [3135, -7.0, 'hand'], [3240, 7.6, 'old'], [3520, 7.4, 'mouth'], [3780, -7.6, 'old'], [3950, 7.0, 'hand'], [4120, -7.4, 'mouth'], [4370, 7.6, 'old'], [4590, -7.0, 'hand'], [4690, 7.6, 'old'],
];
export const NOT_A_TREE = [3345, -6.6]; // and the seventh time, where a tree is expected, it turns to look

// Somebody lies on the road in the mist, dark; from close by it is only a heap of fallen leaves (js/shades.js): [metres ridden, metres from the middle, how they lie: 'back', 'curled' or 'reach', turned by (radians)].
// Three times, where little else happens: km 8.6, just after the friend is lost, 14.5 and 23. The fourth, at 24.4, is the same heap, but this time a log lies in it (HURDLES).
export const SHADES = [[1435, -1.5, 'back', 0.2], [2415, 0.5, 'reach', -0.2], [3832, -1.1, 'back', 2.85], [4060, -1.2, 'reach', 0.1]];
// Then the forest falls silent as it always has before, and nothing comes: [metres ridden, seconds].
export const VOID = [4885, 6];
// The shadow of somebody who is not there, under a road lamp: [which lamp, counted from the gate, what it does]. The first is where the friend has just been lost.
export const LAMP_SHADOWS = [[4, 'stands'], [9, 'crosses'], [12, 'comes']];
// Bats that burst out of the trees into the lamp: metres ridden. A stag at the edge of the road: [metres ridden, side, 'dark': all but black, and suddenly it has red eyes, or 'upright': one that stands on two legs].
export const BATS = [[1560], [2715], [4535]], STAGS = [[880, 1, 'dark'], [1665, -1, 'dark'], [2490, -1, 'upright'], [3225, 1, 'dark'], [3765, -1, 'dark'], [4490, 1, 'dark']];
// Branches that have to be got round (js/hurdles.js): [metres ridden, 'branches', which parts of the road they cover (from, to; metres from the middle, the road is 4.5 to each side) and where the way through is].
// The first five km are easy. Then something every three: at km 6.5 the friend gets through and does not wait; 11, 17, 20 (the tree that turns is just beyond) and 26 (twice in a row).
export const HURDLES = [
  [1083, 'branches', { spans: [[-4.8, -0.4]], gap: 1.2 }],
  [1833, 'branches', { spans: [[-4.8, -3.9], [-1.3, 4.8]], gap: -2.6 }], [2805, 'branches', { spans: [[-4.8, 0.5], [2.9, 4.8]], gap: 1.7 }],
  [3305, 'branches', { spans: [[-2.2, 4.8]], gap: -3.4 }], [4310, 'branches', { spans: [[-4.8, 1.0], [3.4, 4.8]], gap: 2.2 }], [4336, 'branches', { spans: [[-4.8, -3.5], [-1.2, 4.8]], gap: -2.4 }],
  // a hole in the road that looks like a puddle: its middle and half its width; the wheel drops in and has to be caught. wild pigs that cross in a line with one gap in it: the side they come from. a log inside a heap of leaves (SHADES)
  [1522, 'hole', { x: -1.8, half: 0.85, gap: 0.6 }], [3482, 'hole', { x: -1.1, half: 0.95, gap: 1.6 }],
  [2255, 'pigs', 1], [2558, 'pigs', -1], [4060, 'log', { spans: [[-2.45, 0.05]], gap: 1.5 }],
];
// A stag that bursts out right in front of the wheel. Nobody can learn where: each ride draws one place in each of these stretches (metres ridden, from and to), and the side, by lot, away from everything else that happens.
// The first comes just before the friend is lost at km 8, and is why the rider falls behind.
export const DASHES = [[1195, 1285], [1400, 1790], [2050, 2560], [3040, 3620], [3710, 4260], [4700, 4850]];
{
  const busy = [OWL.at, PURSUIT + 60, STUMBLE, NOT_A_TREE[0], ...[HURDLES, RABBITS.map(q => [q.at]), CROSSINGS, FIGURES, SHADES, BATS, STAGS].flat().map(q => q[0])];
  for (const [from, to] of DASHES) { let at, n = 0; do at = from + Math.random() * (to - from); while (++n < 200 && busy.some(b => at > b - 38 && at < b + 24)); HURDLES.push([at, 'stag', Math.random() < 0.5 ? -1 : 1]); }
  HURDLES.sort((a, b) => a[0] - b[0]);
}
// What only makes sense in part 2 (js/clues.js), in metres ridden: where the friend was lost (km 8), where she ran after the rider (km 10), and which hanger at the shrine is empty.
export const CLUES = { lost: { at: 1337 }, prints: { at: 1742, n: 11 }, empty: 3 };
// The navigator (js/navi.js).
export const NAVI = { gate: 'หน้าด่าน', shrine: 'ศาลเจ้าพ่อ', view: 'จุดชมวิว', km: 'กม. ', friend: 'เพื่อน', m: ' ม.', far: ' กม.' };

// The friend who sets off with the rider. who: 'woman', 'man' or 'both' (add ?friend=man and so on to the address to look at the others).
// parts: from where to where the friend is there, metres ridden: from the gate to km 8, riding together at first and then slowly drawn away until the tail light is lost;
// then, after the hares and the ghost of km 22, a red light that floats out of the trees on one `side` (-1 left, 1 right) and turns out, under the road lamp at 3875 m, to be the friend:
// `near` metres ahead, and from there drawn away again until km 28. looks: where each looks back.
// who: 'other' (part 1's secret): on her bicycle and in her colours, but broader, with short hair, without a helmet and with one bare hand; and never once looks back.
export const FRIEND = { rides: true, who: 'woman', parts: [{ from: 0, to: 1333 }, { from: 3710, to: 4695, side: -1, near: 30, who: 'other' }], looks: { woman: [70, 330, 760, 1096, 3866], man: [150, 520, 900], other: [], guide: [] } };
// A great tree cracks, groans and comes down somewhere ahead: metres ridden (km 29). It is the one that lies across the road at the end.
export const TIMBER = 4833;

// Not used at the moment (js/tower.js): which tower windows still have a light (0 to 1): three rows from the bottom, ten round the tower, the first facing the road.
export const LIT = [
  1, 0, 0, 0, 0, 0, 0, 0, 0, 0.5,
  0, 0.35, 0, 0, 0, 0, 0, 0, 0, 0,
  0.8, 0, 0, 0, 0, 0, 0, 0, 0.6, 0,
];
