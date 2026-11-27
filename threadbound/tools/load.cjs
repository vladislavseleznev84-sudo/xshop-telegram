// loads core (DOM-free at load time) sources into one object for Node tests
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const files = fs.readdirSync(dir).filter((f) => /^(01|02|03|04|06c|1\d)_.*\.js$/.test(f)).sort();
const src = files.map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n');
// minimal fake DOM so graphics modules can be required (canvases are never really drawn here)
const fake = `const document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }), width: 0, height: 0 }) };`;
module.exports = new Function(fake + src + '\nreturn {TS,LEVELS,levelToAscii,World,PH,CHAR,T_AIR,T_ROCK,T_PLAT,T_SPIKE,T_BRICK,T_ILLU,T_ICE,STORY_DATA,COND,ZONES,ZONE_SETS,SKINS,buildLevel1};')();
