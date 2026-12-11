/*!
 * 欢乐斗地主（单机离线版）
 * ---------------------------------------------------------------
 * 纯前端实现：牌型判定、叫地主流程、电脑 AI、出牌状态机、页面渲染
 * 全部位于本文件中，不依赖任何第三方库、外部字体或网络请求。
 * 通过普通 <script src="game.js"> 加载，不使用 ES Module，
 * 因此在 file:// 直接打开或被 iframe 嵌入时都能正常运行。
 */
(function () {
  'use strict';

  /* ==========================================================
   * 一、常量与牌面数据
   * ========================================================== */

  // 四种花色（key 用于排序，symbol 用于显示）
  var SUITS = [
    { key: 'S', symbol: '♠', red: false },
    { key: 'H', symbol: '♥', red: true },
    { key: 'D', symbol: '♦', red: true },
    { key: 'C', symbol: '♣', red: false }
  ];

  // 点数取值：3..15 依次表示 3 4 5 6 7 8 9 10 J Q K A 2；16 = 小王；17 = 大王
  var SMALL_JOKER = 16;
  var BIG_JOKER = 17;
  var RANK_TEXT = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

  // 三个座位：0 = 玩家，1 = 电脑甲，2 = 电脑乙；出牌顺序 0 → 1 → 2 → 0
  var SEAT_NAMES = ['你', '电脑甲', '电脑乙'];
  var SEAT_AVATARS = ['🙋', '🤖', '🐱'];

  // 牌型的中文名称
  var TYPE_TEXT = {
    single: '单张',
    pair: '对子',
    triple: '三张',
    triple_one: '三带一',
    triple_pair: '三带二',
    straight: '顺子',
    straight_pair: '连对',
    plane: '飞机',
    plane_single: '飞机带单',
    plane_pair: '飞机带对',
    four_two: '四带二',
    bomb: '炸弹',
    rocket: '王炸'
  };

  /* ==========================================================
   * 二、牌堆与通用工具
   * ========================================================== */

  /** 构造一副完整的 54 张牌（大小王 + 四种花色 × 13 点数） */
  function createDeck() {
    var deck = [];
    var id = 0;
    for (var s = 0; s < SUITS.length; s++) {
      for (var v = 3; v <= 15; v++) {
        deck.push({
          id: id++,
          value: v,
          suit: SUITS[s].key,
          symbol: SUITS[s].symbol,
          red: SUITS[s].red
        });
      }
    }
    deck.push({ id: id++, value: SMALL_JOKER, suit: 'BJ', symbol: '🃏', red: false });
    deck.push({ id: id++, value: BIG_JOKER, suit: 'RJ', symbol: '🃏', red: true });
    return deck;
  }

  /** Fisher-Yates 原地洗牌 */
  function shuffle(deck) {
    for (var i = deck.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  /** 按点数从小到大排序（同点数按 id 稳定排序，即花色固定顺序） */
  function sortCards(cards) {
    cards.sort(function (a, b) {
      return a.value - b.value || a.id - b.id;
    });
    return cards;
  }

  /** 统计各点数的张数，返回 Map<number, number> */
  function countByValue(cards) {
    var map = new Map();
    for (var i = 0; i < cards.length; i++) {
      map.set(cards[i].value, (map.get(cards[i].value) || 0) + 1);
    }
    return map;
  }

  /**
   * 取出指定点数的若干张牌
   * @param {Array} cards 牌堆
   * @param {number} value 点数
   * @param {number} count 需要的张数
   * @param {Set} [used] 已被占用的牌 id 集合（可选）
   */
  function pickCards(cards, value, count, used) {
    var out = [];
    for (var i = 0; i < cards.length && out.length < count; i++) {
      var c = cards[i];
      if (c.value !== value) continue;
      if (used && used.has(c.id)) continue;
      out.push(c);
    }
    return out;
  }

  /** 把递增的点数数组切分成若干「连续段」 */
  function consecutiveRuns(values) {
    var runs = [];
    var cur = [];
    for (var i = 0; i < values.length; i++) {
      if (cur.length === 0 || values[i] === cur[cur.length - 1] + 1) {
        cur.push(values[i]);
      } else {
        runs.push(cur);
        cur = [values[i]];
      }
    }
    if (cur.length) runs.push(cur);
    return runs;
  }

  /** 牌型 → 中文名称 */
  function typeText(type) {
    return TYPE_TEXT[type] || '未知牌型';
  }

  /** 卡牌点数 → 展示文本（大小王单独用文字） */
  function rankText(card) {
    if (card.value === SMALL_JOKER) return '小王';
    if (card.value === BIG_JOKER) return '大王';
    if (card.value === 15) return '2';
    if (card.value >= 11 && card.value <= 14) return RANK_TEXT[card.value];
    return String(card.value);
  }

  /* ==========================================================
   * 三、牌型判定（纯函数，便于自查与测试）
   * ========================================================== */

  /**
   * 判断一组牌的牌型
   * @param {Array} cards 牌的数组（元素需带 value 字段）
   * @returns {{type:string, len:number, value:number}|null} 合法牌型，否则 null
   *   type  牌型标识
   *   len   牌的张数
   *   value 比较用的关键点数（顺子/连对/飞机取最大点数，炸弹取炸弹点数……）
   */
  function judge(cards) {
    if (!cards || !cards.length) return null;

    var n = cards.length;
    var counts = new Map();
    for (var i = 0; i < n; i++) {
      counts.set(cards[i].value, (counts.get(cards[i].value) || 0) + 1);
    }
    var entries = [];
    counts.forEach(function (c, v) { entries.push([v, c]); });
    entries.sort(function (a, b) { return a[0] - b[0]; });

    var distinct = entries.length;
    var maxRank = entries[entries.length - 1][0];
    var sumCount = function (list) {
      return list.reduce(function (s, e) { return s + e[1]; }, 0);
    };

    // 王炸：大王 + 小王
    if (n === 2 && counts.get(SMALL_JOKER) === 1 && counts.get(BIG_JOKER) === 1) {
      return { type: 'rocket', len: 2, value: BIG_JOKER };
    }
    // 炸弹：四张同点数
    if (n === 4 && distinct === 1 && entries[0][1] === 4) {
      return { type: 'bomb', len: 4, value: entries[0][0] };
    }
    // 单张
    if (n === 1) return { type: 'single', len: 1, value: cards[0].value };
    // 对子
    if (n === 2 && distinct === 1 && entries[0][1] === 2) {
      return { type: 'pair', len: 2, value: entries[0][0] };
    }
    // 三张
    if (n === 3 && distinct === 1 && entries[0][1] === 3) {
      return { type: 'triple', len: 3, value: entries[0][0] };
    }
    // 三带一
    if (n === 4 && distinct === 2) {
      var trip4 = entries.filter(function (e) { return e[1] === 3; })[0];
      if (trip4) return { type: 'triple_one', len: 4, value: trip4[0] };
    }
    // 三带二
    if (n === 5 && distinct === 2) {
      var trip5 = entries.filter(function (e) { return e[1] === 3; })[0];
      var pair5 = entries.filter(function (e) { return e[1] === 2; })[0];
      if (trip5 && pair5) return { type: 'triple_pair', len: 5, value: trip5[0] };
    }
    // 顺子：5 张及以上连续单牌，不含 2 与王（最大点数 ≤ A）
    if (n >= 5 && distinct === n && isConsecutive(entries) && maxRank <= 14) {
      return { type: 'straight', len: n, value: maxRank };
    }
    // 连对：3 对及以上连续对子，不含 2
    if (n >= 6 && n % 2 === 0 && distinct === n / 2 &&
        entries.every(function (e) { return e[1] === 2; }) && isConsecutive(entries) && maxRank <= 14) {
      return { type: 'straight_pair', len: n, value: maxRank };
    }
    // 飞机：连续三张，可带单或带对
    var triples = entries.filter(function (e) { return e[1] === 3; });
    if (triples.length >= 2 && isConsecutive(triples)) {
      var k = triples.length;
      var triValue = triples[triples.length - 1][0];
      var triSet = new Set(triples.map(function (e) { return e[0]; }));
      var rest = entries.filter(function (e) { return !triSet.has(e[0]); });
      // 纯飞机
      if (n === 3 * k) return { type: 'plane', len: n, value: triValue };
      // 飞机带单：k 张带牌，且带牌不能与三张同点数
      if (n === 4 * k && sumCount(rest) === k && rest.every(function (e) { return e[1] <= 2; })) {
        return { type: 'plane_single', len: n, value: triValue };
      }
      // 飞机带对：k 组对子
      if (n === 5 * k && rest.length === k && rest.every(function (e) { return e[1] === 2; })) {
        return { type: 'plane_pair', len: n, value: triValue };
      }
    }
    // 四带二（四张 + 两张）/ 四带两对（四张 + 两组对子）
    var quads = entries.filter(function (e) { return e[1] === 4; });
    if (quads.length === 1) {
      var quad = quads[0];
      var others = entries.filter(function (e) { return e[0] !== quad[0]; });
      if (n === 6 && sumCount(others) === 2) {
        return { type: 'four_two', len: 6, value: quad[0] };
      }
      if (n === 8 && others.length === 2 && others.every(function (e) { return e[1] === 2; })) {
        return { type: 'four_two', len: 8, value: quad[0] };
      }
    }
    return null;
  }

  /** entries 中的点数是否连续递增 */
  function isConsecutive(entries) {
    for (var i = 1; i < entries.length; i++) {
      if (entries[i][0] !== entries[i - 1][0] + 1) return false;
    }
    return true;
  }

  /**
   * 判断 newCombo 是否能压过 prevCombo
   * 规则：同类型且张数相同才能比较点数；炸弹压一切（除王炸），王炸压一切。
   */
  function canBeat(newCombo, prevCombo) {
    if (!newCombo) return false;
    if (!prevCombo) return true;            // 首出，无限制
    if (prevCombo.type === 'rocket') return false;  // 王炸无法被压
    if (newCombo.type === 'rocket') return true;    // 王炸压一切
    if (newCombo.type === 'bomb') {
      if (prevCombo.type === 'bomb') return newCombo.value > prevCombo.value;
      return true;                            // 炸弹压普通牌型
    }
    if (prevCombo.type === 'bomb') return false;     // 普通牌型压不住炸弹
    if (newCombo.type !== prevCombo.type) return false;
    if (newCombo.len !== prevCombo.len) return false;
    return newCombo.value > prevCombo.value;
  }

  /* ==========================================================
   * 四、电脑 AI
   * ========================================================== */

  /**
   * 在手牌中寻找「每个点数至少 need 张」的连续区间
   * @returns {Array<number>|null} 区间内各点数的数组（升序），无解返回 null
   */
  function findRun(counts, need, len, minValue) {
    for (var start = 3; start + len - 1 <= 14; start++) {
      var ok = true;
      for (var r = start; r <= start + len - 1; r++) {
        if ((counts.get(r) || 0) < need) { ok = false; break; }
      }
      if (!ok) continue;
      if (start + len - 1 > minValue) {
        var seq = [];
        for (var q = start; q <= start + len - 1; q++) seq.push(q);
        return seq;
      }
    }
    return null;
  }

  /** 把一段连续点数转换成具体的牌 */
  function runCards(hand, ranks, need) {
    var cards = [];
    for (var i = 0; i < ranks.length; i++) {
      cards = cards.concat(pickCards(hand, ranks[i], need));
    }
    return cards;
  }

  /**
   * 挑选带牌（单牌）：优先使用「只有一张」的点数，避免拆散已有牌型
   * @param {Set} [excludeValues] 不允许使用的点数（例如飞机三张的点数）
   */
  function pickSingles(hand, used, k, excludeValues) {
    var pool = hand.filter(function (c) {
      if (used && used.has(c.id)) return false;
      if (excludeValues && excludeValues.has(c.value)) return false;
      return true;
    });
    var counts = countByValue(pool);
    pool.sort(function (a, b) {
      var ca = counts.get(a.value) || 0;
      var cb = counts.get(b.value) || 0;
      if (ca !== cb) return ca - cb;   // 优先用孤张
      return a.value - b.value;        // 同类再取点数小的
    });
    return pool.slice(0, k);
  }

  /** 挑选带牌（对子）：返回 k 组对子，共 2k 张牌 */
  function pickPairs(hand, used, k, excludeValues) {
    var pool = hand.filter(function (c) {
      if (used && used.has(c.id)) return false;
      if (excludeValues && excludeValues.has(c.value)) return false;
      return true;
    });
    var counts = countByValue(pool);
    var ranks = [];
    counts.forEach(function (c, v) { if (c >= 2) ranks.push(v); });
    ranks.sort(function (a, b) { return a - b; });
    var out = [];
    for (var i = 0; i < Math.min(k, ranks.length); i++) {
      out = out.concat(pickCards(pool, ranks[i], 2));
    }
    return out;
  }

  /**
   * 找出所有能压过 target 的候选牌
   * @returns {{normal:?Array, bomb:?Array, rocket:?Array}}
   */
  function findBeating(hand, target) {
    var counts = countByValue(hand);
    var res = { normal: null, bomb: null, rocket: null };

    // 找出点数刚好大于 minValue、且至少 need 张的最小点数
    var rankAbove = function (need, minValue) {
      var best = null;
      counts.forEach(function (c, v) {
        if (c >= need && v > minValue && (best === null || v < best)) best = v;
      });
      return best;
    };

    switch (target.type) {
      case 'single': {
        var v1 = rankAbove(1, target.value);
        if (v1 !== null) res.normal = pickCards(hand, v1, 1);
        break;
      }
      case 'pair': {
        var v2 = rankAbove(2, target.value);
        if (v2 !== null) res.normal = pickCards(hand, v2, 2);
        break;
      }
      case 'triple': {
        var v3 = rankAbove(3, target.value);
        if (v3 !== null) res.normal = pickCards(hand, v3, 3);
        break;
      }
      case 'triple_one': {
        var v4 = rankAbove(3, target.value);
        if (v4 !== null) {
          var trip4 = pickCards(hand, v4, 3);
          var used4 = new Set(trip4.map(function (c) { return c.id; }));
          var kick4 = pickSingles(hand, used4, 1, new Set([v4]));
          if (kick4.length === 1) res.normal = trip4.concat(kick4);
        }
        break;
      }
      case 'triple_pair': {
        var v5 = rankAbove(3, target.value);
        if (v5 !== null) {
          var trip5 = pickCards(hand, v5, 3);
          var used5 = new Set(trip5.map(function (c) { return c.id; }));
          var kick5 = pickPairs(hand, used5, 1, new Set([v5]));
          if (kick5.length === 2) res.normal = trip5.concat(kick5);
        }
        break;
      }
      case 'straight': {
        var run1 = findRun(counts, 1, target.len, target.value);
        if (run1) res.normal = runCards(hand, run1, 1);
        break;
      }
      case 'straight_pair': {
        var run2 = findRun(counts, 2, target.len / 2, target.value);
        if (run2) res.normal = runCards(hand, run2, 2);
        break;
      }
      case 'plane': {
        var run3 = findRun(counts, 3, target.len / 3, target.value);
        if (run3) res.normal = runCards(hand, run3, 3);
        break;
      }
      case 'plane_single': {
        var k1 = target.len / 4;
        var run4 = findRun(counts, 3, k1, target.value);
        if (run4) {
          var body4 = runCards(hand, run4, 3);
          var used4b = new Set(body4.map(function (c) { return c.id; }));
          var triSet4 = new Set(run4);
          var wings4 = pickSingles(hand, used4b, k1, triSet4);
          if (wings4.length === k1) res.normal = body4.concat(wings4);
        }
        break;
      }
      case 'plane_pair': {
        var k2 = target.len / 5;
        var run5 = findRun(counts, 3, k2, target.value);
        if (run5) {
          var body5 = runCards(hand, run5, 3);
          var used5b = new Set(body5.map(function (c) { return c.id; }));
          var triSet5 = new Set(run5);
          var wings5 = pickPairs(hand, used5b, k2, triSet5);
          if (wings5.length === 2 * k2) res.normal = body5.concat(wings5);
        }
        break;
      }
      case 'four_two': {
        var v6 = rankAbove(4, target.value);
        if (v6 !== null) {
          var quad = pickCards(hand, v6, 4);
          var usedQ = new Set(quad.map(function (c) { return c.id; }));
          if (target.len === 6) {
            var kickQ = pickSingles(hand, usedQ, 2, new Set([v6]));
            if (kickQ.length === 2) res.normal = quad.concat(kickQ);
          } else if (target.len === 8) {
            var pairsQ = pickPairs(hand, usedQ, 2, new Set([v6]));
            if (pairsQ.length === 4) res.normal = quad.concat(pairsQ);
          }
        }
        break;
      }
      case 'bomb': {
        // 只有更大的炸弹或王炸能压炸弹
        var v7 = rankAbove(4, target.value);
        if (v7 !== null) res.bomb = pickCards(hand, v7, 4);
        break;
      }
      case 'rocket':
        break; // 王炸无法被压
      default:
        break;
    }

    // 普通牌型时的炸弹候选
    if (target.type !== 'bomb' && target.type !== 'rocket') {
      var bv = rankAbove(4, 0);
      if (bv !== null) res.bomb = pickCards(hand, bv, 4);
    }
    // 王炸候选
    if (target.type !== 'rocket' &&
        (counts.get(SMALL_JOKER) || 0) > 0 && (counts.get(BIG_JOKER) || 0) > 0) {
      res.rocket = pickCards(hand, SMALL_JOKER, 1).concat(pickCards(hand, BIG_JOKER, 1));
    }
    return res;
  }

  /**
   * 把手牌拆分成若干「牌型组」，用于评估与领出
   * @returns {Array<{type:string, value:number, cards:Array}>}
   */
  function decompose(hand) {
    var byVal = new Map();
    for (var i = 0; i < hand.length; i++) {
      var c = hand[i];
      if (!byVal.has(c.value)) byVal.set(c.value, []);
      byVal.get(c.value).push(c);
    }
    var used = new Set();
    var groups = [];
    var remainOf = function (v) {
      var arr = byVal.get(v) || [];
      var n = 0;
      for (var i = 0; i < arr.length; i++) if (!used.has(arr[i].id)) n++;
      return n;
    };
    var take = function (v, k) {
      var out = [];
      var arr = byVal.get(v) || [];
      for (var i = 0; i < arr.length && out.length < k; i++) {
        if (used.has(arr[i].id)) continue;
        out.push(arr[i]);
        used.add(arr[i].id);
      }
      return out;
    };

    // 王炸
    if (remainOf(SMALL_JOKER) > 0 && remainOf(BIG_JOKER) > 0) {
      groups.push({
        type: 'rocket', value: BIG_JOKER,
        cards: take(SMALL_JOKER, 1).concat(take(BIG_JOKER, 1))
      });
    }
    // 炸弹
    for (var v = 3; v <= BIG_JOKER; v++) {
      if (remainOf(v) === 4) {
        groups.push({ type: 'bomb', value: v, cards: take(v, 4) });
      }
    }
    // 飞机 / 三张（飞机不能含 2，因此 2 只能单独成组）
    var tripleRanks = [];
    for (var t = 3; t <= 14; t++) if (remainOf(t) === 3) tripleRanks.push(t);
    var tripleRuns = consecutiveRuns(tripleRanks);
    for (var i = 0; i < tripleRuns.length; i++) {
      var run = tripleRuns[i];
      if (run.length >= 2) {
        var planeCards = [];
        for (var j = 0; j < run.length; j++) planeCards = planeCards.concat(take(run[j], 3));
        groups.push({ type: 'plane', value: run[run.length - 1], cards: planeCards });
      } else {
        groups.push({ type: 'triple', value: run[0], cards: take(run[0], 3) });
      }
    }
    // 三张的 2（不能参与飞机，单独成组）
    if (remainOf(15) === 3) groups.push({ type: 'triple', value: 15, cards: take(15, 3) });

    // 连对（连对不能含 2）
    var pairRanks = [];
    for (var p = 3; p <= 14; p++) if (remainOf(p) >= 2) pairRanks.push(p);
    var pairRuns = consecutiveRuns(pairRanks);
    for (var pi = 0; pi < pairRuns.length; pi++) {
      var prun = pairRuns[pi];
      if (prun.length >= 3) {
        var pairCards = [];
        for (var pk = 0; pk < prun.length; pk++) pairCards = pairCards.concat(take(prun[pk], 2));
        groups.push({ type: 'straight_pair', value: prun[prun.length - 1], cards: pairCards });
      }
    }
    // 对子
    for (var q = 3; q <= 15; q++) {
      if (remainOf(q) === 2) groups.push({ type: 'pair', value: q, cards: take(q, 2) });
    }
    // 顺子
    var singleRanks = [];
    for (var s = 3; s <= 14; s++) if (remainOf(s) >= 1) singleRanks.push(s);
    var singleRuns = consecutiveRuns(singleRanks);
    for (var si = 0; si < singleRuns.length; si++) {
      var srun = singleRuns[si];
      if (srun.length >= 5) {
        var straightCards = [];
        for (var sk = 0; sk < srun.length; sk++) straightCards = straightCards.concat(take(srun[sk], 1));
        groups.push({ type: 'straight', value: srun[srun.length - 1], cards: straightCards });
      }
    }
    // 剩余单张（逐张拆出，保证不重不漏）
    for (var r = 3; r <= BIG_JOKER; r++) {
      var rest = take(r, 1);
      while (rest.length) {
        groups.push({ type: 'single', value: r, cards: rest });
        rest = take(r, 1);
      }
    }
    return groups;
  }

  /** 领出（无上家压制）时的选择：优先打出低价值的完整牌型 */
  function aiLead(hand) {
    var whole = judge(hand);
    if (whole) return { cards: hand.slice(), combo: whole }; // 一把出完

    var groups = decompose(hand);
    var allowBomb = hand.length <= 4;   // 炸弹谨慎使用
    var best = null;
    var bestScore = Infinity;
    for (var i = 0; i < groups.length; i++) {
      var g = groups[i];
      if ((g.type === 'bomb' || g.type === 'rocket') && !allowBomb) continue;
      var score;
      switch (g.type) {
        case 'straight': score = g.value - g.cards.length * 0.8; break;
        case 'plane': score = g.value - g.cards.length * 0.9; break;
        case 'straight_pair': score = g.value - g.cards.length * 0.7; break;
        case 'triple': score = g.value + 1; break;
        case 'pair': score = g.value + 2; break;
        case 'single': score = g.value + 4; break;
        case 'bomb': score = g.value + 30; break;
        case 'rocket': score = 60; break;
        default: score = 99;
      }
      if (score < bestScore) { bestScore = score; best = g; }
    }
    if (!best) {
      var min = hand.slice().sort(function (a, b) { return a.value - b.value; })[0];
      return { cards: [min], combo: judge([min]) };
    }
    return { cards: best.cards.slice(), combo: judge(best.cards) };
  }

  /**
   * AI 出牌决策
   * @param {Array} hand 手牌
   * @param {Object|null} target 需要压过的牌型（null 表示领出）
   * @param {{opponentLeft:number, myLeft:number}} ctx 上下文
   * @returns {?{cards:Array, combo:Object}} 决定出的牌；null 表示「不要」
   */
  function aiChooseMove(hand, target, ctx) {
    if (!hand || !hand.length) return null;
    if (!target) {
      var lead = aiLead(hand);
      return lead && lead.combo ? lead : null;
    }

    var found = findBeating(hand, target);
    var verify = function (cards) {
      if (!cards || !cards.length) return null;
      var combo = judge(cards);
      if (!combo || !canBeat(combo, target)) return null;
      return { cards: cards, combo: combo };
    };

    if (found.normal) {
      var normal = verify(found.normal);
      if (normal) return normal;
    }
    // 炸弹：压普通牌型时谨慎使用；压炸弹时必须出
    if (found.bomb) {
      var useBomb = target.type === 'bomb' ||
                    ctx.opponentLeft <= 4 || ctx.myLeft <= 6;
      if (useBomb) {
        var bomb = verify(found.bomb);
        if (bomb) return bomb;
      }
    }
    // 王炸：只在对手快出完或自己牌很少时使用
    if (found.rocket && (ctx.opponentLeft <= 2 || ctx.myLeft <= 5)) {
      var rocket = verify(found.rocket);
      if (rocket) return rocket;
    }
    return null; // 要不起
  }

  /* ==========================================================
   * 五、对局状态机（纯逻辑，不依赖 DOM）
   * ========================================================== */

  /** 创建一副全新的对局状态 */
  function createState() {
    return {
      phase: 'bidding',        // bidding 叫地主 / playing 出牌 / finished 结束
      hands: [[], [], []],      // 三家手牌
      bottom: [],               // 三张底牌
      landlord: -1,             // 地主座位
      current: 0,               // 当前该出牌的座位
      last: null,               // 最近一手牌 { player, cards, combo }
      lastPlayer: -1,           // 最近出牌的座位
      passes: 0,                // 连续「不要」次数
      round: 1,                 // 已出的手数
      multiplier: 1,            // 倍数（炸弹翻倍）
      playedCards: 0,           // 已打出的牌数
      scores: [0, 0, 0],        // 三家累计得分
      winner: -1,               // 获胜座位
      message: '',              // 提示文案
      playerBid: null,          // 玩家是否叫地主
      selected: new Set()       // 玩家当前选中的牌 id
    };
  }

  /** 洗牌发牌，进入叫地主阶段 */
  function startRound(state) {
    var deck = shuffle(createDeck());
    state.hands = [[], [], []];
    for (var i = 0; i < 17; i++) {
      state.hands[0].push(deck[i]);
      state.hands[1].push(deck[17 + i]);
      state.hands[2].push(deck[34 + i]);
    }
    state.bottom = deck.slice(51, 54);
    state.landlord = -1;
    state.current = 0;
    state.last = null;
    state.lastPlayer = -1;
    state.passes = 0;
    state.round = 1;
    state.multiplier = 1;
    state.playedCards = 0;
    state.playerBid = null;
    state.selected.clear();
    state.phase = 'bidding';
    state.message = '请选择「叫地主」或「不叫」';
    for (var s = 0; s < 3; s++) sortCards(state.hands[s]);
  }

  /** 评估手牌强度，返回 0~1 */
  function handStrength(hand) {
    var counts = countByValue(hand);
    var score = 0;
    counts.forEach(function (c, v) {
      if (c === 4) score += 4;
      else if (c === 3) score += 1.5;
      else if (c === 2) score += 0.5;
      if (v >= 15) score += 1;        // 2 与大小王
      else if (v === 14) score += 0.5; // A
    });
    return Math.min(1, score / 12);
  }

  /** 电脑叫地主的概率 */
  function aiBidChance(state, seat) {
    var p = 0.30 + handStrength(state.hands[seat]) * 0.55;
    if (state.playerBid === true) p *= 0.35;  // 玩家已叫地主，电脑只是「抢」
    return p;
  }

  /** 确定地主：拿底牌，开始出牌 */
  function setLandlord(state, seat) {
    state.landlord = seat;
    state.hands[seat] = state.hands[seat].concat(state.bottom);
    sortCards(state.hands[seat]);
    state.phase = 'playing';
    state.current = seat;
    state.last = null;
    state.lastPlayer = -1;
    state.passes = 0;
    state.message = (seat === 0 ? '你成为地主' : SEAT_NAMES[seat] + '成为地主') + '，请出牌';
  }

  /** 电脑依次抢地主 */
  function aiBidStep(state, seat) {
    if (state.phase !== 'bidding') return;
    if (seat > 2) {
      if (state.playerBid === true) {
        setLandlord(state, 0);
      } else {
        state.message = '三家都不叫，重新发牌';
        startRound(state);
      }
      return;
    }
    if (Math.random() < aiBidChance(state, seat)) {
      state.message = (seat === 0 ? '你' : SEAT_NAMES[seat]) + '叫地主';
      setLandlord(state, seat);
    } else {
      aiBidStep(state, seat + 1);
    }
  }

  /** 玩家选择叫地主 / 不叫 */
  function playerBid(state, want) {
    if (state.phase !== 'bidding') return { ok: false, reason: '当前不在叫地主阶段' };
    state.playerBid = want;
    state.message = want ? '你叫地主，电脑正在考虑抢地主…' : '你不叫，电脑正在考虑…';
    aiBidStep(state, 1);
    return { ok: true };
  }

  /** 出牌 */
  function playCards(state, seat, cards) {
    if (state.phase !== 'playing') return { ok: false, reason: '当前不能出牌' };
    var combo = judge(cards);
    if (!combo) return { ok: false, reason: '牌型不符，请重新选择' };
    if (state.last && !canBeat(combo, state.last.combo)) {
      return { ok: false, reason: '管不上「' + typeText(state.last.combo.type) + '」' };
    }
    var ids = new Set(cards.map(function (c) { return c.id; }));
    var hand = state.hands[seat].filter(function (c) { return !ids.has(c.id); });
    if (hand.length !== state.hands[seat].length - cards.length) {
      return { ok: false, reason: '出牌数据异常，请重开牌局' };
    }
    state.hands[seat] = hand;
    state.last = { player: seat, cards: cards.slice(), combo: combo };
    state.lastPlayer = seat;
    state.passes = 0;
    state.playedCards += cards.length;
    state.round++;
    if (combo.type === 'bomb' || combo.type === 'rocket') state.multiplier *= 2;

    if (hand.length === 0) {
      finishGame(state, seat);
      return { ok: true, combo: combo };
    }
    state.current = (seat + 1) % 3;
    return { ok: true, combo: combo };
  }

  /** 不要（过牌） */
  function passTurn(state, seat) {
    if (state.phase !== 'playing') return { ok: false, reason: '当前不能出牌' };
    if (!state.last) return { ok: false, reason: '本轮首家必须出牌，不能「不要」' };
    state.passes++;
    if (state.passes >= 2) {
      // 一轮结束，由最后出牌的人重新领牌
      state.last = null;
      state.passes = 0;
      state.current = state.lastPlayer >= 0 ? state.lastPlayer : (seat + 1) % 3;
      state.message = '一轮结束，由' + SEAT_NAMES[state.current] + '重新领牌';
    } else {
      state.current = (seat + 1) % 3;
    }
    return { ok: true };
  }

  /** 电脑行动：能出就出，不能出就「不要」 */
  function aiAct(state, seat) {
    if (state.phase !== 'playing') return;
    var hand = state.hands[seat];
    var target = state.last ? state.last.combo : null;
    var oppSeat = state.last ? state.last.player : (seat + 2) % 3;
    var ctx = {
      opponentLeft: state.hands[oppSeat] ? state.hands[oppSeat].length : 0,
      myLeft: hand.length
    };
    var move = aiChooseMove(hand, target, ctx);
    if (move) {
      var res = playCards(state, seat, move.cards);
      if (res.ok) {
        state.message = SEAT_NAMES[seat] + '出牌：' + typeText(res.combo.type);
        return;
      }
    }
    passTurn(state, seat);
    state.message = SEAT_NAMES[seat] + '：要不起';
  }

  /** 结算 */
  function finishGame(state, winner) {
    state.phase = 'finished';
    state.winner = winner;
    var landlord = state.landlord;
    var base = state.multiplier;
    var i;
    if (winner === landlord) {
      var rest = 0;
      for (i = 0; i < 3; i++) if (i !== landlord) rest += state.hands[i].length;
      var share = base * rest;
      state.scores[landlord] += share * 2;
      for (i = 0; i < 3; i++) if (i !== landlord) state.scores[i] -= share;
      state.message = '地主获胜！';
    } else {
      var rest2 = state.hands[landlord].length;
      var share2 = base * rest2;
      state.scores[landlord] -= share2 * 2;
      for (i = 0; i < 3; i++) if (i !== landlord) state.scores[i] += share2;
      state.message = '农民获胜！';
    }
  }

  /* ==========================================================
   * 六、页面渲染（浏览器环境）
   * ========================================================== */

  function boot() {
    var el = {
      round: document.getElementById('hud-round'),
      landlord: document.getElementById('hud-landlord'),
      multi: document.getElementById('hud-multi'),
      last: document.getElementById('hud-last'),
      bottom: document.getElementById('bottom-cards'),
      lastPlay: document.getElementById('last-play'),
      seatLeft: document.getElementById('seat-left'),
      seatRight: document.getElementById('seat-right'),
      playerBar: document.getElementById('player-bar'),
      hand: document.getElementById('hand'),
      message: document.getElementById('message'),
      bidControls: document.getElementById('bid-controls'),
      playControls: document.getElementById('play-controls'),
      btnBid: document.getElementById('btn-bid'),
      btnNoBid: document.getElementById('btn-no-bid'),
      btnPlay: document.getElementById('btn-play'),
      btnPass: document.getElementById('btn-pass'),
      btnRestart: document.getElementById('btn-restart'),
      overlay: document.getElementById('overlay'),
      resultTitle: document.getElementById('result-title'),
      resultDesc: document.getElementById('result-desc'),
      scoreList: document.getElementById('score-list'),
      btnAgain: document.getElementById('btn-again')
    };

    var state = createState();
    var aiTimer = null;   // 电脑出牌定时器，重开时必须清空

    /** 创建一张牌的 DOM 元素 */
    function createCardEl(card, selected, small) {
      var node = document.createElement('div');
      node.className = 'card';
      if (card.red) node.classList.add('is-red');
      if (selected) node.classList.add('is-selected');
      if (small) node.classList.add('card-sm');
      if (card.suit === 'BJ' || card.suit === 'RJ') node.classList.add('is-joker');
      node.dataset.id = String(card.id);

      var rank = document.createElement('span');
      rank.className = 'card-rank';
      rank.textContent = rankText(card);
      node.appendChild(rank);

      var suit = document.createElement('span');
      suit.className = 'card-suit';
      suit.textContent = card.symbol;
      node.appendChild(suit);

      if (card.suit === 'BJ' || card.suit === 'RJ') {
        var joker = document.createElement('span');
        joker.className = 'card-joker';
        joker.textContent = 'JOKER';
        node.appendChild(joker);
      }
      return node;
    }

    /** 渲染某个座位的信息面板 */
    function renderSeat(seat, container) {
      container.textContent = '';
      var card = document.createElement('div');
      card.className = 'seat-card';

      var head = document.createElement('div');
      head.className = 'seat-head';

      var avatar = document.createElement('div');
      avatar.className = 'avatar';
      avatar.textContent = SEAT_AVATARS[seat];
      head.appendChild(avatar);

      var meta = document.createElement('div');
      meta.className = 'seat-meta';

      var name = document.createElement('div');
      name.className = 'seat-name';
      var nameText = document.createElement('span');
      nameText.textContent = SEAT_NAMES[seat];
      name.appendChild(nameText);
      if (state.landlord >= 0) {
        var badge = document.createElement('span');
        badge.className = 'role-badge' + (seat === state.landlord ? ' is-landlord' : '');
        badge.textContent = seat === state.landlord ? '地主' : '农民';
        name.appendChild(badge);
      }
      meta.appendChild(name);

      var count = document.createElement('div');
      count.className = 'seat-count';
      count.textContent = '剩 ' + state.hands[seat].length + ' 张';
      meta.appendChild(count);

      head.appendChild(meta);
      card.appendChild(head);

      // 该座位最近打出的牌
      var played = document.createElement('div');
      played.className = 'seat-cards';
      if (state.last && state.last.player === seat) {
        for (var i = 0; i < state.last.cards.length; i++) {
          played.appendChild(createCardEl(state.last.cards[i], false, true));
        }
      }
      card.appendChild(played);

      container.appendChild(card);
    }

    /** 渲染玩家信息条 */
    function renderPlayerBar() {
      el.playerBar.textContent = '';
      var head = document.createElement('div');
      head.className = 'seat-head';

      var avatar = document.createElement('div');
      avatar.className = 'avatar';
      avatar.textContent = SEAT_AVATARS[0];
      head.appendChild(avatar);

      var meta = document.createElement('div');
      meta.className = 'seat-meta';

      var name = document.createElement('div');
      name.className = 'seat-name';
      var nameText = document.createElement('span');
      nameText.textContent = SEAT_NAMES[0] + '（玩家）';
      name.appendChild(nameText);
      if (state.landlord >= 0) {
        var badge = document.createElement('span');
        badge.className = 'role-badge' + (state.landlord === 0 ? ' is-landlord' : '');
        badge.textContent = state.landlord === 0 ? '地主' : '农民';
        name.appendChild(badge);
      }
      meta.appendChild(name);

      var count = document.createElement('div');
      count.className = 'seat-count';
      count.textContent = '剩 ' + state.hands[0].length + ' 张手牌';
      meta.appendChild(count);

      head.appendChild(meta);
      el.playerBar.appendChild(head);
    }

    /** 渲染整副界面 */
    function render() {
      el.round.textContent = String(state.round);
      el.landlord.textContent = state.landlord >= 0 ? SEAT_NAMES[state.landlord] : '待定';
      el.multi.textContent = '×' + state.multiplier;
      el.last.textContent = state.last
        ? SEAT_NAMES[state.last.player] + '·' + typeText(state.last.combo.type)
        : '—';

      // 底牌
      el.bottom.textContent = '';
      for (var i = 0; i < state.bottom.length; i++) {
        el.bottom.appendChild(createCardEl(state.bottom[i], false, true));
      }

      // 最近出牌
      el.lastPlay.textContent = '';
      if (state.last) {
        var tag = document.createElement('div');
        tag.className = 'play-tag';
        tag.textContent = SEAT_NAMES[state.last.player] + ' · ' + typeText(state.last.combo.type);
        el.lastPlay.appendChild(tag);
        for (var j = 0; j < state.last.cards.length; j++) {
          el.lastPlay.appendChild(createCardEl(state.last.cards[j], false, true));
        }
      } else {
        var tip = document.createElement('span');
        tip.className = 'empty-tip';
        tip.textContent = '暂无';
        el.lastPlay.appendChild(tip);
      }

      renderSeat(1, el.seatRight);
      renderSeat(2, el.seatLeft);
      renderPlayerBar();

      // 手牌
      el.hand.textContent = '';
      for (var k = 0; k < state.hands[0].length; k++) {
        var card = state.hands[0][k];
        el.hand.appendChild(createCardEl(card, state.selected.has(card.id), false));
      }

      // 提示
      el.message.textContent = state.message;
      el.message.classList.remove('is-error');

      // 按钮可用性
      var bidding = state.phase === 'bidding';
      var playing = state.phase === 'playing' && state.current === 0;
      el.bidControls.hidden = !bidding;
      el.playControls.hidden = !playing;
      el.btnPlay.disabled = !playing;
      el.btnPass.disabled = !playing || !state.last;
    }

    /** 显示错误提示 */
    function showError(text) {
      state.message = text;
      el.message.textContent = text;
      el.message.classList.add('is-error');
    }

    /** 渲染结算弹窗 */
    function renderResult() {
      if (state.phase !== 'finished') {
        el.overlay.hidden = true;
        return;
      }
      el.overlay.hidden = false;
      var landlordWon = state.winner === state.landlord;
      el.resultTitle.textContent = landlordWon ? '地主获胜！' : '农民获胜！';
      var bottomText = state.bottom.map(function (c) {
        return (c.suit === 'BJ' ? '小王' : c.suit === 'RJ' ? '大王' : c.symbol + rankText(c));
      }).join(' ');
      el.resultDesc.textContent = '地主是' + SEAT_NAMES[state.landlord] + '，底牌：' + bottomText;

      el.scoreList.textContent = '';
      for (var i = 0; i < 3; i++) {
        var li = document.createElement('li');
        var left = document.createElement('span');
        left.textContent = SEAT_NAMES[i] + (i === state.landlord ? '（地主）' : '（农民）');
        li.appendChild(left);
        var score = document.createElement('span');
        score.className = 'score' + (state.scores[i] < 0 ? ' is-negative' : '');
        score.textContent = (state.scores[i] > 0 ? '+' : '') + state.scores[i];
        li.appendChild(score);
        el.scoreList.appendChild(li);
      }
    }

    /** 电脑回合：延时后自动出牌 */
    function scheduleAi() {
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      if (state.phase !== 'playing' || state.current === 0) return;
      var seat = state.current;
      aiTimer = setTimeout(function () {
        aiTimer = null;
        if (state.phase !== 'playing') return;
        aiAct(state, seat);
        render();
        renderResult();
        scheduleAi();
      }, 650);
    }

    /** 一次出牌结束后的收尾 */
    function afterMove() {
      render();
      renderResult();
      scheduleAi();
    }

    /** 开新一局 */
    function newGame() {
      if (aiTimer) {
        clearTimeout(aiTimer);
        aiTimer = null;
      }
      state = createState();
      startRound(state);
      render();
      renderResult();
    }

    /* ---------- 事件绑定 ---------- */

    el.hand.addEventListener('click', function (ev) {
      var node = ev.target.closest ? ev.target.closest('.card') : null;
      if (!node || !el.hand.contains(node)) return;
      var id = Number(node.dataset.id);
      if (state.selected.has(id)) state.selected.delete(id);
      else state.selected.add(id);
      render();
    });

    el.btnPlay.addEventListener('click', function () {
      if (state.phase !== 'playing' || state.current !== 0) return;
      var cards = state.hands[0].filter(function (c) { return state.selected.has(c.id); });
      if (!cards.length) {
        showError('请先点击手牌选择要出的牌');
        return;
      }
      var res = playCards(state, 0, cards);
      if (!res.ok) {
        showError(res.reason);
        return;
      }
      state.selected.clear();
      state.message = '你出了' + typeText(res.combo.type);
      afterMove();
    });

    el.btnPass.addEventListener('click', function () {
      if (state.phase !== 'playing' || state.current !== 0) return;
      var res = passTurn(state, 0);
      if (!res.ok) {
        showError(res.reason);
        return;
      }
      state.selected.clear();
      if (!state.last) state.message = '一轮结束，由' + SEAT_NAMES[state.current] + '重新领牌';
      else state.message = '你选择「不要」';
      afterMove();
    });

    el.btnBid.addEventListener('click', function () {
      if (state.phase !== 'bidding') return;
      playerBid(state, true);
      render();
    });

    el.btnNoBid.addEventListener('click', function () {
      if (state.phase !== 'bidding') return;
      playerBid(state, false);
      render();
    });

    el.btnRestart.addEventListener('click', newGame);
    el.btnAgain.addEventListener('click', newGame);

    // 首次进入
    newGame();
  }

  /* ==========================================================
   * 七、导出（浏览器环境不挂全局，Node 下可用于自动化测试）
   * ========================================================== */
  var api = {
    createDeck: createDeck,
    shuffle: shuffle,
    judge: judge,
    canBeat: canBeat,
    decompose: decompose,
    findBeating: findBeating,
    aiChooseMove: aiChooseMove,
    aiLead: aiLead,
    createState: createState,
    startRound: startRound,
    playerBid: playerBid,
    playCards: playCards,
    passTurn: passTurn,
    aiAct: aiAct,
    finishGame: finishGame,
    typeText: typeText,
    rankText: rankText
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;   // Node 环境（自测脚本用）
  }
  if (typeof document !== 'undefined') {
    boot();                  // 浏览器环境
  }
})();
