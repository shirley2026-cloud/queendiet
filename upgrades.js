// ==========================================
//  💫 进化系统 v2（纯逻辑层）
//  微习惯 · 身份叙事 · 习惯锚定 · 承诺合约
//  科学实验 · 过程反馈 · 异步结对
//  不操作 DOM，只依赖全局 state
// ==========================================

// ==========================================
//  1. 过程反馈 — 今日选择得分
// ==========================================
function calculateProcessScore(st) {
    let items = [], total = 0, maxTotal = 0;

    let wr = Math.min(1, st.waterToday / st.waterTarget);
    let ws = +(wr * 2.5).toFixed(1);
    items.push({ icon: '💧', label: '喝水', score: ws, max: 2.5, detail: `${st.waterToday}/${st.waterTarget}` });
    total += ws; maxTotal += 2.5;

    let es = st.exerciseDone ? 2.5 : 0;
    items.push({ icon: '🏃', label: '运动', score: es, max: 2.5, detail: st.exerciseDone ? `${st.exerciseDuration||15}分` : '未完成' });
    total += es; maxTotal += 2.5;

    let cr = st.dailyCalories > 0 ? Math.max(0, 1 - Math.abs(st.dailyCalories - st.calorieBudget) / st.calorieBudget) : 0;
    let ds = +(cr * 2.0).toFixed(1);
    items.push({ icon: '🥗', label: '饮食', score: ds, max: 2.0, detail: st.dailyCalories > 0 ? `${st.dailyCalories}/${st.calorieBudget}` : '未记录' });
    total += ds; maxTotal += 2.0;

    let sv = st.standTime || 0;
    let ss = +Math.min(1.5, (sv / 20) * 1.5).toFixed(1);
    items.push({ icon: '🧍', label: '活动', score: ss, max: 1.5, detail: `${sv}分` });
    total += ss; maxTotal += 1.5;

    let today = new Date().toISOString().slice(0, 10);
    let weighed = st.weightHistory.length > 0 && st.weightHistory[st.weightHistory.length - 1].date === today;
    items.push({ icon: '⚖️', label: '称重', score: weighed ? 0.5 : 0, max: 0.5, detail: weighed ? '✅' : '未记录' });
    total += weighed ? 0.5 : 0; maxTotal += 0.5;

    let md = st.microHabitDone || false;
    items.push({ icon: '🌱', label: '微习惯', score: md ? 1.0 : 0, max: 1.0, detail: md ? '✅' : '未完成' });
    total += md ? 1.0 : 0; maxTotal += 1.0;

    let pct = maxTotal > 0 ? Math.round((total / maxTotal) * 100) : 0;
    let grade = pct >= 90 ? 'S' : pct >= 75 ? 'A' : pct >= 60 ? 'B' : pct >= 40 ? 'C' : 'D';
    let gradeColor = pct >= 75 ? '#f59e0b' : pct >= 40 ? '#ec4899' : '#ef4444';

    return { total: +total.toFixed(1), max: maxTotal, percent: pct, grade, gradeColor, items };
}

// ==========================================
//  2. 微习惯 + 递增阶梯
// ==========================================
function getMicroHabitTarget(level) {
    level = Math.max(1, Math.min(50, Math.floor(level)));
    let water   = Math.min(8, Math.max(1, Math.round(1 + (level - 1) * 0.18)));
    let exercise = Math.min(30, Math.max(0, Math.round((level - 1) * 0.45)));
    let stand   = level >= 4 ? Math.min(40, Math.round((level - 3) * 1.2)) : 0;
    let meal    = level >= 9;
    let parts = [`喝水 ${water} 杯`];
    if (exercise > 0) parts.push(`活动 ${exercise} 分`);
    if (stand > 0)    parts.push(`站立 ${stand} 分`);
    if (meal)         parts.push(`记录饮食`);
    return { water, exercise, stand, meal, label: parts.join(' · '), level };
}

function checkMicroHabit(st) {
    let t = getMicroHabitTarget(st.microHabitLevel || 1);
    return {
        done: st.waterToday >= t.water &&
            (t.exercise === 0 || (st.exerciseDone && (st.exerciseDuration||0) >= t.exercise)) &&
            (t.stand === 0 || (st.standTime||0) >= t.stand) &&
            (!t.meal || st.dailyCalories > 0),
        target: t
    };
}

function applyMicroHabitProgression(st) {
    let r = checkMicroHabit(st);
    if (r.done && !st.microHabitDone) {
        st.microHabitDone = true;
        st.microHabitStreak = (st.microHabitStreak||0) + 1;
        if (st.microHabitStreak >= 3) {
            st.microHabitLevel = Math.min(50, (st.microHabitLevel||1) + 1);
            st.microHabitStreak = 0;
            return { leveledUp: true, newLevel: st.microHabitLevel, target: r.target };
        }
        st.microHabitFailCount = 0;
    } else if (!r.done) {
        st.microHabitFailCount = (st.microHabitFailCount||0) + 1;
        if (st.microHabitFailCount >= 2) {
            st.microHabitLevel = Math.max(1, (st.microHabitLevel||1) - 1);
            st.microHabitFailCount = 0;
            st.microHabitStreak = 0;
            return { leveledDown: true, newLevel: st.microHabitLevel };
        }
    }
    return {};
}

function getMicroHabitEmoji(level) {
    if (level <= 3) return '🌱';
    if (level <= 8) return '🌿';
    if (level <= 15) return '🌳';
    if (level <= 25) return '⭐';
    return '👑';
}

// ==========================================
//  3. 身份认同叙事
// ==========================================
const IDENTITY_MILESTONES = [
    { threshold: 0,    title: '觉醒者',   msg: '你做出了第一个选择。路在脚下。' },
    { threshold: 3,    title: '坚持者',   msg: '三天了。你证明给自己看：你可以。' },
    { threshold: 7,    title: '自律者',   msg: '一周。习惯正在替代意志力。' },
    { threshold: 14,   title: '蜕变者',   msg: '十四天。新的你正在生长。' },
    { threshold: 21,   title: '掌控者',   msg: '二十一天。自律不再是坚持，而是自然。' },
    { threshold: 30,   title: '觉醒女王', msg: '三十天。你已不是出发时的那个你。' },
    { threshold: 60,   title: '传奇',     msg: '六十天。你不只是在改变体重，你在重塑人生。' },
    { threshold: 100,  title: '不朽神话', msg: '一百天。传奇已写入你的每一天。' },
];

function getIdentity(streak) {
    let cur = IDENTITY_MILESTONES[0];
    for (let m of IDENTITY_MILESTONES) if (streak >= m.threshold) cur = m;
    return cur;
}

function checkIdentityMilestones(st) {
    let unlocked = [];
    for (let m of IDENTITY_MILESTONES) {
        if (m.threshold > 0 && st.streak >= m.threshold && !(st.identityMilestones||[]).includes(m.threshold)) {
            if (!st.identityMilestones) st.identityMilestones = [];
            st.identityMilestones.push(m.threshold);
            unlocked.push(m);
        }
    }
    return unlocked;
}

// 身份叙事改写
function narrateAction(action) {
    const N = {
        water: [
            '你选择喝了一杯水。这个选择，正在改变你。',
            '你没有找借口。你拿起杯子喝了。这就是自律。',
            '你又喝了一杯。你正在成为那个会照顾自己的人。',
        ],
        exercise: [
            '你完成了运动。你选择了行动而不是偷懒。',
            '汗水是你的勋章。今天你又做到了。',
        ],
        weightNew: [
            '新低。你的努力没有白费，身体在回应你。',
        ],
        morning: [
            '新的一天。你又多了一次选择的机会。',
            '醒来就是胜利。今天你会做出哪些好选择？',
        ],
        night: [
            '一天结束了。你做出了几个好选择？',
            '晚安。明天的你会感谢今天坚持的自己。',
        ],
        contractDone: [
            '你兑现了自己的承诺。说到做到，这就是力量。',
        ],
        curse: [
            '懒散在靠近。但你知道该怎么做。',
        ],
    };
    let pool = N[action];
    return pool ? pool[Math.floor(Math.random() * pool.length)] : null;
}

// ==========================================
//  4. 承诺合约 + 损失厌恶
// ==========================================
const CONTRACT_TYPES = [
    { id: 'water',    label: '喝满目标杯数',    minStake: 10, defaultStake: 20, bonusRate: 0.8,  check: st => st.waterToday >= st.waterTarget },
    { id: 'exercise', label: '完成今日运动',    minStake: 15, defaultStake: 25, bonusRate: 0.75, check: st => st.exerciseDone },
    { id: 'diet',     label: '热量不超标',      minStake: 10, defaultStake: 20, bonusRate: 0.7,  check: st => st.dailyCalories <= st.calorieBudget },
    { id: 'stand',    label: '站立满 20 分钟',  minStake: 5,  defaultStake: 10, bonusRate: 0.6,  check: st => (st.standTime||0) >= 20 },
];

function createContract(st, typeId, stake) {
    let def = CONTRACT_TYPES.find(c => c.id === typeId);
    if (!def) return { ok: false, msg: '未知合约类型' };
    if (st.gold < stake) return { ok: false, msg: `金币不足（需 ${stake}💰，有 ${st.gold}💰）` };
    let today = new Date().toISOString().slice(0, 10);
    if ((st.contracts||[]).some(c => c.type === typeId && c.date === today && !c.settled))
        return { ok: false, msg: '今日已有同类型合约' };
    st.gold -= stake;
    let c = {
        id: Date.now() + '_' + Math.random().toString(36).slice(2,6),
        type: typeId, label: def.label, stake, bonusRate: def.bonusRate,
        date: today, done: false, settled: false
    };
    if (!st.contracts) st.contracts = [];
    st.contracts.push(c);
    return { ok: true, contract: c };
}

function settleContracts(st) {
    let results = [];
    (st.contracts||[]).filter(c => !c.settled).forEach(c => {
        let def = CONTRACT_TYPES.find(t => t.id === c.type);
        if (!def) return;
        c.done = def.check(st);
        if (c.done) {
            let bonus = Math.floor(c.stake * c.bonusRate);
            st.gold += c.stake + bonus;
            results.push({ ok: true, label: c.label, bonus });
        }
        c.settled = true;
    });
    return results;
}

function getActiveContracts(st) {
    let today = new Date().toISOString().slice(0, 10);
    return (st.contracts||[]).filter(c => c.date === today && !c.settled);
}

// ==========================================
//  5. 科学实验心态
// ==========================================
const EXPERIMENTS = [
    { id: 'premeal_water', name: '餐前喝水',
      desc: '三餐前 30 分钟喝一杯水，观察对食欲的影响',
      actions: ['早餐前喝水','午餐前喝水','晚餐前喝水'],
      check: st => (st._exp_premealWater||0) >= 2,
      track: st => ({ count: (st._exp_premealWater||0), target: 2 }) },
    { id: 'aftermeal_walk', name: '饭后散步',
      desc: '每餐后散步 5-10 分钟',
      actions: ['早饭后散步','午饭后散步','晚饭后散步'],
      check: st => (st._exp_walk||0) >= 2,
      track: st => ({ count: (st._exp_walk||0), target: 2 }) },
    { id: 'sleep_early', name: '早睡挑战',
      desc: '23:00 前入睡，观察次日状态变化',
      actions: ['23:00 前上床'],
      check: st => { let h = new Date().getHours(); return h >= 22 || h <= 1; },
      track: st => ({ count: 0, target: 1, note: '睡前打卡' }) },
    { id: 'portion_control', name: '小盘实验',
      desc: '用小餐盘吃饭，看饱腹感是否变化',
      actions: ['用小餐盘吃正餐'],
      check: st => st.dailyCalories > 0 && st.dailyCalories <= st.calorieBudget,
      track: st => ({ count: st.dailyCalories > 0 ? 1 : 0, target: 1 }) },
    { id: 'stand_work', name: '站立工作',
      desc: '每 45 分钟站起来活动 5 分钟',
      actions: ['累计站立 20 分钟'],
      check: st => (st.standTime||0) >= 20,
      track: st => ({ count: Math.min(20, st.standTime||0), target: 20 }) },
];

function startExperiment(st, expId) {
    let exp = EXPERIMENTS.find(e => e.id === expId);
    if (!exp) return null;
    st.activeExperiment = { id: expId, name: exp.name, startDate: new Date().toISOString().slice(0,10), dailyLogs: [] };
    if (expId === 'premeal_water') st._exp_premealWater = 0;
    if (expId === 'aftermeal_walk') st._exp_walk = 0;
    return st.activeExperiment;
}

function checkExperiment(st) {
    if (!st.activeExperiment) return null;
    let def = EXPERIMENTS.find(e => e.id === st.activeExperiment.id);
    if (!def) return null;
    let today = new Date().toISOString().slice(0, 10);
    let done = def.check(st);
    let tr = def.track(st);
    let existing = st.activeExperiment.dailyLogs.find(l => l.date === today);
    if (!existing) st.activeExperiment.dailyLogs.push({ date: today, done, count: tr.count, target: tr.target });
    else { existing.done = done; existing.count = tr.count; }
    let week = st.activeExperiment.dailyLogs.slice(-7);
    let wDone = week.filter(l => l.done).length;
    let pct = week.length > 0 ? Math.round((wDone / week.length) * 100) : 0;
    st.activeExperiment.weekData = { doneCount: wDone, totalDays: week.length, percent: pct };
    return { def, todayDone: done, weekDone: wDone, weekTotal: Math.min(7, week.length), percent: pct };
}

// ==========================================
//  6. 异步结对编码
// ==========================================
function generateAllyCode(st) {
    try {
        let today = new Date().toISOString().slice(0, 10);
        let data = {
            d: today.replace(/-/g,''), w: st.waterToday >= st.waterTarget ? 1 : 0,
            e: st.exerciseDone ? 1 : 0, k: st.killCount||0, s: Math.floor(st.streak||0)
        };
        return btoa(JSON.stringify(data));
    } catch(e) { return ''; }
}

function decodeAllyData(code) {
    try {
        let d = JSON.parse(atob(code));
        return {
            date: `${d.d.slice(0,4)}-${d.d.slice(4,6)}-${d.d.slice(6,8)}`,
            waterDone: d.w === 1, exerciseDone: d.e === 1,
            killCount: d.k||0, streak: d.s||0
        };
    } catch(e) { return null; }
}

// ==========================================
//  7. 每日结算
// ==========================================
function dailySettlement(st) {
    let r = {};
    r.contracts = settleContracts(st);
    r.micro = applyMicroHabitProgression(st);
    st.microHabitDone = false;
    if (st._exp_premealWater !== undefined) st._exp_premealWater = 0;
    if (st._exp_walk !== undefined) st._exp_walk = 0;
    return r;
}

// ==========================================
//  8. iOS 适配 — 补齐后台错过的时间
// ==========================================
function catchUpOnMissedTime(st) {
    let now = Date.now();
    let elapsed = now - (st.lastOpenTime || now);
    let hours = Math.floor(elapsed / 3600000);
    if (hours > 0) {
        // 体力恢复
        st.energy = Math.min(st.maxEnergy, st.energy + Math.min(hours, 8));
        // 诅咒累积
        if (hours >= 3 && st.blackDrops < 5) {
            let add = Math.min(3, Math.floor(hours / 3));
            st.blackDrops = Math.min(5, st.blackDrops + add);
        }
        // 疲劳恢复
        if (hours >= 8) st.fatigue = Math.max(0, st.fatigue - 10 * Math.floor(hours / 8));
    }
    st.lastOpenTime = now;
}

// ==========================================
//  9. iOS 震动降级
// ==========================================
function hapticFeedback(domEl) {
    // iOS 不支持 vibrate，用 CSS 动画替代
    if (navigator.vibrate) {
        navigator.vibrate(30);
    } else if (domEl) {
        domEl.classList.remove('shake');
        void domEl.offsetWidth;
        domEl.classList.add('shake');
    }
}
