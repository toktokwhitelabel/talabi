// كل ملف مذكور في قائمة كاش sw.js لازم يكون موجود في الريبو، وإلا الصفحة بتتكسر أوفلاين.
import { readFileSync, existsSync } from 'node:fs';

const src = readFileSync('sw.js', 'utf8');
const m = src.match(/const\s+FILES\s*=\s*\[([\s\S]*?)\]/);
if (!m) {
  console.error('مش لاقي قائمة FILES في sw.js');
  process.exit(1);
}
const list = [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
if (list.length === 0) {
  console.error('قائمة الكاش فاضية');
  process.exit(1);
}

let bad = 0;
for (const f of list) {
  const p = f.replace(/^\.\//, '');
  if (p === '' || p === '.') continue;
  if (!existsSync(p)) {
    console.error('مذكور في الكاش ومش موجود في الريبو: ' + f);
    bad = 1;
  }
}
if (bad) process.exit(1);
console.log('تمام: كل ' + list.length + ' ملف في كاش sw.js موجودين في الريبو');
