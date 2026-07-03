/* ============================================================
 * data.js — 职业树 / 技能 / 怪物 / 经验曲线 / 地图数据
 * ============================================================ */

(function () {
  'use strict';

  /* ---------------- 技能表 ----------------
   * type: 'phys' 物理倍率攻击 | 'heal' 治疗
   * power: 攻击倍率 或 治疗比例(占最大HP)
   * stun: 概率使目标眩晕 1 回合
   */
  const SKILLS = {
    powerSlash: { name: '重斩',   mp: 5,  type: 'phys', power: 1.6, desc: '蓄力猛砍,160%攻击力' },
    shieldBash: { name: '盾击',   mp: 8,  type: 'phys', power: 1.3, stun: 0.5, desc: '130%攻击,50%眩晕1回合' },
    crossCut:   { name: '十字斩', mp: 12, type: 'phys', power: 2.2, desc: '交叉斩击,220%攻击力' },
    holySlash:  { name: '圣光斩', mp: 16, type: 'phys', power: 3.2, desc: '觉醒奥义,320%神圣伤害' },
    holyHeal:   { name: '圣疗',   mp: 10, type: 'heal', power: 0.5, desc: '恢复自身50%最大生命' },
  };

  /* ---------------- 职业树(第一版仅实现剑士线) ----------------
   * 剑士 --Lv5转职--> 骑士 --Lv8觉醒--> 圣骑士
   * growth: 每级成长;promoteBonus: 晋升时一次性加成
   */
  const CLASS_TREE = [
    {
      id: 'swordsman', name: '剑士', tier: '基础职业',
      base:   { hp: 60, mp: 20, atk: 12, def: 6, spd: 8 },
      growth: { hp: 10, mp: 4,  atk: 3,  def: 2, spd: 1 },
      skills: ['powerSlash'],
      promoteLevel: 5, promoteType: '转职',
    },
    {
      id: 'knight', name: '骑士', tier: '转职·一阶',
      promoteBonus: { hp: 40, mp: 15, atk: 8, def: 8, spd: 2 },
      growth: { hp: 14, mp: 5, atk: 4, def: 3, spd: 1 },
      skills: ['powerSlash', 'shieldBash', 'crossCut'],
      promoteLevel: 8, promoteType: '觉醒',
    },
    {
      id: 'paladin', name: '圣骑士', tier: '觉醒·最终',
      promoteBonus: { hp: 80, mp: 30, atk: 15, def: 12, spd: 3 },
      growth: { hp: 18, mp: 7, atk: 6, def: 4, spd: 2 },
      skills: ['powerSlash', 'shieldBash', 'crossCut', 'holySlash', 'holyHeal'],
      promoteLevel: null,
    },
  ];

  /* 职业选择界面展示(仅剑士线开放) */
  const CLASS_CHOICES = [
    { name: '剑士', open: true,  desc: '攻守兼备的近战职业|转职:骑士 → 觉醒:圣骑士' },
    { name: '法师', open: false, desc: '掌控元素的施法者|(下个版本开放)' },
    { name: '游侠', open: false, desc: '来去如风的弓手|(下个版本开放)' },
  ];

  /* ---------------- 经验曲线 ---------------- */
  function expToNext(level) { return 18 + (level - 1) * 14; }

  /* ---------------- 怪物图鉴 ---------------- */
  const MONSTERS = {
    slime:  { name: '史莱姆', sprite: 'slime',  hp: 28,  atk: 8,  def: 2,  spd: 4,  exp: 10, potion: 0.35 },
    bat:    { name: '洞穴蝙蝠', sprite: 'bat',  hp: 24,  atk: 11, def: 1,  spd: 12, exp: 13, potion: 0.25 },
    goblin: { name: '哥布林', sprite: 'goblin', hp: 42,  atk: 13, def: 4,  spd: 7,  exp: 18, potion: 0.4 },
    wolf:   { name: '暗影恶狼', sprite: 'wolf', hp: 60,  atk: 17, def: 5,  spd: 14, exp: 28, potion: 0.45 },
    boss:   {
      name: '深渊魔王·格罗姆', sprite: 'boss', boss: true,
      hp: 480, atk: 26, def: 10, spd: 9, exp: 300, potion: 1,
    },
  };

  /* 遭遇组:踩到某类怪时实际进入战斗的敌人组合(随机挑一组) */
  const ENCOUNTERS = {
    slime:  [['slime'], ['slime', 'slime']],
    bat:    [['bat'], ['bat', 'bat']],
    goblin: [['goblin'], ['goblin', 'slime']],
    wolf:   [['wolf'], ['wolf', 'bat']],
    boss:   [['boss']],
  };

  /* ---------------- 第一关地图 20 x 15 ----------------
   * G 草地 | P 道路 | T 树 | W 水 | R 岩壁 | A 魔王祭坛(Boss 站位)
   * 可通行:G P A
   */
  const MAP_ROWS = [
    'RRRRRRRRRRRRRRRRRRRR',
    'RGGTTGGGPAAPGGGTTGGR',
    'RGTTGGGGPPPPGGGGTTGR',
    'RGGGGWWGGPPGGWWGGGGR',
    'RGGGWWWGGPPGGWWWGGGR',
    'RGGGGWGGGPPGGGWGGGGR',
    'RTGGGGGGGPPGGGGGGGTR',
    'RTTGGGGGGPPGGGGGGTTR',
    'RGGGGTTGGPPGGTTGGGGR',
    'RGGGGTGGGPPGGGTGGGGR',
    'RGGGGGGGGPPGGGGGGGGR',
    'RGGTTGGGGPPGGGGTTGGR',
    'RGGTTGGGGPPGGGGTTGGR',
    'RGGGGGGGGPPGGGGGGGGR',
    'RRRRRRRRRRRRRRRRRRRR',
  ];

  /* 地图上的游荡怪(打倒后 18 秒重生,可反复练级) */
  const MAP_SPAWNS = [
    { type: 'slime',  x: 5,  y: 12 },
    { type: 'slime',  x: 14, y: 12 },
    { type: 'slime',  x: 7,  y: 10 },
    { type: 'bat',    x: 3,  y: 8 },
    { type: 'bat',    x: 16, y: 8 },
    { type: 'goblin', x: 5,  y: 2 },
    { type: 'goblin', x: 14, y: 2 },
    { type: 'wolf',   x: 12, y: 6 },
  ];

  /* Boss 常驻站位(祭坛) */
  const BOSS_POS = { x: 10, y: 1 };
  const PLAYER_START = { x: 9, y: 13 };

  window.DATA = {
    SKILLS, CLASS_TREE, CLASS_CHOICES, expToNext,
    MONSTERS, ENCOUNTERS, MAP_ROWS, MAP_SPAWNS, BOSS_POS, PLAYER_START,
  };
})();
