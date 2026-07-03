/* ============================================================
 * battle.js — 回合制战斗:流程与逻辑(绘制见 battle_ui.js)
 * ============================================================ */

(function () {
  'use strict';
  const { G, STATES, pollKey } = CORE;

  const B = {
    enemies: [], phase: 'command', menuIdx: 0, skillIdx: 0, targetIdx: 0,
    msgs: [], after: null, defending: false, charging: false,
    boss: false, mapMonster: null, popups: [], time: 0,

    start(types, opts) {
      opts = opts || {};
      this.enemies = types.map((t, i) => {
        const m = DATA.MONSTERS[t];
        return { key: t, name: m.name, sprite: m.sprite, boss: !!m.boss,
          maxHp: m.hp, hp: m.hp, atk: m.atk, def: m.def, spd: m.spd,
          exp: m.exp, potion: m.potion, stun: 0, idx: i };
      });
      this.boss = !!opts.boss;
      this.mapMonster = opts.mapMonster || null;
      this.menuIdx = 0; this.skillIdx = 0; this.targetIdx = 0;
      this.defending = false; this.charging = false;
      this.popups = []; this.msgs = []; this.after = null;
      G.state = 'battle';
      this.say(this.boss
        ? ['深渊魔王·格罗姆:「让我看看你的觉悟!」']
        : ['遭遇了 ' + this.enemies.map(e => e.name).join(' 和 ') + '!'],
        () => { this.phase = 'command'; });
    },

    say(list, after) { this.msgs = list.slice(); this.after = after; this.phase = 'msg'; },
    alive() { return this.enemies.filter(e => e.hp > 0); },
    pop(target, txt, color) {
      this.popups.push({ tgt: target, txt: String(txt), color: color || '#fff', t: 0.9 });
    },
  };
  window.Battle = B;

  /* ---------------- 伤害计算 ---------------- */
  function dmgCalc(atk, def, mult) {
    const crit = Math.random() < 0.1;
    let d = atk * mult * (0.85 + Math.random() * 0.3) - def * 0.5;
    if (crit) d *= 1.5;
    return { dmg: Math.max(1, Math.round(d)), crit };
  }

  /* ---------------- 玩家行动 ---------------- */
  function playerHit(enemy, mult, label) {
    const p = G.player;
    const r = dmgCalc(p.atk, enemy.def, mult);
    enemy.hp = Math.max(0, enemy.hp - r.dmg);
    B.pop(enemy, r.dmg, r.crit ? '#ffd75a' : '#fff');
    const lines = [label + (r.crit ? ' 会心一击!' : '') +
      ' 对' + enemy.name + '造成 ' + r.dmg + ' 点伤害!'];
    if (enemy.hp <= 0) lines.push('击败了 ' + enemy.name + '!');
    return lines;
  }

  function doAttack(enemy) {
    const p = G.player;
    p.mp = Math.min(p.maxMp, p.mp + 3);
    B.say(playerHit(enemy, 1.0, CORE.classOf(p).name + '发起攻击!'), afterPlayerAction);
  }

  function doSkill(skillKey, enemy) {
    const p = G.player, s = DATA.SKILLS[skillKey];
    p.mp -= s.mp;
    if (s.type === 'heal') {
      const amt = Math.round(p.maxHp * s.power);
      p.hp = Math.min(p.maxHp, p.hp + amt);
      B.pop({ isPlayer: true }, '+' + amt, '#6ae08a');
      B.say(['发动【' + s.name + '】,恢复 ' + amt + ' 点生命!'], afterPlayerAction);
      return;
    }
    const lines = playerHit(enemy, s.power, '发动【' + s.name + '】!');
    if (s.stun && enemy.hp > 0 && Math.random() < s.stun) {
      enemy.stun = 1;
      lines.push(enemy.name + ' 被震晕了!');
    }
    B.say(lines, afterPlayerAction);
  }

  function afterPlayerAction() {
    if (B.alive().length === 0) return win();
    enemyTurn(0);
  }

  /* ---------------- 敌方回合 ---------------- */
  function enemyTurn(i) {
    const list = B.alive();
    if (i >= list.length) {           // 回合结束
      B.defending = false;
      B.phase = 'command'; B.menuIdx = 0;
      return;
    }
    const e = list[i];
    const next = () => {
      if (G.player.hp <= 0) { G.state = 'gameover'; return; }
      enemyTurn(i + 1);
    };
    if (e.stun > 0) {
      e.stun--;
      B.say([e.name + ' 晕眩中,无法行动!'], next);
      return;
    }
    /* Boss AI:蓄力→重击 / 吐息 / 普攻 */
    let mult = 1.0, label = e.name + ' 发起攻击!';
    if (e.boss) {
      if (B.charging) {
        B.charging = false; mult = 2.4; label = '格罗姆释放【毁灭重击】!!';
      } else if (Math.random() < 0.2) {
        B.charging = true;
        B.say(['格罗姆周身涌起黑炎,开始蓄力……(下回合将是致命一击!)'], next);
        return;
      } else if (Math.random() < 0.3) {
        mult = 1.5; label = '格罗姆喷出【烈焰吐息】!';
      }
    }
    const p = G.player;
    const r = dmgCalc(e.atk, p.def, mult);
    let dmg = r.dmg;
    const lines = [label];
    if (B.defending) { dmg = Math.max(1, Math.round(dmg / 2)); lines.push('防御姿态使伤害减半!'); }
    p.hp = Math.max(0, p.hp - dmg);
    B.pop({ isPlayer: true }, dmg, '#ff6a6a');
    lines.push('你受到了 ' + dmg + ' 点伤害!' + (r.crit ? '(会心)' : ''));
    if (p.hp <= 0) lines.push('你倒下了……');
    B.say(lines, next);
  }

  /* ---------------- 胜利 / 晋升 / 收尾 ---------------- */
  function win() {
    const p = G.player;
    const exp = B.enemies.reduce((s, e) => s + e.exp, 0);
    p.kills += B.enemies.length;
    let drop = 0;
    B.enemies.forEach(e => { if (Math.random() < e.potion) drop++; });
    p.potions += drop;
    const lines = ['战斗胜利!'].concat(CORE.gainExp(p, exp));
    if (drop) lines.push('拾取了 ' + drop + ' 瓶治疗药水!');
    B.say(lines, () => checkPromote(() => exitBattle(true)));
  }

  function checkPromote(done) {
    const p = G.player;
    if (!CORE.canPromote(p)) return done();
    const c = CORE.classOf(p);
    const to = DATA.CLASS_TREE[p.stage + 1];
    G.openDialog(
      ['达到 Lv' + c.promoteLevel + '!' + c.name + ' 可以' + c.promoteType + '为【' + to.name + '】',
       '(' + to.tier + ':全属性大幅提升,习得新技能)', '是否立即' + c.promoteType + '?'],
      ['立即' + c.promoteType, '暂缓'],
      i => {
        if (i === 0) {
          G.flash = 0.8;
          B.say(CORE.promote(p), () => checkPromote(done));   // 连续晋升场景兜底
        } else done();
      });
  }

  function exitBattle(won) {
    if (B.boss && won) { World.bossAlive = false; G.state = 'victory'; return; }
    if (B.mapMonster) B.mapMonster.dead = won ? 18 : 5;
    G.state = 'map';
  }

  /* ---------------- 帧更新(按键 & 菜单) ---------------- */
  const MENU = ['攻击', '技能', '防御', '药水', '逃跑'];
  B.MENU = MENU;

  function offensiveConfirm(kind, skillKey) {
    const alive = B.alive();
    if (alive.length === 1) { execute(kind, skillKey, alive[0]); return; }
    B.pending = { kind, skillKey };
    B.targetIdx = 0; B.phase = 'target';
  }
  function execute(kind, skillKey, target) {
    B.phase = 'busy';
    if (kind === 'attack') doAttack(target);
    else doSkill(skillKey, target);
  }

  STATES.battle = {
    update(dt) {
      B.time += dt;
      B.popups.forEach(pp => pp.t -= dt);
      B.popups = B.popups.filter(pp => pp.t > 0);
      const k = pollKey();
      if (!k) return;
      const p = G.player;

      if (B.phase === 'msg') {
        if (k === 'ok' || k === 'cancel') {
          B.msgs.shift();
          if (B.msgs.length === 0) { const f = B.after; B.after = null; f && f(); }
        }
      } else if (B.phase === 'command') {
        /* 菜单为 2 列网格:上下移一行,左右移一列 */
        if (k === 'up') { if (B.menuIdx >= 2) B.menuIdx -= 2; }
        else if (k === 'down') { if (B.menuIdx + 2 < MENU.length) B.menuIdx += 2; }
        else if (k === 'left') { if (B.menuIdx % 2 === 1) B.menuIdx--; }
        else if (k === 'right') { if (B.menuIdx % 2 === 0 && B.menuIdx + 1 < MENU.length) B.menuIdx++; }
        else if (k === 'ok') {
          const cmd = MENU[B.menuIdx];
          if (cmd === '攻击') offensiveConfirm('attack');
          else if (cmd === '技能') { B.skillIdx = 0; B.phase = 'skill'; }
          else if (cmd === '防御') {
            B.defending = true; B.phase = 'busy';
            B.say(['你摆出了防御姿态。'], afterPlayerAction);
          } else if (cmd === '药水') {
            if (p.potions <= 0) { B.say(['没有药水了!'], () => B.phase = 'command'); return; }
            if (p.hp >= p.maxHp) { B.say(['生命值已满。'], () => B.phase = 'command'); return; }
            p.potions--;
            const amt = Math.round(p.maxHp * 0.5);
            p.hp = Math.min(p.maxHp, p.hp + amt);
            B.pop({ isPlayer: true }, '+' + amt, '#6ae08a');
            B.say(['喝下治疗药水,恢复 ' + amt + ' 点生命!'], afterPlayerAction);
          } else if (cmd === '逃跑') {
            if (B.boss) { B.say(['魔王的威压锁住了退路,无法逃跑!'], () => B.phase = 'command'); return; }
            if (Math.random() < 0.6) B.say(['成功逃离了战斗!'], () => exitBattle(false));
            else B.say(['逃跑失败!'], () => enemyTurn(0));
          }
        }
      } else if (B.phase === 'skill') {
        const skills = CORE.classOf(p).skills;
        if (k === 'up') B.skillIdx = (B.skillIdx + skills.length - 1) % skills.length;
        else if (k === 'down') B.skillIdx = (B.skillIdx + 1) % skills.length;
        else if (k === 'cancel') B.phase = 'command';
        else if (k === 'ok') {
          const key = skills[B.skillIdx], s = DATA.SKILLS[key];
          if (p.mp < s.mp) { B.say(['魔力不足!'], () => B.phase = 'skill'); return; }
          if (s.type === 'heal') execute('skill', key, null);
          else offensiveConfirm('skill', key);
        }
      } else if (B.phase === 'target') {
        const alive = B.alive();
        if (k === 'up' || k === 'left') B.targetIdx = (B.targetIdx + alive.length - 1) % alive.length;
        else if (k === 'down' || k === 'right') B.targetIdx = (B.targetIdx + 1) % alive.length;
        else if (k === 'cancel') B.phase = 'command';
        else if (k === 'ok') execute(B.pending.kind, B.pending.skillKey, alive[B.targetIdx]);
      }
    },
    draw() { BattleUI.draw(); },
  };
})();
