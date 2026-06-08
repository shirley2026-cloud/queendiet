// ==========================================
//  全局状态
// ==========================================
let state = {
    playthrough: 1, day: 1, power: 0, charm: 0, health: 50, streak: 0, gold: 50, shields: 0,
    energy: 5, maxEnergy: 5,
    waterToday: 0, waterTarget: 8, exerciseDone: false, exerciseType: null, exerciseStart: null,
    weightHistory: [{ date: new Date().toISOString().slice(0,10), weight: 72 }],
    blackDrops: 0, lastActivity: Date.now(),
    reminders: { water: { enabled: true, interval: 60 }, sit: { enabled: true, interval: 45 } },
    vacationLeft: 5, vacationActive: false, vacationEndDate: null,
    lastActiveDate: new Date().toDateString(),
    outfits: { owned: ['initial'], equipped: 'initial' },
    currentOutfit: null, standardOutfitWeight: 65,
    achievements: [],
    lastWeight: 72, lowestWeight: 72, streakFailDays: 0, dailyEventTriggered: false, doubleReward: false,
    dailyCalories: 0, calorieBudget: 1700, fatigue: 0,
    totalWaterCups: 0, weeklyFreeRecall: false, shopDiscount: 1.0,
    curseResist: false, exerciseBlocked: false, exerciseCount: 0,
    killCount: 0, monsterActive: false, monsterHP: 100, battleInProgress: false,
    lastMonsterDate: null, bossBattle: false, bossHP: 150,
    // 每日挑战
    dailyChallenge: null, challengeProgress: 0,
    // 日记
    journal: [],
    // 天气
    weather: 'clear', location: null,
    // 知识卡
    knowledgeIndex: 0,
    // 💫 进化系统 v2
    microHabitLevel: 1,
    microHabitDone: false,
    microHabitStreak: 0,
    microHabitFailCount: 0,
    identityMilestones: [],
    identityTitle: '觉醒者',
    playerName: '',
    contracts: [],
    activeExperiment: null,
    completedExperiments: [],
    _exp_premealWater: 0,
    _exp_walk: 0,
    anchors: [],
    allyCode: null,
    allyName: null,
    allyData: null,
    lastOpenTime: Date.now()
};

// ==========================================
//  成就定义
// ==========================================
const achievementsDef = [
    { id: 'first_water', name: '初饮清泉', desc: '第一次喝水', check: s => s.totalWaterCups >= 1, reward: 10, icon: '💧' },
    { id: 'water50', name: '水之守护者', desc: '累计喝水50杯', check: s => s.totalWaterCups >= 50, reward: 30, icon: '💧' },
    { id: 'water100', name: '水之大师', desc: '累计喝水100杯', check: s => s.totalWaterCups >= 100, reward: 60, icon: '💎' },
    { id: 'streak7', name: '初心者之证', desc: '连击7天', check: s => s.streak >= 7, reward: 30, icon: '🔥' },
    { id: 'streak14', name: '风之信徒', desc: '连击14天', check: s => s.streak >= 14, reward: 50, icon: '🌬️' },
    { id: 'streak30', name: '火焰意志', desc: '连击30天', check: s => s.streak >= 30, reward: 100, icon: '🔥' },
    { id: 'weight70', name: '轻羽初现', desc: '体重降至70kg', check: s => s.lowestWeight <= 70, reward: 40, icon: '🪶' },
    { id: 'weight65', name: '轻羽突破', desc: '体重降至65kg', check: s => s.lowestWeight <= 65, reward: 80, icon: '✨' },
    { id: 'weight60', name: '女王觉醒', desc: '体重降至60kg', check: s => s.lowestWeight <= 60, reward: 200, icon: '👑' },
    { id: 'exercise10', name: '运动新星', desc: '完成10次运动', check: s => (state.exerciseCount||0) >= 10, reward: 50, icon: '🏃' },
    { id: 'kill5', name: '猎魔新手', desc: '击杀5只懒散魔', check: s => s.killCount >= 5, reward: 40, icon: '⚔️' },
    { id: 'kill20', name: '懒散魔克星', desc: '击杀20只懒散魔', check: s => s.killCount >= 20, reward: 100, icon: '💀' }
];

// ==========================================
//  懒散魔图鉴
// ==========================================
const monsterDexData = [
    { id: 'normal', name: '普通懒散魔', emoji: '👾', weakness: '无特殊弱点', desc: '最常见的懒散魔，喜欢趁人久坐时出现。' },
    { id: 'sweet', name: '甜食魔', emoji: '🍩', weakness: '喝水时攻击力×2', desc: '被甜食吸引而来，克制它的最好方式是喝水。' },
    { id: 'lazy', name: '懒惰魔', emoji: '🦥', weakness: '运动后一击必杀概率+30%', desc: '最怕运动，遇到刚运动完的女王会变得脆弱。' },
    { id: 'night', name: '熬夜魔', emoji: '🦉', weakness: '连击天数高时自动削弱', desc: '规律作息是它最大的敌人。' },
    { id: 'king', name: '懒散魔王', emoji: '👑', weakness: '体重新低时触发，越接近目标越弱', desc: '懒散魔的首领，只在女王减重时出现。' }
];
let monsterKillCounts = {}; // {monsterId: count}

// ==========================================
//  知识卡片库
// ==========================================
const knowledgeCards = [
    "💡 喝一杯水可以提高代谢30%，持续约1小时。",
    "💡 站立2分钟消耗的热量比坐着多20%。",
    "💡 睡眠不足会导致第二天多摄入300大卡。",
    "💡 饭前喝一杯水能减少正餐摄入量约75大卡。",
    "💡 每天步行8000步可降低40%慢性病风险。",
    "💡 蛋白质比碳水和脂肪更有饱腹感。",
    "💡 绿茶中的儿茶素可辅助脂肪氧化。",
    "💡 用蓝色餐盘能降低食欲（颜色心理学）。",
    "💡 每天同一时间称体重最准确（建议早起空腹）。",
    "💡 每减1kg体重，膝盖压力减少4kg。",
    "💡 运动后30分钟内补充蛋白质有助于肌肉修复。",
    "💡 细嚼慢咽能降低12%的热量摄入。"
];

// ==========================================
//  事件池
// ==========================================
const eventPool = [
    { text: "水精灵祝福：喝水目标-2杯", effect: s => { s.waterTarget = Math.max(4, s.waterTarget-2); }, type: 'buff' },
    { text: "金币雨：+30金币", effect: s => { s.gold += 30; }, type: 'buff' },
    { text: "祭司鼓舞：今日运动双倍奖励", effect: s => { s.doubleReward = true; setTimeout(()=> delete s.doubleReward, 86400000); }, type: 'buff' },
    { text: "神秘商人：商店8折1小时", effect: s => { s.shopDiscount = 0.8; setTimeout(()=> { s.shopDiscount = 1.0; }, 3600000); }, type: 'buff' },
    { text: "时光回响：连击恢复至1", effect: s => { if(s.streak<1) s.streak=1; }, type: 'buff' },
    { text: "懒散魔偷袭：诅咒+2滴", effect: s => { s.blackDrops = Math.min(5, s.blackDrops+2); }, type: 'debuff' },
    { text: "突然饥饿：健康-5", effect: s => { s.health = Math.max(0, s.health-5); }, type: 'debuff' },
    { text: "暴雨封锁：无法户外运动4小时", effect: s => { s.exerciseBlocked = true; setTimeout(()=> delete s.exerciseBlocked, 4*3600000); }, type: 'debuff' },
    { text: "诅咒反弹：下次诅咒伤害减半", effect: s => { s.curseResist = true; }, type: 'buff' },
    { text: "意外之喜：假期券+1", effect: s => { s.vacationLeft++; }, type: 'buff' }
];

let lastDebuffTime = 0;

// ==========================================
//  每日挑战库
// ==========================================
const challengePool = [
    { text: "今天喝满10杯水", check: s => s.waterToday >= 10, reward: 25, type: 'water' },
    { text: "额外站立10分钟", check: s => (s.standTime||0) >= 10, reward: 20, type: 'stand' },
    { text: "记录三餐饮食", check: s => s.dailyCalories >= 600, reward: 15, type: 'meal' },
    { text: "运动至少20分钟", check: s => s.exerciseDone && (s.exerciseDuration||0) >= 20, reward: 30, type: 'exercise' },
    { text: "体重下降0.3kg", check: s => (state.lastWeight||72) - (state.weightHistory[state.weightHistory.length-1]?.weight||72) >= 0.3, reward: 35, type: 'weight' },
    { text: "击杀一只懒散魔", check: s => s.killCount > (s.challengeStartKills||0), reward: 25, type: 'battle' }
];