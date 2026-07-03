/* ============================================================
 * world.js — 标题 / 职业选择 / 地图探索 / 结局画面
 * ============================================================ */

(function () {
  'use strict';
  const { ctx, W, H, TILE, G, STATES, Input, pollKey,
    drawWindow, text, bar, sprite, createPlayer, classOf } = CORE;

  /* ================= 标题画面 ================= */
  let blink = 0;
  STATES.title = {
    update(dt) {
      blink += dt;
      if (pollKey() === 'ok') { G.state = 'classSelect'; }
    },
    draw() {
      ctx.fillStyle = '#14121f';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = i % 3 ? '#2a2445' : '#3a3560';
        ctx.fillRect((i * 97) % W, (i * 53) % (H / 2), 2, 2);
      }
      sprite(SPRITES.boss, W / 2 - 84, 96, 3);
      ctx.fillStyle = 'rgba(20,18,31,0.55)';
      ctx.fillRect(0, 0, W, H);
      text('像 素 勇 者', W / 2, 120, { align: 'center', size: 46, bold: true, color: '#ffd75a' });
      text('— 第一章 · 深渊之门 —', W / 2, 180, { align: 'center', size: 18, color: '#b8b2d8' });
      sprite(SPRITES.hero[0], W / 2 - 24, 250, 3);
      if (blink % 1 < 0.65)
        text('按 Z / Enter 开始冒险', W / 2, 340, { align: 'center', size: 16 });
      text('回合制像素RPG · v1.0', W / 2, 440, { align: 'center', size: 12, color: '#665f88' });
    },
  };

  /* ================= 职业选择 ================= */
  let clsIdx = 0;
  STATES.classSelect = {
    update() {
      const k = pollKey();
      if (!k) return;
      if (k === 'up') clsIdx = (clsIdx + 2) % 3;
      else if (k === 'down') clsIdx = (clsIdx + 1) % 3;
      else if (k === 'cancel') G.state = 'title';
      else if (k === 'ok') {
        const c = DATA.CLASS_CHOICES[clsIdx];
        if (!c.open) return;
        G.player = createPlayer();
        World.reset();
        G.openDialog(
          ['你选择了【剑士】之路。', '成长路线:剑士 →(Lv5转职)骑士 →(Lv8觉醒)圣骑士',
           '击败地图深处的守关魔王,通过第一关!'],
          ['出发!'],
          () => { G.state = 'map'; });
      }
    },
    draw() {
      ctx.fillStyle = '#14121f';
      ctx.fillRect(0, 0, W, H);
      text('选择你的职业', W / 2, 36, { align: 'center', size: 28, bold: true, color: '#ffd75a' });
      DATA.CLASS_CHOICES.forEach((c, i) => {
        const y = 100 + i * 110;
        drawWindow(90, y, 460, 96, i === clsIdx ? 0.98 : 0.6);
        const col = c.open ? '#e8e8f0' : '#666078';
        if (i === clsIdx) text('▶', 106, y + 36, { color: '#ffd75a', size: 20 });
        if (i === 0) sprite(SPRITES.hero[0], 136, y + 20, 3.4);
        else {
          ctx.globalAlpha = 0.35;
          sprite(i === 1 ? SPRITES.bat : SPRITES.goblin, 136, y + 20, 3.4);
          ctx.globalAlpha = 1;
        }
        text(c.name + (c.open ? '' : '  [未开放]'), 210, y + 18,
          { size: 20, bold: true, color: c.open ? '#ffd75a' : '#666078' });
        const parts = c.desc.split('|');
        text(parts[0], 210, y + 46, { size: 14, color: col });
        text(parts[1] || '', 210, y + 66, { size: 13, color: c.open ? '#8ac87a' : '#565068' });
      });
      text('↑↓ 选择   Z 确认   X 返回', W / 2, 452, { align: 'center', size: 13, color: '#9a94b8' });
    },
  };

  /* ================= 地图探索 ================= */
  const MAP = DATA.MAP_ROWS.map(r => r.split(''));
  const WALKABLE = { G: 1, P: 1, A: 1 };
  const SPEED = 140;         // 像素/秒
  const RESPAWN = 18;        // 怪物重生秒数

  const World = {
    monsters: [], bossAlive: true, time: 0,
    reset() {
      this.bossAlive = true;
      this.time = 0;
      this.monsters = DATA.MAP_SPAWNS.map((s, i) => ({
        id: i, type: s.type, home: { x: s.x, y: s.y },
        x: s.x, y: s.y, px: s.x * TILE, py: s.y * TILE,
        moving: false, tx: 0, ty: 0, timer: Math.random() * 1.5,
        dead: 0,   // >0 表示重生倒计时
      }));
    },
  };
  window.World = World;

  function walkable(x, y) {
    return y >= 0 && y < MAP.length && x >= 0 && x < MAP[0].length && WALKABLE[MAP[y][x]];
  }
  function occupied(x, y, self) {
    if (World.bossAlive && x === DATA.BOSS_POS.x && y === DATA.BOSS_POS.y) return true;
    return World.monsters.some(m => m !== self && !m.dead &&
      ((m.x === x && m.y === y) || (m.moving && m.tx === x && m.ty === y)));
  }
  function monsterAt(x, y) {
    return World.monsters.find(m => !m.dead &&
      ((m.x === x && m.y === y) || (m.moving && m.tx === x && m.ty === y)));
  }
  function startEncounter(m) {
    const groups = DATA.ENCOUNTERS[m.type];
    Battle.start(groups[Math.floor(Math.random() * groups.length)], { mapMonster: m });
  }

  function stepEntity(e, dt) {
    if (!e.moving) return;
    const gx = e.tx * TILE, gy = e.ty * TILE;
    const d = SPEED * dt * (e === G.player ? 1 : 0.55);
    e.px += Math.sign(gx - e.px) * Math.min(d, Math.abs(gx - e.px));
    e.py += Math.sign(gy - e.py) * Math.min(d, Math.abs(gy - e.py));
    if (e.px === gx && e.py === gy) { e.x = e.tx; e.y = e.ty; e.moving = false; }
  }

  STATES.map = {
    update(dt) {
      const p = G.player;
      World.time += dt;

      /* 按键事件 */
      const k = pollKey();
      if (k === 'potion') {
        if (p.potions > 0 && p.hp < p.maxHp) {
          p.potions--;
          p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.5));
        }
      }

      /* 玩家移动(按住方向键) */
      if (!p.moving) {
        let dx = 0, dy = 0;
        if (Input.down.up) dy = -1; else if (Input.down.down) dy = 1;
        else if (Input.down.left) dx = -1; else if (Input.down.right) dx = 1;
        if (dx || dy) {
          const nx = p.x + dx, ny = p.y + dy;
          /* 撞上 Boss → 挑战确认 */
          if (World.bossAlive && Math.abs(nx - DATA.BOSS_POS.x) <= 1 && ny === DATA.BOSS_POS.y) {
            G.openDialog(
              ['深渊魔王·格罗姆:「渺小的人类,也敢踏入我的祭坛?」',
               '(守关Boss,推荐等级 Lv8 觉醒后挑战)', '要开战吗?'],
              ['开战!', '撤退'],
              i => { if (i === 0) Battle.start(['boss'], { boss: true }); });
          } else {
            const m = monsterAt(nx, ny);
            if (m) { startEncounter(m); return; }      // 撞上怪物 → 开战
            if (walkable(nx, ny) && !occupied(nx, ny, p)) {
              p.tx = nx; p.ty = ny; p.moving = true;
            }
          }
        }
      }
      stepEntity(p, dt);

      /* 怪物游荡与重生 */
      World.monsters.forEach(m => {
        if (G.state !== 'map') return;   // 本帧已进入战斗
        if (m.dead > 0) {
          m.dead -= dt;
          if (m.dead <= 0) {
            m.dead = 0; m.x = m.home.x; m.y = m.home.y;
            m.px = m.x * TILE; m.py = m.y * TILE; m.moving = false;
          }
          return;
        }
        m.timer -= dt;
        if (!m.moving && m.timer <= 0) {
          m.timer = 0.7 + Math.random() * 1.2;
          /* 玩家就在身边 → 60% 概率主动扑击开战 */
          if (Math.abs(m.x - p.x) + Math.abs(m.y - p.y) === 1 && !p.moving) {
            if (Math.random() < 0.6) { startEncounter(m); return; }
          }
          const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0]][Math.floor(Math.random() * 4)];
          const nx = m.x + dirs[0], ny = m.y + dirs[1];
          if (walkable(nx, ny) && !occupied(nx, ny, m) &&
              Math.abs(nx - m.home.x) <= 2 && Math.abs(ny - m.home.y) <= 2 &&
              !(nx === p.x && ny === p.y)) {
            m.tx = nx; m.ty = ny; m.moving = true;
          }
        }
        stepEntity(m, dt);
      });
    },

    draw() {
      /* 瓦片 */
      for (let y = 0; y < MAP.length; y++)
        for (let x = 0; x < MAP[0].length; x++) {
          const t = MAP[y][x];
          sprite(SPRITES.tiles[WALKABLE[t] || t === 'W' || t === 'R' || t === 'T' ? t : 'G'] ||
            SPRITES.tiles.G, x * TILE, y * TILE, 2);
        }
      /* Boss */
      if (World.bossAlive) {
        const b = DATA.BOSS_POS;
        const bob = Math.sin(World.time * 3) * 2;
        sprite(SPRITES.boss, b.x * TILE - 8, b.y * TILE - 16 + bob, 2);
      }
      /* 怪物 */
      World.monsters.forEach(m => {
        if (m.dead) return;
        sprite(SPRITES[DATA.MONSTERS[m.type].sprite], m.px, m.py, 2);
      });
      /* 玩家 */
      const p = G.player;
      sprite(SPRITES.hero[p.stage], p.px, p.py, 2);

      drawHud();
    },
  };

  function drawHud() {
    const p = G.player;
    const c = classOf(p);
    drawWindow(8, 8, 240, 92, 0.85);
    text(c.name + '  Lv' + p.level, 20, 16, { size: 15, bold: true, color: '#ffd75a' });
    text('药水 x' + p.potions + ' (C使用)', 150, 18, { size: 12, color: '#8ac87a' });
    text('HP', 20, 40, { size: 12 });
    bar(46, 42, 130, 10, p.hp / p.maxHp, '#4ac86a');
    text(p.hp + '/' + p.maxHp, 182, 40, { size: 11 });
    text('MP', 20, 56, { size: 12 });
    bar(46, 58, 130, 10, p.mp / p.maxMp, '#4a8ac8');
    text(p.mp + '/' + p.maxMp, 182, 56, { size: 11 });
    text('EXP', 20, 72, { size: 12 });
    bar(46, 74, 130, 10, p.exp / DATA.expToNext(p.level), '#c8b44a');
    if (World.bossAlive)
      text('目标:击败北方祭坛的深渊魔王', W - 12, 12, { align: 'right', size: 13, color: '#f0a0a0' });
  }

  /* ================= 战败 / 通关 ================= */
  STATES.gameover = {
    update() {
      if (pollKey() === 'ok') {
        const p = G.player;
        p.hp = p.maxHp; p.mp = p.maxMp;
        p.x = DATA.PLAYER_START.x; p.y = DATA.PLAYER_START.y;
        p.px = p.x * TILE; p.py = p.y * TILE; p.moving = false;
        World.monsters.forEach(m => { if (!m.dead) m.dead = 3; });
        G.state = 'map';
      }
    },
    draw() {
      ctx.fillStyle = '#180a10';
      ctx.fillRect(0, 0, W, H);
      text('你 被 击 败 了 …', W / 2, 170, { align: 'center', size: 34, bold: true, color: '#c84a4a' });
      text('女神的祝福将你送回了村口(等级与物品保留)', W / 2, 240, { align: 'center', size: 15, color: '#b8b2d8' });
      text('按 Z 继续冒险', W / 2, 300, { align: 'center', size: 16 });
    },
  };

  STATES.victory = {
    update() {
      if (pollKey() === 'ok') location.reload();
    },
    draw() {
      const p = G.player;
      ctx.fillStyle = '#1a1626';
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = i % 2 ? '#ffd75a' : '#f0ecff';
        const t = World.time * 40 + i * 137;
        ctx.fillRect((i * 211) % W, (t % (H + 40)) - 20, 2, 6);
      }
      World.time += 1 / 60;
      text('第 一 关 通 关 !', W / 2, 100, { align: 'center', size: 40, bold: true, color: '#ffd75a' });
      sprite(SPRITES.hero[p.stage], W / 2 - 32, 170, 4);
      text('深渊魔王·格罗姆已被讨伐,村庄恢复了和平。', W / 2, 260, { align: 'center', size: 16 });
      const c = classOf(p);
      text('最终职业:' + c.name + '(' + c.tier + ')   等级:Lv' + p.level +
        '   击败怪物:' + p.kills, W / 2, 300, { align: 'center', size: 14, color: '#b8b2d8' });
      text('—— 第二章 · 敬请期待 ——', W / 2, 350, { align: 'center', size: 14, color: '#8a84a8' });
      text('按 Z 返回标题', W / 2, 420, { align: 'center', size: 14 });
    },
  };
})();
