// Made from fight01 (tools/op.js). Do not edit here.
// 이야기·인물 수치·적 배치. 숫자를 고칠 때는 이 파일만 보면 된다.
const HEROES = {
  hanbyeol: { name: "Captain Hanbyeol", side: "Pioneers", art: 'hero_hanbyeol', face: [.5748, .1132, .1817, 762, 1115], role: "Well balanced", hp: 100, spd: 1, pow: 1, reach: 1, grab: 1, col: '#ffcf5a', bars: [3, 3, 3], sp: "Cape Spin Kick", su: "Wave of Light", line: "Even if the light goes out, I still have two fists." },
  belka: { name: "Commander Belka", side: "Ironclad", art: 'hero_belka', face: [.4806, .1127, .1817, 747, 1099], role: "Fast twin swords", hp: 88, spd: 1.2, pow: .86, reach: 1.28, grab: .9, col: '#52f5dc', bars: [2, 5, 2], sp: "Spinning Slash", su: "Afterimage Rush", line: "The Ironclad keep their promises. We will take back the lantern." },
  sera: { name: "Queen Sera", side: "Spore Colony", art: 'hero_sera', face: [.54, .185, .16, 713, 1186], role: "Long reach and song", hp: 92, spd: 1.02, pow: .95, reach: 1.4, grab: .85, col: '#f2a8ff', bars: [3, 3, 2], sp: "Petal Whirl", su: "The Queen's Song", line: "Let us go and wake the hurting children." },
  knight: { name: "Apprentice Knight", side: "Cadet Commander", art: 'hero_ironcadet', face: [.45, .25, .3, 775, 1140], role: "Grabs and power", hp: 125, spd: .84, pow: 1.25, reach: .95, grab: 1.5, col: '#5af0e0', bars: [5, 2, 5], sp: "Double Arm Spin", su: "Shooting Star Slam", line: "Cadet Commander, connected! I'll go myself." },
  shadow: { name: "Shadow Captain", side: "Shadow Pioneers", art: 'hero_shadow', face: [.5748, .1132, .1817, 762, 1115], role: "Quick fists", hp: 90, spd: 1.14, pow: 1.02, reach: 1.02, grab: 1, col: '#d9a0ff', bars: [3, 4, 2], sp: "Shadow Spin Kick", su: "Shadow Wave", line: "A shadow belongs beside the light.", hide: 1 },
};
// 적: hp 체력, spd 걸음, dmg 피해, poise 버팀(0이면 맞을 때마다 움찔)
const FOES = {
  bladebot: { name: "Rusty Bladebot", hp: 34, spd: .032, dmg: 7, poise: 0, pts: 200, mv: ['slash'], rng: 1.35, col: '#d66bff' },
  sledbot: { name: "Ice Sledbot", hp: 30, spd: .046, dmg: 8, poise: 0, pts: 300, mv: ['slide', 'jabE'], rng: 3.2, col: '#ff9d4a' },
  gunbot: { name: "Rusty Gunbot", hp: 28, spd: .028, dmg: 7, poise: 0, pts: 300, mv: ['shoot'], rng: 5.5, col: '#ffb24a', far: 1 },
  claw: { name: "Ashen Clawbug", hp: 24, spd: .05, dmg: 6, poise: 0, pts: 250, mv: ['leap', 'scratch'], rng: 2.5, col: '#c8ff5a' },
  heavybot: { name: "Rusty Heavybot", hp: 105, spd: .024, dmg: 14, poise: 30, pts: 800, mv: ['smash', 'rushE'], rng: 1.6, col: '#d66bff', big: 1 },
  driller: { name: "Ashen Excavator", hp: 430, spd: .03, dmg: 15, poise: 120, pts: 5000, boss: 1, big: 2, mv: ['drill', 'dcharge', 'quake'], rng: 2.6, col: '#c76bff', say: "My… gems… all… mine…" },
  duelist: { name: "Rusty Twinblade Knight", hp: 430, spd: .044, dmg: 12, poise: 75, pts: 8000, boss: 1, big: 1, mv: ['combo', 'dashcut', 'leapcut'], rng: 2.1, col: '#e6a1ff', say: "Slow… all of you… I go first!" },
  guardian: { name: "Ashen Guardian", hp: 640, spd: .034, dmg: 14, poise: 115, pts: 15000, boss: 1, big: 2, mv: ['fist', 'beam', 'storm'], rng: 2.4, col: '#c76bff', say: "The light… is mine…" },
};
const LEVELS = [{ id: 0, name: "Easy", hp: .85, dmg: .7, tok: 1, wait: 1.35 }, { id: 1, name: "Normal", hp: 1.12, dmg: 1.15, tok: 2, wait: .95 }, { id: 2, name: "Hard", hp: 1.35, dmg: 1.6, tok: 3, wait: .65 }];
// 물결: x = 카메라가 멈추는 곳, foes = [종류, 들어오는 쪽(-1 왼쪽, 1 오른쪽, 0 위에서), 늦게 나오는 시간(프레임)]
const B = 'bladebot', S = 'sledbot', GB = 'gunbot', C = 'claw', H = 'heavybot';
const OPS = [
  { name: "Ashen Mine", sub: "First lantern shard", theme: 'mine', len: 62, song: 0, heart: "People before greed",
    intro: [['hanbyeol', "One shard is humming deep under this mine."], ['mir', "Careful! The machines and bugs that touched the shard are under the ashen spell."], ['@', null], ['mir', "Guns don't work, but the light in your fists does. Please snap them out of it!"]],
    waves: [
      { x: 7, foes: [[B, 1, 0], [B, 1, 50], [B, -1, 200]] },
      { x: 17, foes: [[C, 0, 0], [C, 0, 20], [B, 1, 60], [C, -1, 260], [B, 1, 300]] },
      { x: 28, foes: [[GB, 1, 0], [B, 1, 20], [B, -1, 60], [C, 0, 280], [GB, -1, 320]] },
      { x: 39, foes: [[H, 1, 0], [C, -1, 120], [C, 1, 160], [B, -1, 340]] },
      { x: 52, boss: 'driller', foes: [] }],
    things: [['crate', 4.5, -1.6, 'juice'], ['barrel', 9, .9, 'star'], ['crate', 13, -1.9, 'pipe'], ['crystal', 20, -2, 'star'], ['crate', 24, 1, 'lunch'], ['barrel', 31, -1.9, 'juice'], ['crystal', 35, -1.8, 'star'], ['crate', 42, -1.9, 'lunch'], ['barrel', 43.2, -1.9, 'pipe'], ['crate', 50, 1, 'juice']],
    boss: [['!driller', "My… gems… all… mine…"], ['@', "You matter more than any gem. I'll get you out of there!"]],
    win: [['!driller', "…Huh? Did I… hurt people?"], ['@', "It's okay. You're back to yourself, and that's what counts."], ['mir', "We found the first shard! The next signal is the canyon train."]] },
  { name: "Canyon Train", sub: "Second lantern shard", theme: 'train', len: 70, song: 1, heart: "No rush, take turns",
    intro: [['mir', "The second shard is in the front car of a moving train!"], ['belka', "The machines on that train were once our Ironclad comrades."], ['@', "Then we really have to wake them. Up to the roof!"]],
    waves: [
      { x: 7, foes: [[S, 1, 0], [S, -1, 50], [B, 1, 90], [S, 1, 260]] },
      { x: 18, foes: [[GB, 1, 0], [GB, -1, 30], [S, 1, 70], [B, -1, 240], [B, 1, 280]] },
      { x: 30, foes: [[H, 1, 0], [S, -1, 60], [S, 1, 220], [C, 0, 360], [C, 0, 380]] },
      { x: 43, foes: [[C, 0, 0], [C, 0, 15], [C, 0, 30], [GB, 1, 120], [H, -1, 300], [S, 1, 420]] },
      { x: 59, boss: 'duelist', foes: [] }],
    things: [['crate', 4, -1.8, 'juice'], ['barrel', 11, 1, 'star'], ['crate', 15, -1.9, 'saber'], ['barrel', 22, -1.9, 'juice'], ['crate', 26, 1, 'lunch'], ['barrel', 34, -1.9, 'pipe'], ['crate', 39, -1.8, 'star'], ['crate', 47, .9, 'lunch'], ['barrel', 52, -1.9, 'saber'], ['crate', 56, -1.9, 'juice']],
    boss: [['!duelist', "Slow… all of you… I go first!"], ['@', "Going together matters more than going first."]],
    win: [['!duelist', "Keeping… our turns. Yes, that was our rule."], ['belka', "You remember. Welcome back."], ['mir', "The last shard is at the sky fortress! We can ride this train all the way up!"]] },
  { name: "Ashen Sky Fortress", sub: "Last lantern shard", theme: 'fort', len: 78, song: 2, heart: "I am not alone",
    intro: [['sera', "Someone is crying all alone up there."], ['hanbyeol', "It must be that loneliness that gathered the shards and bewitched the machines."], ['@', "Then we're not going to scold them. We're going to bring them home."]],
    waves: [
      { x: 7, foes: [[B, 1, 0], [GB, 1, 30], [C, 0, 60], [S, -1, 90], [B, -1, 280]] },
      { x: 18, foes: [[H, 1, 0], [GB, -1, 30], [C, 0, 180], [C, 0, 195], [B, 1, 320]] },
      { x: 30, foes: [[S, 1, 0], [S, -1, 15], [S, 1, 140], [S, -1, 160], [GB, 1, 320], [GB, -1, 340]] },
      { x: 42, foes: [[C, 0, 0], [C, 0, 12], [C, 0, 24], [B, 1, 180], [B, -1, 200], [H, 1, 400]] },
      { x: 54, foes: [[H, 1, 0], [H, -1, 120], [GB, 1, 340], [S, -1, 400]] },
      { x: 67, boss: 'guardian', foes: [] }],
    things: [['crate', 4, -1.8, 'juice'], ['barrel', 10, -1.9, 'saber'], ['crate', 15, 1, 'star'], ['crate', 22, -1.9, 'lunch'], ['barrel', 27, -1.9, 'pipe'], ['barrel', 34, 1, 'juice'], ['crate', 38, -1.9, 'lunch'], ['crate', 46, -1.9, 'star'], ['barrel', 50, 1, 'saber'], ['crate', 59, -1.9, 'lunch'], ['crate', 60.2, -1.9, 'lunch'], ['barrel', 64, 1, 'juice']],
    boss: [['!guardian', "The light… is mine… I will never… be alone in the dark again!"], ['@', "Sharing light doesn't make it smaller. It makes it brighter."]],
    win: [['!guardian', "Sharing it… doesn't make it smaller…?"], ['@', "That's right. Come with us. You're not alone anymore."], ['hanbyeol', "We have all three shards. Let's light the lantern. Everyone's lantern."]] },
];
// 필살기: 첫째는 처음부터, 둘째·셋째는 이야기에서 익힌다. 쓰는 법: 필살 / 위+필살 / 아래+필살
const SUPERS = { hanbyeol: [['suHan', "Wave of Light"], ['suRise', "Sky Splitter"], ['suStar', "Meteor of Light"]], belka: [['suBel', "Afterimage Rush"], ['suStorm', "Blade Storm"], ['suCut', "Dimension Slash"]], sera: [['suSer', "The Queen's Song"], ['suRain', "Spore Rain"], ['suBloom', "Flower's Embrace"]], knight: [['suKni', "Shooting Star Slam"], ['suFist', "Rocket Fist"], ['suQuake', "Earth Shaker"]], shadow: [['suHan', "Shadow Wave"], ['suBel', "Shadow Double"], ['suRain', "Dark Star Rain"]] };
const SKILLS = { roll: ["Roll", "Special while moving up or down: roll to dodge. Costs no health", 90], dj: ["Double Jump", "Jump once more in the air", 120], dive: ["Dive Slam", "Down + Attack in the air: knocks back nearby foes", 150], counter: ["Counter", "Press Attack just before a hit lands to strike back", 220], fin: ["Combo Finisher", "The last hit shakes the ground and hits nearby foes", 260], drain: ["Gather Light", "Recover a little health for each foe you beat", 320] };
const STATS = { hp: ["Tough body", "Health +8%", 40], pow: ["Strong fists", "Attack +7%", 50], sg: ["Bright heart", "Super gauge fills 15% faster", 45] };
const OPENING = ["It was the night we came home to the gray land through the gate of First Light.", "The Lantern of Light, a gift from First Light, broke into three shards and was gone.", "When the lantern went dark, every gun and every base stopped.", "All we have left is two fists. Wake our bewitched friends and take back the lantern!"];
const ENDING = ["The three shards clicked together and the lantern shone again.", "The Excavator digs out blocked roads, and the Twinblade Knight keeps turns on the train.", "The Guardian stays by the lantern the latest of all. It is not alone anymore.", "That night, a small light came on in every window of the gray land."];

// 암호 풀이: 짧은 이야기를 읽고 식을 세우는 문제(초등 저학년)
const RI = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const QUIZ = [
  () => { const a = RI(12, 29), b = RI(5, 14), c = RI(3, 9); return [`There were ${a} bots on a train. At the first stop ${b} got off, and at the next stop ${c} got on. How many bots are on the train now?`, a - b + c, `${a} - ${b} + ${c} = ${a - b + c}`]; },
  () => { const a = RI(3, 6), b = RI(2, 5), c = RI(2, 7); return [`Mir packed ${b} boxes with ${a} batteries in each. There are ${c} more outside the boxes. How many batteries are there in all?`, a * b + c, `${b} groups of ${a} make ${a * b}, and adding ${c} gives ${a * b + c}`]; },
  () => { const a = RI(21, 45), b = RI(6, 18); return [`Hanbyeol collected ${a} pieces of light. Belka collected ${b} fewer than Hanbyeol. How many pieces did Belka collect?`, a - b, `${a} - ${b} = ${a - b}`]; },
  () => { const a = RI(8, 19), b = RI(3, 9); return [`${a} clawbugs woke up. The number of nursebugs that woke up was ${b} more than the clawbugs. How many bugs woke up in all?`, a * 2 + b, `${a + b} nursebugs, so in all ${a} + ${a + b} = ${a * 2 + b}`]; },
  () => { const h = RI(2, 9), a = RI(1, 3); return [`The lantern was lit at ${h} o'clock. ${a} hours and 30 minutes have passed. What time is it now?`, `${(h + a - 1) % 12 + 1}:30`, `${a} hours after ${h}:00 is ${(h + a - 1) % 12 + 1}:00, and 30 minutes more is ${(h + a - 1) % 12 + 1}:30`, [`${(h + a) % 12 + 1}:30`, `${(h + a - 1) % 12 + 1}:00`]]; },
  () => { const n = RI(2, 5), k = RI(3, 6); return [`${n} friends want to share ${n * k} lunch boxes equally. How many can each friend have?`, k, `${n} friends with ${k} each make ${n * k}`]; },
  () => { const a = RI(30, 60), b = RI(8, 19), c = RI(5, 12); return [`The stairs to the fortress have ${a} steps. Sera climbed ${b} steps, rested, then climbed ${c} more. How many steps are left?`, a - b - c, `${a} - ${b} - ${c} = ${a - b - c}`]; },
  () => { const a = RI(5, 9), b = RI(2, a - 2); return [`A Pioneer squad has ${a} riflemen. There are ${b} fewer medics than riflemen. How many riflemen and medics are there in all?`, a * 2 - b, `${a - b} medics, so in all ${a} + ${a - b} = ${a * 2 - b}`]; },
  () => { const a = RI(5, 12), b = RI(6, 15); return [`Mir had some ore. After using ${a} pieces to build a tower, ${b} were left. How many pieces did Mir have at first?`, a + b, `Put the ${a} used and the ${b} left together: ${a + b}`]; },
  () => { const a = RI(3, 7), b = RI(2, 6); return [`Bots are standing in a line. Nut is number ${a} from the front and number ${b} from the back. How many bots are in the line?`, a + b - 1, `Nut is counted twice, so ${a} + ${b} - 1 = ${a + b - 1}`]; },
  () => { const n = RI(2, 4), k = RI(4, 6), x = RI(7, 9); return [`${n} transport ships left at ${x} in the morning. Each ship carries ${k} crew members. How many crew members are there in all?`, n * k, `You don't need the time. ${n} ships with ${k} each make ${n * k}`]; },
  () => { const a = RI(9, 15), b = RI(3, 6); return [`Belka has ${a} bots. That is ${b} more than the number of Sera's bugs. How many bugs does Sera have?`, a - b, `There are fewer bugs. ${a} - ${b} = ${a - b}`]; },
  () => { const s = RI(2, 5), a = RI(1, 6); return [`There are numbers on a record stone: ${a}, ${a + s}, ${a + s * 2}, ${a + s * 3}, □. Which number goes in the blank?`, a + s * 4, `They grow by ${s}, so after ${a + s * 3} comes ${a + s * 4}`]; },
];
let lastQ = -1;
function makeQuiz() {
  let k; do k = RI(0, QUIZ.length - 1); while (k === lastQ); lastQ = k;
  const [q, a, why, wr] = QUIZ[k](), opts = [a]; (wr || []).forEach((w) => opts.push(w));
  while (opts.length < 3) { const w = a + [1, -1, 2, -2, 10, -10, 3][RI(0, 6)]; if (w > 0 && !opts.includes(w)) opts.push(w); }
  return { q, a, why, opts: opts.sort(() => Math.random() - .5) };
}
