// كل اسم في data-act أو جوه data-seq لازم يكون دالة موجودة، وإلا الزرار بيبقى ميت.
import { readFileSync, existsSync } from 'node:fs';

const pages = ['index.html', 'app.js', 'auth.js', 'boot.js', 'v8.js', 'x9.js', 'welcome.js', 'p.html', 'e.html'];
const read = (f) => (existsSync(f) ? readFileSync(f, 'utf8') : '');
const sources = pages.filter((f) => existsSync(f)).map((f) => read(f));
const all = sources.join('\n');

const names = new Set();
for (const src of sources) {
  for (const m of src.matchAll(/data-act="([A-Za-z_$][\w$]*)"/g)) names.add(m[1]);
  for (const m of src.matchAll(/\["([A-Za-z_$][\w$]*)",\s*\[/g)) names.add(m[1]);
}

const missing = [];
for (const n of names) {
  const decl = new RegExp(
    '(function\\s+' + n + '\\b|(?:const|let|var)\\s+' + n + '\\s*=|\\b' + n + '\\s*=\\s*(?:async\\s+)?function)'
  );
  if (!decl.test(all)) missing.push(n);
}
if (missing.length) {
  console.error('أسماء في data-act/data-seq مفيش لها دالة: ' + missing.join(', '));
  process.exit(1);
}
console.log('تمام: ' + names.size + ' اسم action كلهم ليهم دوال');
