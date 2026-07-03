/* ============================================================
 * sprites.js — 所有像素素材(代码定义像素矩阵,无外部图片)
 * 每个精灵是 16x16 字符矩阵,'.' 为透明,其余字符查调色板
 * ============================================================ */

(function () {
  'use strict';

  function buildSprite(rows, pal) {
    const h = rows.length, w = rows[0].length;
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const c = cv.getContext('2d');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = rows[y][x];
        if (ch === '.' || ch === ' ') continue;
        c.fillStyle = pal[ch] || '#ff00ff';
        c.fillRect(x, y, 1, 1);
      }
    }
    return cv;
  }

  /* ---------------- 主角:剑士(蓝衣布甲) ---------------- */
  const SWORDSMAN = buildSprite([
    '................',
    '.....hhhhh......',
    '....hhhhhhh.....',
    '....hssssshh....',
    '....hsesess.....',
    '.....sssss......',
    '....bbbbbb..w...',
    '...sbbbbbbs.w...',
    '...sbbccbb..w...',
    '....bbccbb.www..',
    '....bbbbbb..w...',
    '....llllll......',
    '....ll..ll......',
    '....ll..ll......',
    '...ff....ff.....',
    '................',
  ], {
    h: '#7a4a22', s: '#f2c99a', e: '#20202a',
    b: '#3b6ec8', c: '#e8d24a', l: '#5a3a20', f: '#33261a', w: '#c7ced8',
  });

  /* ---------------- 主角:骑士(转职·银甲) ---------------- */
  const KNIGHT = buildSprite([
    '.....r..........',
    '....aaaaa.......',
    '...aaaaaaa......',
    '...adsssda......',
    '...assesessa....',
    '....sssss.......',
    '...aaaaaaa..w...',
    '..daaaaaaad.w...',
    '..daaccaad..w...',
    '...aaccaa..www..',
    '...aaaaaa..gwg..',
    '...dddddd...g...',
    '...dd..dd...g...',
    '...dd..dd.......',
    '..ff....ff......',
    '................',
  ], {
    a: '#c2cbd8', d: '#8a94a8', s: '#f2c99a', e: '#20202a',
    c: '#3b6ec8', r: '#c83b3b', l: '#5a3a20', f: '#33261a',
    w: '#dde4ee', g: '#e8d24a',
  });

  /* ---------------- 主角:圣骑士(觉醒·金甲圣光) ---------------- */
  const PALADIN = buildSprite([
    '..*..y..y...*...',
    '....yyyyy.......',
    '...yyyyyyy......',
    '...ydsssdy......',
    '...yssesessy....',
    '..c.sssss.c.....',
    '..cyyyyyyyc.W...',
    '..cdyyyyydc.W...',
    '..cdyhhyydc.W...',
    '..cyyhhyyc.WWW..',
    '...yyyyyy..gWg..',
    '...dddddd...g...',
    '...dd..dd...g...',
    '...dd..dd...*...',
    '..ff....ff......',
    '................',
  ], {
    y: '#e8c84a', d: '#b0902a', s: '#f2c99a', e: '#20202a',
    h: '#f6f2ff', c: '#f0ecff', f: '#4a3a22',
    W: '#fff8d0', g: '#e8d24a', '*': '#fff2a0',
  });

  /* ---------------- 怪物:史莱姆 ---------------- */
  const SLIME = buildSprite([
    '................',
    '................',
    '................',
    '................',
    '................',
    '......bbbb......',
    '....bbbbbbbb....',
    '...bbbllbllbb...',
    '...bbbllbllbb...',
    '..bbbbbbbbbbbb..',
    '..bbbwbbbbbbbb..',
    '..bbwwbbbbbbbb..',
    '..bbbbbbbbbbbb..',
    '...bbbbbbbbbb...',
    '....bbbbbbbb....',
    '................',
  ], {
    b: '#4a90d8', l: '#16224a', w: '#bfe0ff',
  });

  /* ---------------- 怪物:蝙蝠 ---------------- */
  const BAT = buildSprite([
    '................',
    '................',
    '................',
    '..p..........p..',
    '..pp........pp..',
    '..ppp..pp..ppp..',
    '..pppppppppppp..',
    '..pdpppppppdpp..',
    '...ppprpprppp...',
    '....pppppppp....',
    '.....pp..pp.....',
    '......p..p......',
    '................',
    '................',
    '................',
    '................',
  ], {
    p: '#8a4ac8', d: '#5a2a90', r: '#ff5a5a',
  });

  /* ---------------- 怪物:哥布林 ---------------- */
  const GOBLIN = buildSprite([
    '................',
    '..e..........e..',
    '..ge........eg..',
    '...gggggggggg...',
    '...grrggggrrg...',
    '...ggggggggggg..',
    '....gggwwggg....',
    '.....gggggg.....',
    '....ttttttt.k...',
    '...gttttttg.k...',
    '...gttttttg.k...',
    '....tttttt.kkk..',
    '....gg..gg..k...',
    '....gg..gg......',
    '...ff....ff.....',
    '................',
  ], {
    g: '#5aa03a', e: '#3a7a22', r: '#e04a4a', w: '#f0f0e0',
    t: '#8a6a3a', k: '#b0a898', f: '#33261a',
  });

  /* ---------------- 怪物:恶狼 ---------------- */
  const WOLF = buildSprite([
    '................',
    '................',
    '................',
    '..a.......aa....',
    '..aa.....aaaa...',
    '..aaaaaaaaaraa..',
    '..aaaaaaaaaaaa..',
    '..waaaaaaaawww..',
    '...aaaaaaaaw....',
    '...aaaaaaaa.....',
    '...aa.aa.aa.....',
    '...aa.aa.aa.....',
    '...ff.ff.ff.....',
    '................',
    '................',
    '................',
  ], {
    a: '#8a8ea0', r: '#ff5a5a', w: '#e8eaf0', f: '#3a3a44',
  });

  /* ---------------- Boss:深渊魔王·格罗姆(24x24) ---------------- */
  const BOSS = buildSprite([
    '........................',
    '..h..................h..',
    '..hh................hh..',
    '..hhh..............hhh..',
    '...hhh....dddd....hhh...',
    '...hhddddddddddddddhh...',
    '.....dddddddddddddd.....',
    '.....ddrrddddddrrdd.....',
    '.....ddrrddddddrrdd.....',
    '.....dddddddddddddd.....',
    '......ddddwwwwdddd......',
    '.......ddwddddwdd.......',
    '....a..dddddddddd..a....',
    '...aaa.dddddddddd.aaa...',
    '...aa.ddddccccdddd.aa...',
    '...aa.dddccccccddd.aa...',
    '...aaadddccccccdddaaa...',
    '....a.dddccccccddd.a....',
    '......ddddccccdddd......',
    '......dddd....dddd......',
    '......ddd......ddd......',
    '......ddd......ddd......',
    '.....fff........fff.....',
    '........................',
  ], {
    d: '#7a2a3a', h: '#e8d24a', r: '#ffdc50', w: '#f0f0e0',
    c: '#3a1020', a: '#4a1a28', f: '#2a0a14',
  });

  /* ---------------- 地图瓦片(16x16) ---------------- */
  const T_GRASS = buildSprite([
    'gggggggggggggggg',
    'gggggdgggggggggg',
    'ggggggggggggdggg',
    'ggdggggggggggggg',
    'gggggggggdgggggg',
    'gggggggggggggggg',
    'ggggdggggggggggg',
    'gggggggggggggdgg',
    'gggggggggggggggg',
    'gdgggggggdgggggg',
    'gggggggggggggggg',
    'ggggggdggggggggg',
    'gggggggggggggggg',
    'ggdgggggggggggdg',
    'gggggggggdgggggg',
    'gggggggggggggggg',
  ], { g: '#3a7a3a', d: '#2f6a30' });

  const T_TREE = buildSprite([
    'gggggLLLLLLggggg',
    'ggggLLLLLLLLgggg',
    'gggLLlLLLLlLLggg',
    'ggLLLLLLlLLLLLgg',
    'ggLlLLLLLLLLlLgg',
    'ggLLLLlLLLLLLLgg',
    'ggLLLLLLLLlLLLgg',
    'gggLLlLLLLLLLggg',
    'ggggLLLLlLLLgggg',
    'gggggLLLLLLggggg',
    'ggggggttttgggggg',
    'ggggggtttggggggg',
    'ggggggttttgggggg',
    'ggggggtttggggggg',
    'ggdggggggggggdgg',
    'gggggggggggggggg',
  ], { g: '#3a7a3a', d: '#2f6a30', L: '#1e5a26', l: '#2f7a34', t: '#5a3a20' });

  const T_PATH = buildSprite([
    'pppppppppppppppp',
    'ppppppdppppppppp',
    'pppppppppppdpppp',
    'ppdppppppppppppp',
    'pppppppppppppppp',
    'ppppppppdppppppp',
    'pppppppppppppppp',
    'pdpppppppppppdpp',
    'pppppppppppppppp',
    'ppppdppppppppppp',
    'ppppppppppdppppp',
    'pppppppppppppppp',
    'ppdppppppppppppp',
    'pppppppppdpppppp',
    'ppppppppppppppdp',
    'pppppppppppppppp',
  ], { p: '#b09a6a', d: '#9a865a' });

  const T_WATER = buildSprite([
    'wwwwwwwwwwwwwwww',
    'wwwWWwwwwwwwwwww',
    'wwwwwwwwwwWWwwww',
    'wwwwwwwwwwwwwwww',
    'wWWwwwwwwwwwwwww',
    'wwwwwwwWWwwwwwww',
    'wwwwwwwwwwwwwWWw',
    'wwwwwwwwwwwwwwww',
    'wwwWWwwwwwwwwwww',
    'wwwwwwwwwwWWwwww',
    'wwwwwwwwwwwwwwww',
    'wwWWwwwwwwwwwwww',
    'wwwwwwwwWWwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwWWw',
    'wwwwwwwwwwwwwwww',
  ], { w: '#2a5aa8', W: '#4a7ac8' });

  const T_ROCK = buildSprite([
    'rrrrrrrrrrrrrrrr',
    'rRRRRRrrRRRRRRrr',
    'rRRRRRrrRRRRRRrr',
    'rRRRRRrrRRRRRRrr',
    'rrrrrrrrrrrrrrrr',
    'rrRRRRRRrrRRRRRr',
    'rrRRRRRRrrRRRRRr',
    'rrRRRRRRrrRRRRRr',
    'rrrrrrrrrrrrrrrr',
    'rRRRRRrrRRRRRRrr',
    'rRRRRRrrRRRRRRrr',
    'rRRRRRrrRRRRRRrr',
    'rrrrrrrrrrrrrrrr',
    'rrRRRRRRrrRRRRRr',
    'rrRRRRRRrrRRRRRr',
    'rrrrrrrrrrrrrrrr',
  ], { r: '#4a4454', R: '#5c5668' });

  const T_ALTAR = buildSprite([
    'pppppppppppppppp',
    'ppssssssssssssss',
    'ppsAAAAAAAAAAAsp',
    'ppsAaaaaaaaaaAsp',
    'ppsAaAAAAAAAaAsp',
    'ppsAaAaaaaaAaAsp',
    'ppsAaAaAAAaAaAsp',
    'ppsAaAaArAaAaAsp',
    'ppsAaAaAAAaAaAsp',
    'ppsAaAaaaaaAaAsp',
    'ppsAaAAAAAAAaAsp',
    'ppsAaaaaaaaaaAsp',
    'ppsAAAAAAAAAAAsp',
    'ppssssssssssssss',
    'pppppppppppppppp',
    'pppppppppppppppp',
  ], { p: '#b09a6a', s: '#6a6274', A: '#8a2a3a', a: '#5a1a28', r: '#ffdc50' });

  window.SPRITES = {
    hero: [SWORDSMAN, KNIGHT, PALADIN],
    slime: SLIME, bat: BAT, goblin: GOBLIN, wolf: WOLF, boss: BOSS,
    tiles: { G: T_GRASS, T: T_TREE, P: T_PATH, W: T_WATER, R: T_ROCK, A: T_ALTAR },
  };
})();
