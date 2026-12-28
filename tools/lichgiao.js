// Dựng apps-script/LichGiao.html (lịch mở trong Google Sheet) từ lich.html. Sửa lich.html xong thì chạy: node tools/lichgiao.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
let s = fs.readFileSync(path.join(root, 'lich.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (re, to) => { if (!re.test(s)) throw new Error('Không thấy đoạn ' + re); s = s.replace(re, () => to || ''); };
cut(/<script>\/\* Mở thẳng[\s\S]*?<\/script>\n/);
cut(/<meta name="viewport"[^>]*>\n<title>[^<]*<\/title>/, '<base target="_top">');
cut(/<link rel="manifest"[\s\S]*?<link rel="stylesheet" href="app.css">\n/);
cut(/ *<a class="back"[^\n]*\n/);
cut(/<script src="config.js"><\/script>\n<script src="bridge.js"><\/script>\n<script src="app.js"><\/script>\n/);
cut(/try \{ PIN = localStorage[^\n]*\n/, "PIN = 'sheet';   // mở trong Sheet thì không cần PIN\n");
cut(/try \{ localStorage\.setItem\('pos_pin', PIN\); \} catch \(e\) \{\}/);
cut(/\/\/ app mở qua đêm[\s\S]*?\n\}\);\n/);
fs.writeFileSync(path.join(root, 'apps-script/LichGiao.html'), s);
