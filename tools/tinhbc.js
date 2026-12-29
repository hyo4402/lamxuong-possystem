// Dựng moi/tinhbc.js (phần tính báo cáo chạy ngay trên máy) từ apps-script/Report.gs, để hai nơi luôn cùng một cách tính.
// Sửa phần tính trong Report.gs xong thì chạy: node tools/tinhbc.js, rồi tăng CACHE ở moi/sw.js
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const s = fs.readFileSync(path.join(root, 'apps-script/Report.gs'), 'utf8').replace(/\r\n/g, '\n');
const lay = (tu, den) => { const a = s.indexOf(tu), z = s.indexOf(den, a); if (a < 0 || z < 0) throw new Error('Không thấy đoạn ' + tu); return s.slice(a, z).trimEnd() + '\n'; };
fs.writeFileSync(path.join(root, 'moi/tinhbc.js'), '/* TỰ SINH từ apps-script/Report.gs bằng node tools/tinhbc.js. Đừng sửa tay */\nconst RPT = (() => {\nconst comboSku_ = comboSku;\n' +
  lay('const RP_HUY', '// Ngưỡng') + lay('const SEG = {', '/* =======') + lay('function rpDate_', '/* ======================= VẼ') + s.slice(s.indexOf('function rpCombo_')).trimEnd() + '\nreturn { computeReport_, rpCombo_ };\n})();\n');
