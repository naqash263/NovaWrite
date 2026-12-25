// What the 3D guides say in words. Kept apart from the scenes, so it needs no Three.js and is easy to test.

/** A small shop. Each filter keeps the orders that carry its value. */
export const orders = [
  ['Coffee', 'Sara', 'Mon', 100],
  ['Tea', 'Omar', 'Mon', 40],
  ['Coffee', 'Omar', 'Tue', 100],
  ['Cake', 'Sara', 'Tue', 60],
  ['Tea', 'Lina', 'Wed', 40],
  ['Coffee', 'Lina', 'Wed', 100],
] as const;
export const dimensions = [
  { name: 'Product', rows: ['Coffee', 'Tea', 'Cake'], pick: 'Coffee' },
  { name: 'Customer', rows: ['Sara', 'Omar', 'Lina'], pick: 'Omar' },
  { name: 'Date', rows: ['Mon', 'Tue', 'Wed'], pick: 'Tue' },
] as const;

/** -1 shows every order. */
export const keeps = (choice: number, row: number) => choice < 0 || orders[row][choice] === dimensions[choice].pick;
export function starText(choice: number) {
  const left = orders.filter((_, row) => keeps(choice, row));
  const sum = left.reduce((total, order) => total + order[3], 0);
  return choice < 0
    ? `No filter: all ${orders.length} orders count. Total sales: ${sum}.`
    : `The ${dimensions[choice].name} table filters Sales by ${dimensions[choice].pick}: ${left.length} of ${orders.length} orders stay. Total sales: ${sum}.`;
}

/** The numbers of the article: 8 sold a day, 88 kept in reserve, order at 168, delivery of 160 after 10 days. */
export const stock = { perDay: 8, reserve: 88, orderAt: 168, full: 248, cycle: 20, wait: 10, lastDay: 40 };
export const levelOn = (day: number) => stock.full - stock.perDay * (day % stock.cycle);
/** 0 while nothing is on its way, 1 when the truck arrives. */
export const truckOn = (day: number) => Math.max(0, ((day % stock.cycle) - stock.wait) / (stock.cycle - stock.wait));
export function stockText(day: number) {
  const level = levelOn(day);
  const now = day % stock.cycle;
  if (now === 0) return day === 0 ? `Day 0: ${level} units. The shelf is full.` : `Day ${day}: the delivery is here. ${stock.reserve} units were left, now there are ${level}.`;
  if (now < stock.wait) return `Day ${day}: ${level} units. Nothing to do yet.`;
  if (now === stock.wait) return `Day ${day}: ${level} units. This is the reorder point, so order now.`;
  const left = stock.cycle - now;
  return `Day ${day}: ${level} units. The delivery comes in ${left} ${left === 1 ? 'day' : 'days'}.`;
}
