// loads core (DOM-free) sources into one object for Node tests
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const files = ['01_util.js', '02_level.js', '03_world.js'];
const src = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
module.exports = new Function(src + '\nreturn {TS,buildLevel1,levelToAscii,World,PH,CHAR,T_AIR,T_ROCK,T_PLAT,T_SPIKE};')();
