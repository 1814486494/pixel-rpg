/* ============================================================
 * battle_ui.js — 战斗画面绘制
 * ============================================================ */

(function () {
  'use strict';
  const { ctx, W, H, G, drawWindow, text, bar, sprite } = CORE;

  /* 敌人站位(屏幕左侧) */
  function enemyPos(i, total, e) {
    const scale = e.boss ? 7 : 4;
    const size = (e.boss ? 24 : 16) * scale;
    const cx = e.boss ? 170 : 150 + (i % 2) * 60;
    const cy = e.boss ? 190 : 150 + i * 110;
    return { x: cx - size / 2, y: cy - size / 2, size, scale };
  }
  const HERO = { x: 470, y: 240, scale: 5 };

  function draw() {
    const B = Battle, p = G.player;

    /* 背景:昏暗荒野 */
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, B.boss ? '#2a1020' : '#1a2030');
    grad.addColorStop(1, B.boss ? '#120610' : '#0e1420');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = B.boss ? '#3a1626' : '#22303a';
    ctx.fillRect(0, 330, W, 40);

    /* 敌人 */
    const alive = B.alive();
    B.enemies.forEach((e, i) => {
      if (e.hp <= 0) return;
      const pos = enemyPos(i, B.enemies.length, e);
      const bob = Math.sin(B.time * 2.5 + i) * 3;
      if (B.charging && e.boss) {
        ctx.fillStyle = 'rgba(255,80,40,' + (0.25 + Math.sin(B.time * 10) * 0.15) + ')';
        ctx.beginPath();
        ctx.arc(pos.x + pos.size / 2, pos.y + pos.size / 2, pos.size * 0.7, 0, 7);
        ctx.fill();
      }
      sprite(SPRITES[e.sprite], pos.x, pos.y + bob, pos.scale);
      /* 名牌与血条 */
      const bx = pos.x + pos.size / 2;
      text(e.name, bx, pos.y - 34, { align: 'center', size: 13, color: e.boss ? '#ff8a6a' : '#e8e8f0' });
      bar(bx - 45, pos.y - 16, 90, 8, e.hp / e.maxHp, e.boss ? '#e05a3a' : '#4ac86a');
      if (e.stun > 0) text('晕', bx + 52, pos.y - 20, { size: 14, color: '#ffd75a' });
      /* 目标选择光标 */
      if (B.phase === 'target' && alive[B.targetIdx] === e) {
        const t = pos.y - 52 + Math.sin(B.time * 8) * 3;
        text('▼', bx, t, { align: 'center', size: 18, color: '#ffd75a' });
      }
    });

    /* 主角(右侧,面向左) */
    ctx.save();
    ctx.translate(HERO.x + 8 * HERO.scale, 0);
    ctx.scale(-1, 1);
    sprite(SPRITES.hero[p.stage], -8 * HERO.scale, HERO.y, HERO.scale);
    ctx.restore();

    /* 伤害飘字 */
    B.popups.forEach(pp => {
      let x, y;
      if (pp.tgt.isPlayer) { x = HERO.x + 40; y = HERO.y - 10; }
      else {
        const i = B.enemies.indexOf(pp.tgt);
        const pos = enemyPos(i, B.enemies.length, pp.tgt);
        x = pos.x + pos.size / 2; y = pos.y;
      }
      const rise = (0.9 - pp.t) * 40;
      text(pp.txt, x, y - rise, { align: 'center', size: 20, bold: true, color: pp.color });
    });

    /* 底部:状态面板 + 指令菜单 / 消息窗 */
    drawStatus(p);
    if (B.phase === 'msg') drawMsg(B);
    else if (B.phase === 'command') drawMenu(B);
    else if (B.phase === 'skill') drawSkills(B, p);
    else if (B.phase === 'target') drawMsgText('选择目标…(方向键切换,Z 确认,X 返回)');
  }

  function drawStatus(p) {
    const c = CORE.classOf(p);
    drawWindow(410, 380, 222, 92);
    text(c.name + ' Lv' + p.level, 426, 392, { size: 15, bold: true, color: '#ffd75a' });
    text('药水x' + p.potions, 560, 394, { size: 12, color: '#8ac87a' });
    text('HP', 426, 418, { size: 12 });
    bar(452, 420, 120, 10, p.hp / p.maxHp, '#4ac86a');
    text(p.hp + '/' + p.maxHp, 578, 417, { size: 11 });
    text('MP', 426, 440, { size: 12 });
    bar(452, 442, 120, 10, p.mp / p.maxMp, '#4a8ac8');
    text(p.mp + '/' + p.maxMp, 578, 439, { size: 11 });
  }

  function drawMenu(B) {
    drawWindow(8, 380, 150, 92);
    B.MENU.forEach((m, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 26 + col * 70, y = 394 + row * 24;
      const sel = i === B.menuIdx;
      if (sel) text('▶', x - 16, y, { size: 13, color: '#ffd75a' });
      text(m, x, y, { size: 14, color: sel ? '#ffd75a' : '#c8c4d8', bold: sel });
    });
  }

  function drawSkills(B, p) {
    const skills = CORE.classOf(p).skills;
    const h = 24 + skills.length * 24 + 30;
    drawWindow(8, 470 - h, 396, h);
    skills.forEach((key, i) => {
      const s = DATA.SKILLS[key];
      const y = 482 - h + i * 24;
      const sel = i === B.skillIdx;
      const enough = p.mp >= s.mp;
      if (sel) text('▶', 20, y, { size: 13, color: '#ffd75a' });
      text(s.name, 38, y, { size: 14, bold: sel, color: enough ? (sel ? '#ffd75a' : '#e8e8f0') : '#665f78' });
      text('MP' + s.mp, 120, y + 1, { size: 12, color: enough ? '#4a8ac8' : '#665f78' });
      if (sel) text(s.desc, 170, y + 1, { size: 12, color: '#9a94b8' });
    });
    text('Z 使用   X 返回', 300, 482 - h - 18, { size: 11, color: '#9a94b8' });
  }

  function drawMsg(B) {
    drawMsgText(B.msgs[0] || '');
    if (Math.sin(B.time * 6) > 0)
      text('▼', 390, 452, { size: 12, color: '#ffd75a' });
  }
  function drawMsgText(str) {
    drawWindow(8, 380, 396, 92);
    text(str, 26, 404, { size: 15 });
  }

  window.BattleUI = { draw };
})();
