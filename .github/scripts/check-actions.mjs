// كل اسم في data-act أو جوه data-seq لازم يكون دالة موجودة، وإلا الزرار بيبقى ميت.
import { readFileSync, existsSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const jsFiles = ['v8.js', 'x9.js', 'welcome.js', 't.js'].filter((f) => existsSync(f));
const all = html + '\n' + jsFiles.map((f) => readFileSync(f, 'utf8')).join('\n');

const names = new Set();
for (const m of html.matchAll(/data-act="([A-Za-z_$][\w$]*)"/g)) names.add(m[1]);
for (const m of html.matchAll(/\["([A-Za-z_$][\w$]*)",\s*\[/g)) names.add(m[1]);

const missing = [];
for (const n of names) {
  const decl = new RegExp(
    '(function\\s+' + n + '\\b|(?:const|let|var)\\s+' + n + '\\s*=|\\b' + n + '\\s*=\\s*function)'
  );
  if (!decl.test(all)) missing.push(n);
}
if (missing.length) {
  console.error('أسماء في data-act/data-seq مفيش لها دالة: ' + missing.join(', '));
  process.exit(1);
}
console.log('تمام: ' + names.size + ' اسم action كلهم ليهم دوال');
