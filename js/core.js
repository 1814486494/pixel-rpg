/* ============================================================
 * core.js — 画布 / 输入 / 通用UI / 玩家数值 / 主循环状态机
 * ============================================================ */

(function () {
  'use strict';

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const TILE = 32;
  const W = canvas.width, H = canvas.height;

  /* ---------------- 输入 ---------------- */
  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyZ: 'ok', Enter: 'ok', Space: 'ok',
    KeyX: 'cancel', Escape: 'cancel', KeyC: 'potion',
  };
  const Input = { down: {}, queue: [] };
  addEventListener('keydown', e => {
    const k = KEYMAP[e.code];
    if (!k) return;
    e.preventDefault();
    if (!e.repeat) Input.queue.push(k);
    Input.down[k] = true;
  });
  addEventListener('keyup', e => {
    const k = KEYMAP[e.code];
    if (k) Input.down[k] = false;
  });
  /* 每帧取一次按键事件 */
  function pollKey() { return Input.queue.shift() || null; }

  /* ---------------- 通用绘制 ---------------- */
  function drawWindow(x, y, w, h, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.92 : alpha;
    ctx.fillStyle = '#101423';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
    ctx.strokeStyle = '#8a94c8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
    ctx.strokeStyle = '#3a4068';
    ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
  }
  function text(str, x, y, opt) {
    opt = opt || {};
    ctx.font = (opt.bold ? 'bold ' : '') + (opt.size || 15) + 'px "SimHei","Microsoft YaHei",sans-serif';
    ctx.textAlign = opt.align || 'left';
    ctx.textBaseline = 'top';
    if (opt.shadow !== false) {
      ctx.fillStyle = '#000';
      ctx.fillText(str, x + 1, y + 2);
    }
    ctx.fillStyle = opt.color || '#e8e8f0';
    ctx.fillText(str, x, y);
  }
  function bar(x, y, w, h, ratio, fg, bg) {
    ctx.fillStyle = bg || '#26203a';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fg;
    ctx.fillRect(x, y, Math.max(0, Math.round(w * Math.max(0, Math.min(1, ratio)))), h);
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + .5, y + .5, w - 1, h - 1);
  }
  function sprite(img, x, y, scale) {
    ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
  }

  /* ---------------- 玩家 ---------------- */
  function createPlayer() {
    const c = DATA.CLASS_TREE[0];
    return {
      stage: 0, level: 1, exp: 0,
      maxHp: c.base.hp, hp: c.base.hp,
      maxMp: c.base.mp, mp: c.base.mp,
      atk: c.base.atk, def: c.base.def, spd: c.base.spd,
      potions: 3, kills: 0,
      x: DATA.PLAYER_START.x, y: DATA.PLAYER_START.y,
      px: DATA.PLAYER_START.x * TILE, py: DATA.PLAYER_START.y * TILE,
      moving: false, tx: 0, ty: 0,
    };
  }
  function classOf(p) { return DATA.CLASS_TREE[p.stage]; }

  /* 获得经验:返回描述消息数组(含升级) */
  function gainExp(p, amount) {
    const msgs = ['获得了 ' + amount + ' 点经验!'];
    p.exp += amount;
    while (p.exp >= DATA.expToNext(p.level)) {
      p.exp -= DATA.expToNext(p.level);
      p.level++;
      const g = classOf(p).growth;
      p.maxHp += g.hp; p.maxMp += g.mp;
      p.atk += g.atk; p.def += g.def; p.spd += g.spd;
      p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * 0.4));
      p.mp = p.maxMp;
      msgs.push('等级提升!Lv' + p.level +
        '  生命+' + g.hp + ' 魔力+' + g.mp + ' 攻击+' + g.atk + ' 防御+' + g.def);
    }
    return msgs;
  }

  /* 是否满足晋升(转职/觉醒)条件 */
  function canPromote(p) {
    const c = classOf(p);
    return c.promoteLevel != null && p.level >= c.promoteLevel &&
      p.stage < DATA.CLASS_TREE.length - 1;
  }
  /* 执行晋升,返回消息数组 */
  function promote(p) {
    const from = classOf(p);
    p.stage++;
    const to = classOf(p);
    const b = to.promoteBonus;
    p.maxHp += b.hp; p.maxMp += b.mp;
    p.atk += b.atk; p.def += b.def; p.spd += b.spd;
    p.hp = p.maxHp; p.mp = p.maxMp;
    const newSkills = to.skills.filter(s => from.skills.indexOf(s) < 0)
      .map(s => DATA.SKILLS[s].name).join('、');
    return [
      '✦ ' + from.promoteType + '成功!' + from.name + ' → ' + to.name + ' ✦',
      '全属性大幅提升,生命魔力完全恢复!',
      '习得新技能:' + newSkills,
    ];
  }

  /* ---------------- 确认对话框(全局覆盖层) ---------------- */
  const G = {
    state: 'title', player: null, dialog: null, flash: 0,
    openDialog(lines, options, cb) {
      G.dialog = { lines, options, idx: 0, cb };
    },
  };

  function updateDialog() {
    const k = pollKey();
    if (!k) return;
    const d = G.dialog;
    if (k === 'left' || k === 'up') d.idx = (d.idx + d.options.length - 1) % d.options.length;
    else if (k === 'right' || k === 'down') d.idx = (d.idx + 1) % d.options.length;
    else if (k === 'ok') { G.dialog = null; d.cb(d.idx); }
    else if (k === 'cancel') { G.dialog = null; d.cb(d.options.length - 1); }
  }
  function drawDialog() {
    const d = G.dialog;
    const w = 460, lh = 24;
    const h = 40 + d.lines.length * lh + 36;
    const x = (W - w) / 2, y = (H - h) / 2 - 20;
    drawWindow(x, y, w, h);
    d.lines.forEach((ln, i) => text(ln, W / 2, y + 22 + i * lh, { align: 'center', size: 16 }));
    const oy = y + h - 34;
    d.options.forEach((op, i) => {
      const ox = W / 2 + (i - (d.options.length - 1) / 2) * 120;
      if (i === d.idx) {
        text('▶', ox - 38, oy, { color: '#ffd75a' });
        text(op, ox, oy, { align: 'center', color: '#ffd75a', bold: true });
      } else {
        text(op, ox, oy, { align: 'center', color: '#9a94b8' });
      }
    });
  }

  /* ---------------- 主循环 ---------------- */
  const STATES = {};   // 各文件注册:{update(dt), draw()}
  let last = 0;
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const st = STATES[G.state];
    if (st) {
      if (G.dialog) updateDialog(); else st.update(dt);
      st.draw();
      if (G.dialog) drawDialog();
      if (G.flash > 0) {
        G.flash -= dt;
        ctx.fillStyle = 'rgba(255,250,220,' + Math.min(1, G.flash * 2.5) + ')';
        ctx.fillRect(0, 0, W, H);
      }
    }
    Input.queue.length = Math.min(Input.queue.length, 4);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(t => { last = t; frame(t); });

  window.CORE = {
    ctx, W, H, TILE, G, STATES, Input, pollKey,
    drawWindow, text, bar, sprite,
    createPlayer, classOf, gainExp, canPromote, promote,
  };
})();
