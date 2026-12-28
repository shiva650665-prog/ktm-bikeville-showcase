import g1290 from '../public/bikes/1290-super-adventure-s.json';
import g1390 from '../public/bikes/1390-super-duke-r.json';
import g350 from '../public/bikes/350-exc-f.json';
import g390 from '../public/bikes/390-enduro-r.json';
import gRC from '../public/bikes/rc-390.json';

const bike = (id, name, numeral, line, price, power, torque, weight, own, geo, specs) => ({ id, name, numeral, line, price, power, torque, weight, own, geo, specs, src: `/bikes/${id}.webp?v=4` });
// geo holds the photo size and, as shares of it, both tyre contacts and the headlight. "own" is the finish the photo wears.
// Bikes that are not shown yet. Empty this list and they are back in the line-up, menu, doors and gallery.
export const LATER = ['350-exc-f', '1290-super-adventure-s'];
export const onShow = id => !LATER.includes(id);
export const BIKES = [
  bike('rc-390', 'RC 390', 'RC', 'Ready to race. Ready to dominate.', 330000, 43, 37, 172, 'blue', gRC, [['Engine', '373cc, Single-cyl, DOHC'], ['Power', '43 HP @ 9000 rpm'], ['Torque', '37 Nm @ 7000 rpm'], ['Weight', '172 kg (kerb)'], ['Fuel capacity', '13.7 L'], ['Seat height', '824 mm']]),
  bike('390-enduro-r', '390 Enduro R', '390', 'Ready to ride. Ready to dominate.', 450000, 44, 39, 128, 'orange', g390, [['Engine', '399cc, Single-cyl, DOHC'], ['Power', '44 HP @ 8500 rpm'], ['Torque', '39 Nm @ 7000 rpm'], ['Weight', '128 kg (dry)'], ['Fuel capacity', '9 L'], ['Seat height', '890 mm']]),
  bike('350-exc-f', '350 EXC-F', '350', 'Ready to climb. Ready to conquer.', 1250000, 43, 44, 111, 'white', g350, [['Engine', '350cc, Single-cyl, SOHC'], ['Power', '43 HP @ 9000 rpm'], ['Torque', '44 Nm @ 7000 rpm'], ['Weight', '111 kg (dry)'], ['Fuel capacity', '9.5 L'], ['Seat height', '955 mm']]),
  bike('1390-super-duke-r', '1390 Super Duke R', '1390', 'Ready to race. Ready to win.', 2400000, 190, 145, 197, 'orange', g1390, [['Engine', '1350cc, V-Twin, LC8'], ['Power', '190 HP @ 10,000 rpm'], ['Torque', '145 Nm @ 8000 rpm'], ['Weight', '197 kg (kerb)'], ['Fuel capacity', '17.5 L'], ['Seat height', '834 mm']]),
  bike('1290-super-adventure-s', '1290 Super Adventure S', '1290', 'Ready to ride. Ready to explore.', 2150000, 160, 138, 229, 'orange', g1290, [['Engine', '1301cc, V-Twin, LC8'], ['Power', '160 HP @ 9000 rpm'], ['Torque', '138 Nm @ 6500 rpm'], ['Weight', '229 kg (kerb)'], ['Fuel capacity', '23 L'], ['Seat height', '849 mm']]),
].filter(b => onShow(b.id));
export const byId = Object.fromEntries(BIKES.map(b => [b.id, b]));
export const inr = n => '₹' + n.toLocaleString('en-IN');

export const FINISHES = [
  { id: 'orange', name: 'Factory orange', swatch: '#ff6600', main: '#ff6600', panel: '#ff6a08', trim: '#1c1d20' },
  { id: 'black', name: 'Stealth black', swatch: '#26282c', main: '#2b2d31', panel: '#26282c', trim: '#6a6e74' },
  { id: 'white', name: 'Podium white', swatch: '#eceae4', main: '#eeece6', panel: '#f2f0eb', trim: '#1b56b8' },
  { id: 'blue', name: 'Factory blue', swatch: '#1b5fc4', main: '#1b5fc4', panel: '#17468f', trim: '#f0eee9' },
];
export const finishName = id => FINISHES.find(f => f.id === id).name;
export const LOOKS = [['studio', 'Studio'], ['sunset', 'Sunset'], ['night', 'Night']];

export const MENU = [['home', 'Home'], ['bikes', 'Bikes'], ['riders', 'Riders'], ['types', 'Types'], ['engineering', 'Engineering'], ['blogs', 'Blogs'], ['trade', 'Trade'], ['contact', 'Contact']];
export const OFFERS = ['Free delivery on orders over ₹50,000', 'Easy EMI from ₹4,999 a month', '100% genuine KTM parts', 'New: 1390 Super Duke R now available', 'Free 3 services on every new bike'];
// a type is shown when its main bike, the first one, is on show
export const TYPES = [
  { name: 'Adventure', line: 'Leave the road whenever it suits you.', bikes: ['1290-super-adventure-s', '390-enduro-r'] },
  { name: 'Naked', line: 'No fairing. Nothing between you and the torque.', bikes: ['1390-super-duke-r'] },
  { name: 'Enduro', line: 'Rocks, roots and mud, and light enough to enjoy them.', bikes: ['390-enduro-r', '350-exc-f'] },
  { name: 'Street', line: 'Weekday commute, weekend corners.', bikes: ['rc-390'] },
  { name: 'Touring', line: 'Big tank, tall screen, all day in the saddle.', bikes: ['1290-super-adventure-s'] },
].filter(t => onShow(t.bikes[0])).map(t => ({ ...t, bikes: t.bikes.filter(onShow) }));
export const ROOMS = [
  { id: 'dirt', name: 'Dirt', line: 'Enduro and motocross', from: 0 },
  { id: 'track', name: 'Track', line: 'Race-bred, flat out', from: 19 },
  { id: 'street', name: 'Street', line: 'Stunts, corners, commutes', from: 37 },
  { id: 'trust', name: 'Trust', line: 'What you get from us', from: 54 },
];
export const PHOTOS = [
  { id: 'superman', title: 'Superman', text: 'Hands off, feet off, nothing but sky', s: 8.6, side: -1 },
  { id: 'pinerun', title: 'Pine run', text: 'Loose dirt and no line to follow', s: 15, side: -1 },
  { id: 'tuck', title: 'Full tuck', text: 'The view most riders get', s: 26.5, side: -1 },
  { id: 'flatout', title: 'Flat out', text: 'Through the smoke, still on the gas', s: 33, side: 1 },
  { id: 'stoppie', title: 'Stoppie', text: 'All the weight on one wheel', s: 44, side: -1 },
  { id: 'wheelie', title: 'Wheelie', text: 'Power the moment you ask for it', s: 50, side: 1 },
];
export const PROMISES = ['Only genuine KTM parts', 'Certified technicians', 'Delivery across India', 'Easy EMI options'];
// real videos on YouTube, played in YouTube's own player. "by" is the channel that posted each one, "cover" its upright cover picture.
export const REELS = [
  { id: 'CNppBeU3PFQ', tag: 'Wheelie', len: 16, title: 'Up on the back wheel', by: 'KTM', story: 'The front wheel comes up and stays there. Charging hard on the big twin.', bike: '1390-super-duke-r', cover: 'oardefault' },
  { id: '9j7vOkCRrPk', tag: 'Track', len: 16, title: 'Rok lets it rip', by: 'KTM', story: 'Stunt rider Rok Bagoroš and the smallest race bike in the range.', bike: 'rc-390', cover: 'maxresdefault' },
  { id: 'vUI45tddIRg', tag: 'Dirt', len: 31, title: 'Flat out on a Sunday', by: 'KTM', story: 'Rally-raid star Matthias Walkner puts the little Enduro through its paces.', bike: '390-enduro-r', cover: 'maxresdefault' },
  { id: 'OL-yMaHzcGY', tag: 'Drift', len: 20, title: 'One more drift', by: 'KTM', story: 'There is always enough tyre for one more. Rok Bagoroš on the Super Duke.', bike: '1390-super-duke-r', cover: 'maxresdefault' },
  { id: 'PZV-wNdG4_o', tag: 'Stoppie', len: 18, title: 'The stoppie challenge', by: 'RokBagorosStuntrider', story: 'All the weight on the front brake, and the back wheel in the air.', bike: 'rc-390', cover: 'maxresdefault' },
  { id: 'tZQ1kJpxHk4', tag: 'Trail', len: 26, title: 'Hooning in the woods', by: 'Sagar Sheldekar Official', story: 'Loose dirt, tight trees and a light bike to throw around.', bike: '390-enduro-r', cover: 'oardefault' },
];
export const cover = r => `https://i.ytimg.com/vi/${r.id}/${r.cover}.jpg`;
