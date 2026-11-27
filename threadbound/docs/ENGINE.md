# THREADBOUND — chapter authoring guide

A chapter = **one level + one visual theme + story data**, all in ONE new file `src/1N_chN_name.js` (N = 2..5, e.g. `src/12_ch2_forest.js`).
Files are plain scripts concatenated in name order into one HTML page by `node build.cjs` (no imports/exports; top-level `const`/`function` are shared globals).
Files `01..06c` (engine, gfx, story engine) load first, `1N_*` chapter files load after them, `99_main.js` boots last.

**Hard rule: edit ONLY your own chapter file + your own test files `tools/chN_*.cjs`.** Do not touch `src/0*.js` or other chapters. If you find an engine bug, work around it and describe it in your final report.

## 1. Level builder

Tile size 16 px. Coordinates in the DSL are tile coordinates (x right, y DOWN). Start from a world full of rock and carve.

```js
function buildLevel2() {
  const W = 64, H = 150;
  const tiles = new Uint8Array(W * H).fill(T_ROCK); const ents = [];
  const set = (x,y,v)=>{ if (x>=0&&y>=0&&x<W&&y<H) tiles[y*W+x]=v; };
  const fill=(x1,y1,x2,y2,v)=>{ for(let y=y1;y<=y2;y++) for(let x=x1;x<=x2;x++) set(x,y,v); };
  const air=(x1,y1,x2,y2)=>fill(x1,y1,x2,y2,T_AIR), rock=(...a)=>fill(...a,T_ROCK), plat=(x,y,w)=>fill(x,y,x+w-1,y,T_PLAT),
        spikes=(x1,y,x2)=>fill(x1,y,x2,y,T_SPIKE), ice=(x1,y1,x2,y2)=>fill(x1,y1,x2,y2,T_ICE), illu=(...a)=>fill(...a,T_ILLU), brick=(...a)=>fill(...a,T_BRICK);
  const E = (o) => ents.push(o);
  /* ... carve rooms, place entities ... */
  return { id: 2, W, H, tiles, ents, name: 'Лес, который помнит', biome: 'forest',   // biome: 'cave'|'forest'|'sky'|'city'|'source' (selects synth music layer)
           zoneSet: 'forest', skin: 'forest',                                          // names you register (see §4)
           start: { sol: { x: 6*TS, y: (floorRow-1)*TS }, umbra: { x: 8.5*TS, y: (floorRow-1)*TS } },   // pixels; floorRow = first SOLID row under the heroes (level 1: floor row 150 → y: 149*TS)
           startRow: 149, exitRow: 12,                                                 // for the altitude meter
           links: [[fromX, floorRow, toX, floorRow, 'why'], ...],                       // for the reachability bot (§6)
           help: { 0: 'text shown after 25 s without progress at checkpoint 0', 1: '…' } };
}
LEVELS[1] = buildLevel2;   // chapter N goes to LEVELS[N-1]
```
Look at `buildLevel1()` in `src/02_level.js` as the reference. **Convention for `start`:** `y = (floorRow-1)*TS` where `floorRow` is the first solid row below the heroes (level 1: floor row 150, `y: 149*TS`). Heroes are 8×11 px and are placed on the floor automatically; the air above the start must be free for 3 tiles.

Tile ids: `T_AIR 0, T_ROCK 1, T_PLAT 2` (one-way plank, can jump up through), `T_SPIKE 3` (lethal, put on a floor row with solid below), `T_BRICK 4` (solid, ancient masonry look), `T_ILLU 5` (looks like rock, walkable: SECRET wall, revealed by Sol's pulse), `T_ICE 6` (solid, slippery).

## 2. Physics numbers (design to these!)

| | Sol | Umbra |
|---|---|---|
| max jump height | 3.3 tiles (a 3-tile ledge is OK, 4 is not) | 2.3 tiles (2-tile ledge OK, 3 needs the thread) |
| max gap | 3 tiles (hard), 2 comfortable | 2 tiles |
| run speed | 96 px/s (6 tiles/s) both | |
The thread is a hard distance limit of **7 tiles** (112 px) between the heroes (reel shortens it). Standing on a ledge and holding the thread button hoists the partner up the wall to you (so a 3-tile step is a "hoist moment" for Umbra). The partner AI follows automatically and can be told to wait (◉); design puzzles assuming the player switches heroes (⇄).
Never require a jump the weaker hero cannot do WITHOUT the thread unless the thread route is obvious and intended; **mark every intended hoist/lift/mover ride in `links`**.

## 3. Entities (`E({...})`)

All `x,y` are tile coords of the top-left tile. Existing (see level 1):
`sign {x,y,text}` hint shown when near · `mural {x,y,text}` lore · `cp {x,y,id}` checkpoint (ids strictly increasing 1,2,3… in the order the player meets them) · `shard {x,y,id}` collectible (fractions allowed e.g. 24.5) · `relic {x,y,id,text}` a MEMORY (id 'r1'…; maps to a memory via your story data) · `lever {x,y,ch,mode:'latch'|'timed',time}` · `plate {x,y,ch,all?}` (`all:true`: the channel is on only while EVERY plate with that ch is pressed → synchronized plates) · `door {x,y,w,h,ch}` opens while channel `ch` is on · `lantern {x,y,ch,id}` Sol's pulse lights it; channel on when all lanterns of that ch are lit · `ghost {x,y,w, perm?}` one-way platform revealed by Sol's pulse for 9 s; **`perm:true` = bloom plant: grows permanently** · `gate {x,y,w,h,ch?}` shadow gate, only Umbra (✦ shade, 2 s) passes; optional `ch` opens it for all · `lift {x,y,w,x2,y2,ch}` platform that shuttles between (x,y) and (x2,y2) while channel `ch` is on; **`auto:true` = always moving** (no ch), options `speed` px/s (default 46), `pause` s at the ends (default 2.6), `phase`, `oneway:true` (can jump up through), `thick` px · `crumble {x,y,w}` falls 0.6 s after stepping on, returns after 2.4 s · `exit {x,y}` finish (both heroes within ~3 tiles; in the last chapter add `ending:true`).
New in chapters 2–5:
`spring {x,y,w?,power?}` bounce mushroom/pad standing on a floor tile (y = the tile row ABOVE the floor); `power` default 400 px/s ≈ 5.5 tiles up (350≈4, 480≈7.5) — works for both heroes, great for Umbra · `wind {x,y,w,h,fx,fy}` push zone (fx px/s², e.g. ±300; on the ground it pushes at ~¼ strength) · `saw {x,y,x2?,y2?,speed?,r?,phase?}` lethal spinning blade moving between two points (ping-pong, tile coords of the centre tile) · `press {x,y,w,h,drop,period,phase}` ceiling piston: x,y = rest position (tiles), w×h tiles, `drop` tiles it slams down every `period` s (telegraphs ~0.4 s before; lethal only while down) · `sensor {x,y,w,h,ch,latch?}` thread resonator: its channel is on while the THREAD between the heroes passes through its rectangle (put one hero each side of it) · `grav {x,y,w,h,dir:-1}` gravity-flip zone (inside it gravity pulls UP, jump goes down; planks/crumble/ghost don't work in it, use solid tiles) · `lever mode:'timed', time:6`: lever stays on for `time` seconds.
Channels (`ch`) are free strings; combine sources freely (levers, plates, lanterns, sensors) — a channel is on if any lever/sensor/plate (or all lanterns, or all `all` plates) of that name is active.

## 4. Theme (colours, background, props, skin)

Register a zone set (rows bottom→top with keyframes, interpolated) and palette zones. Palette keys: `void dark rock rim rimD accent amb haze` (all `#rrggbb`; `amb` = ambient light multiply colour — keep it bright enough to see: level 1 uses ~0.3–0.55 luminance; `rim` lit edges, `accent` glow colour, `haze` fog/glow).
```js
Object.assign(ZONES, { F1: { void:'#120a2a', dark:'#1c1238', rock:'#3a2a62', rim:'#c8a0ff', rimD:'#6a4aa8', accent:'#ff8ad8', amb:'#5a4a82', haze:'#7a3a9a' }, F2: {…} });
ZONE_SETS.forest = { keys: [[150,'F1'],[110,'F1'],[90,'F2'],…,[0,'F3']], style: { F1:'forest', F2:'forest', F3:'forest' } };   // rows interpolate between keys
SKINS.forest = { plank:[outline,highlight,body,shade,support], door:[outline,fill,hi,lo], lift:[outline,hi,body,lo], glyph:'#ff6a5a' };
```
Optional hooks (all optional; defaults are cave-like):
- `BG_THEMES.F1 = (o) => {…}` draws the parallax layers for zone key F1 on canvases `o.far, o.arch, o.mid` (512×512, must tile horizontally and vertically: draw each shape also at ±512 offsets), `o.fg` (512×96, dark silhouettes hanging from the TOP of the screen) and `o.fgb` (512×80, silhouettes at the BOTTOM). Also given: `o.z` (palette), `o.rnd()`, `o.R(ctx,x,y,w,h,color)` pixel rect, `o.mix(c1,c2,t)`, `o.hash2`, `o.S`. Far = soft haze/silhouettes, arch = mid-far structures, mid = the layer closest to the action (keep it low-contrast and dark so platforms stay readable!).
- `PROP_STYLES.forest = (h, tx, ty, t, r) => {…}` called for every tile (tx,ty) with tile id `t` and a hash `r` in 0..1; draw static decoration into the pre-rendered tile layer using `h.ctx`, helpers `h.R, h.mix, h.hash2, h.T(x,y)` (tile at), `h.open(x,y)` (tile is not solid), `h.free(x,y)` (no entity nearby), `h.zc` (palette). You can register light sources: `h.lv.decor.push({x,y,col,glow:1})` (soft glow) or `{x,y,col,torch:1}` (flickering flame). Push puddles `h.lv.puddles.push({x,y,w,c})`. Typical: if tile is rock and the tile above is air → floor decoration; rock with air below → ceiling decoration (hanging vines/icicles).
- `TILE_TEX.forest = (col, X, Y, depth, edgeDist, isTop, z, noise, tileId) => [r,g,b]` recolor rock pixels (X,Y are world pixels, `col` is [r,g,b], return a new [r,g,b] or nothing).
- Ice tiles are drawn automatically (pale blue) in any theme.
Zone `style` names: choose your own (`'forest'`…) — it selects `PROP_STYLES`/`TILE_TEX`; unknown styles fall back to the cave props.

## 5. Story (all in your chapter file)

```js
Object.assign(STORY_DATA.chapters[1], {   // chapter N → index N-1 (already exists as a stub with id,name,sub,biome,mechanic)
  relics: { r1: 'm4', r2: 'm5', r3: 'm6' },                      // your level's relic ids → memory ids
  after: { m4: [steps], … },                                      // optional reactions after each memory (same step format as beats)
  beats: [ { id:'intro2', on:{type:'begin'}, steps:[…] }, … ],    // beat ids MUST be unique across all chapters (suffix with the chapter number)
});
Object.assign(STORY_DATA.memories, { m4: { chapter:2, title:'…', scene:'sceneKey', line:'one poetic sentence' }, … });
MEMORY_SCENES.sceneKey = (c, t, h) => { /* draw on a 192×108 canvas context c; t = seconds; h = {P(x,y,w,h,color), circ(cx,cy,r,color), glow(x,y,r,color,alpha), cre('sol'|'umbra', x,feetY, face(1/-1), armAnim(-1..1)), ground()} — a full custom vignette; keep it simple, emotional, pixel-art */ };
Object.assign(COND, { myCondition(story, world) { return boolean; } });   // named conditions for beats
```
Beat triggers (`on`): `{type:'begin'}` (chapter start; id must be `'intro'+N`), `{type:'checkpoint', id}`, `{type:'lever', ch}`, `{type:'relic'}` (don't — memories are handled by `relics`), `{type:'win'}` (id e.g. `'win'+N`, plays when the heroes reach the exit: end with a hug and a `card`), `{type:'respawn'|'rescue'|'spring'|'sensor'|'gravflip'|'press'}`, `{zone:[x1,y1,x2,y2]}` (tile rect, active hero inside), `{cond:'name'}`. Steps: `{a:'wait',dur}`, `{a:'sub',text,dur}` (subtitle, 2–4 s, ≤ 70 characters), `{a:'bubble',who:'sol'|'umbra',icon:'!'|'?'|'heart'|'spark'|'dots'|'sweat'|'note'|'up',dur}`, `{a:'emote',who:'sol'|'umbra'|'both',kind:'joy'|'worry'|'hug'|'sit'|'look',dur}`, `{a:'hug',dur}` (heroes walk together and embrace — only when both are on the ground near each other), `{a:'lock',dur}`, `{a:'zoom',z}`, `{a:'boost',v,dur}` (brighten the world), `{a:'card',title,sub,dur,tail}`, `{a:'memory',id}`.
Storytelling rules: tiny texts, emotion through the heroes' reactions (bubbles/emotes/hugs), the world and the memory vignettes. Never more than one subtitle at a time. Language: Russian. Sol = light, brave, curious; Umbra = memory/darkness, careful, calm. Hidden truth: they are two halves of the Heart of the World, split in the catastrophe «Тишина» to save it.

## 6. Tools

```
node build.cjs                                  # build dist/index.html (+ dist/artifact.html)
node tools/ascii.cjs N [fromRow toRow]          # ASCII map of chapter N with entities overlaid  (S sign, C checkpoint, * shard, R memory, … see legend)
node tools/reach_all.cjs N sol|umbra [a b]      # bot: can this hero reach the exit alone? (uses `links`); prints the reachable map with 'o' when rows given
node tools/mech.cjs                             # engine mechanics unit tests (read it for how to build synthetic levels with `mk()` and sim helpers)
node tools/puzzles.cjs                          # chapter 1 puzzle tests (a good template for yours — copy to tools/chN_puzzles.cjs and adapt)
NODE_PATH=$(npm root -g) node tools/tour.cjs '[["name",tileX,floorRow],…]' N   # screenshots at spots of chapter N → /tmp/tour_chN_name.png (read them with the image viewer!)
```
`tools/sim.cjs` exports `{C, World, TS, mkInp, run, fmt}`: `const w = new World(C.LEVELS[N-1]()); w.sol.asleep = w.umbra.asleep = 0; run(w, seconds, (t, w) => ({moveX:1, jumpPressed:…}))`.

## 7. Quality bar (the checklist the result is judged by)

1. **Length 6–9 minutes**, vertical-ish climbing level on a 64-wide map (H ≈ 150–190), 8–10 chambers, each with ONE clear idea; the chapter's **new mechanic is introduced safely first, then combined, then used in the climax**. No chamber requires more than ~3 new decisions.
2. **Fair & clear**: obvious path, signs only where needed (short texts), checkpoints (`cp`) every 1–2 chambers and BEFORE every hazard sequence, no blind leaps of faith, no pixel-perfect jumps (designed margins ≥ 1 tile for both heroes unless a hoist/spring/lift is intended), hazards are telegraphed.
3. **No softlocks**: every moving thing keeps cycling; a hero can never be trapped without a way out (pits get a way back, doors can't close on someone, rooms with one-way entries have exits); falling never costs more than ~1 minute of progress.
4. **Both heroes matter** in every chamber (Umbra needs the thread/springs/shadow; Sol needs light/blooms).
5. **3 secrets** (relics `r1,r2,r3` → memories) with different discovery styles (illusion wall hinted by a crack/light, a shadow gate for Umbra, a hard-to-reach spot using the chapter mechanic) + **10–14 shards**.
6. **Atmosphere**: distinct palette per zone, lit rooms vs dark rooms, props that fit the biome, light sources placed on purpose; keep platforms readable (bright rim, dark deep rock). Check screenshots in several rooms. Avoid visual noise.
7. **Tests you must write and run green** in `tools/chN_check.cjs` (run it yourself): reachability bots for sol and umbra reaching the exit; puzzle unit tests for each interactive chamber (open the door, ride the mover, survive the saw timing…, using `World` + `run`); every checkpoint respawn is safe; entity ids unique; relic ids map to memories; every `cp` id increases along the path.
8. Performance: ≤ ~120 entities total; keep `PROP_STYLES` cheap (they run once at load).
