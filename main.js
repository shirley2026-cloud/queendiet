// ==========================================
//  主入口 + 事件绑定 + 初始化
// ==========================================

// 存储与加载
function saveState() { localStorage.setItem('queenState', JSON.stringify(state)); }
function loadState() {
    const saved = localStorage.getItem('queenState');
    if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(state, parsed);
        // 新增字段兼容
        if(!state.lowestWeight) state.lowestWeight = state.lastWeight || 72;
        if(!state.dailyCalories) state.dailyCalories = 0;
        if(!state.fatigue) state.fatigue = 0;
        if(!state.totalWaterCups) state.totalWaterCups = 0;
        if(!state.exerciseCount) state.exerciseCount = 0;
        if(!state.killCount) state.killCount = 0;
        if(!state.energy) state.energy = 5;
        if(!state.journal) state.journal = [];
        if(!state.weather) state.weather = 'clear';
        if(!state.knowledgeIndex) state.knowledgeIndex = 0;
    }
    // 加载图鉴击杀数
    let savedDex = localStorage.getItem('monsterKillCounts');
    if (savedDex) monsterKillCounts = JSON.parse(savedDex);

    const today = new Date().toDateString();
    if (state.lastActiveDate !== today) {
        const yesterdayCompleted = (state.waterToday >= state.waterTarget && state.exerciseDone);
        if (!yesterdayCompleted && state.streak > 0) {
            if (state.shields > 0) { state.shields--; showMsg('🛡️ 护身符生效！连击保留',1500); }
            else if (state.vacationActive && new Date() < new Date(state.vacationEndDate)) showMsg('🏖️ 休假模式',1500);
            else {
                state.streakFailDays = (state.streakFailDays||0)+1;
                if(state.streakFailDays>=2) { state.streak=0; state.streakFailDays=0; showMsg('⚠️ 连击中断',2000); }
                else showMsg('⚠️ 昨日未完成，奖励减半',2500);
            }
        } else if (yesterdayCompleted) { state.streak++; state.streakFailDays=0; }

        // 💫 昨日结算：合约 + 微习惯
        let settlement = dailySettlement(state);
        if (settlement.contracts && settlement.contracts.length > 0) {
            settlement.contracts.forEach(c => {
                if (c.ok) showMsg(`✅ ${c.label} 合约兑现 +${c.bonus}💰`, 2000);
            });
        }
        if (settlement.micro && settlement.micro.leveledUp) {
            showMsg(`🌱 微习惯升级 Lv.${settlement.micro.newLevel}！目标：${settlement.micro.target.label}`, 2500);
            confettiBurst();
        }

        // 生成昨日日记
        if (state.waterToday > 0) generateJournalEntry();

        state.waterToday=0; state.exerciseDone=false; state.blackDrops=0; state.dailyEventTriggered=false;
        state.dailyCalories=0; state.lastMonsterDate = null;
        state.lastActiveDate=today;

        if(state.fatigue > 0) {
            let recovery = 15;
            if(state.streak >= 14) recovery = 25;
            state.fatigue = Math.max(0, state.fatigue - recovery);
        }
        if(new Date().getDay() === 1) state.weeklyFreeRecall = false;
        saveState();
    }
    if(!state.weightHistory.length) state.weightHistory=[{date:new Date().toISOString().slice(0,10),weight:72}];
    // 💫 iOS后台补齐 + 每日结算
    catchUpOnMissedTime(state);
}

function showMsg(msg,dur){
    const el = document.getElementById('eventToast');
    el.innerText = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), dur);
    if(navigator.vibrate) navigator.vibrate(50);
}
function addGold(a){ state.gold += a; updateUI(); saveState(); }
function addPower(a){ state.power += a; updateUI(); saveState(); }
function addCharm(a){ state.charm += a; updateUI(); saveState(); }
function addHealth(a){ state.health = Math.min(100, Math.max(0, state.health + a)); updateUI(); saveState(); }

// ==========================================
//  事件绑定
// ==========================================
document.getElementById('waterPlusBtn').onclick = (e) => {
    let ripple = document.createElement('div');
    ripple.className = 'water-ripple';
    ripple.style.left = (e.clientX || 200) + 'px';
    ripple.style.top = (e.clientY || 400) + 'px';
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);

    if(state.waterToday < state.waterTarget){
        state.waterToday++; state.totalWaterCups++;
        addCharm(5); addHealth(2);
        if(state.waterToday === state.waterTarget){ addPower(10); addGold(5); showMsg('💧 完成饮水目标 +5💰',1000); }
        else showMsg('💧 +1杯',500);
        showNarrative('water');
        animateQueen('drinking');
        speakOnAction('water');
        saveState(); updateUI(); checkAchievements(); checkChallenge();
        if(navigator.vibrate) navigator.vibrate(30);
    }
};

document.getElementById('exerciseBtn').onclick = () => {
    if(state.exerciseBlocked){ showMsg('暴雨封锁，无法户外运动',1000); return; }
    document.getElementById('exerciseModal').style.display = 'flex';
};

let selectedExerciseType = null;
document.querySelectorAll('.type-btn').forEach(b => b.onclick = (e) => {
    document.querySelectorAll('.type-btn').forEach(x => x.classList.remove('selected'));
    e.target.classList.add('selected');
    selectedExerciseType = e.target.dataset.type;
});

document.getElementById('cancelExerciseBtn').onclick = () => {
    document.getElementById('exerciseModal').style.display = 'none';
};

document.getElementById('startExerciseBtn').onclick = () => {
    if(!selectedExerciseType){ showMsg('请选择运动类型',1000); return; }
    if(state.exerciseDone){ showMsg('今日运动已完成',800); return; }
    document.getElementById('exerciseModal').style.display = 'none';
    state.exerciseType = selectedExerciseType;
    state.exerciseStart = Date.now();
    let startTime = Date.now();
    const timerDiv = document.getElementById('exerciseTimer');
    const countdownSpan = document.getElementById('timerCountdown');
    timerDiv.style.display = 'block';
    countdownSpan.textContent = '15:00';
    animateQueen('exercising');
    let timer = setInterval(() => {
        let elapsed = Math.floor((Date.now() - startTime)/1000);
        let remaining = 900 - elapsed;
        if(remaining <= 0){ clearInterval(timer); timerDiv.style.display = 'none'; completeExercise(); return; }
        let mins = Math.floor(remaining/60), secs = remaining%60;
        countdownSpan.textContent = `${mins}:${secs.toString().padStart(2,'0')}`;
    }, 1000);
    window.currentExerciseTimer = timer;
    document.getElementById('finishEarlyBtn').onclick = () => {
        clearInterval(window.currentExerciseTimer);
        let elapsed = (Date.now() - startTime) / 1000;
        timerDiv.style.display = 'none';
        if(elapsed >= 300){
            let progress = elapsed / 900;
            let base = (state.exerciseType === 'run' ? 20 : 15) * (state.doubleReward ? 2 : 1);
            if(state.rainBonus) base = Math.floor(base * 1.2);
            let reward = Math.floor(base * progress * 0.7);
            state.exerciseDone = true; state.exerciseCount++;
            state.exerciseDuration = Math.floor(elapsed/60);
            addPower(reward); addHealth(5); state.fatigue = Math.min(100, state.fatigue + 15);
            saveState(); updateUI(); checkAchievements(); checkChallenge();
            showMsg(`🏅 部分完成 +${reward}魄力`,1500);
            showNarrative('exercise');
            speakOnAction('exercise');
        } else { showMsg('至少运动5分钟才能提前完成',1200); state.exerciseStart = null; }
    };
};

function completeExercise(){
    if(state.exerciseDone) return;
    state.exerciseDone = true; state.exerciseCount++;
    state.exerciseDuration = 15;
    let basePower = state.exerciseType === 'run' ? 20 : 15;
    if(state.doubleReward) basePower *= 2;
    if(state.rainBonus) basePower = Math.floor(basePower * 1.2);
    if(state.fatigue > 70) basePower = Math.floor(basePower/2);
    addPower(basePower); addHealth(8); addGold(5);
    state.fatigue = Math.min(100, state.fatigue + 20);
    saveState(); updateUI(); checkAchievements(); checkChallenge();
    showMsg(`🏅 运动完成！+${basePower}魄力`,1500);
    showNarrative('exercise');
    speakOnAction('exercise');
}

document.getElementById('weightSaveBtn').onclick = () => {
    let w = parseFloat(document.getElementById('weightInput').value);
    if(!isNaN(w) && w > 0){
        state.weightHistory.push({date: new Date().toISOString().slice(0,10), weight: w});
        if(state.weightHistory.length > 14) state.weightHistory.shift();
        addCharm(8);
        if(w < state.lowestWeight){
            let diff = state.lowestWeight - w;
            let goldReward = diff >= 1 ? 30 : 20;
            state.lowestWeight = w;
            addGold(goldReward);
            showMsg(`🎉 新低体重！+${goldReward}💰`,2000);
            milestoneFlash();
            showNarrative('weightNew');
            speakOnAction('weightNew');
            // Boss触发
            state.bossBattle = true;
            spawnMonster();
        }
        state.lastWeight = w;
        saveState(); updateUI(); checkAchievements(); checkChallenge();
        document.getElementById('weightInput').value = '';
    }
};

document.querySelectorAll('.meal-btn-cal').forEach(btn => {
    btn.onclick = (e) => {
        let cal = parseInt(e.target.dataset.cal);
        state.dailyCalories += cal;
        if(cal <= 200) addHealth(3);
        else if(cal >= 600) addHealth(-2);
        if(state.dailyCalories > state.calorieBudget){ addHealth(-5); showMsg('⚠️ 热量超标，健康-5',1000); }
        updateUI(); saveState(); checkChallenge();
    };
});

document.querySelectorAll('.shop-item').forEach(btn => {
    btn.onclick = () => {
        let it = btn.dataset.item;
        let price = (it==='shield')?50:(it==='recall')?80:(it==='vacation')?50:0;
        if(state.shopDiscount < 1) price = Math.floor(price * state.shopDiscount);
        if(it==='shield' && state.gold >= price){ state.gold -= price; state.shields++; showMsg('获得护身符',1000); }
        else if(it==='recall' && state.gold >= price){ state.gold -= price; state.streak = Math.max(state.streak,1); showMsg('时光倒流',1000); }
        else if(it==='vacation' && state.gold >= price){ state.gold -= price; state.vacationLeft++; showMsg('获得假期券',1000); }
        else if(it==='exchangeGoldToPower' && state.gold >= 100){ state.gold -= 100; addPower(20); }
        else if(it==='exchangePowerToGold' && state.power >= 30){ state.power -= 30; addGold(10); showMsg('💎 30魄力 → 10💰',800); }
        else showMsg('条件不足',1000);
        saveState(); updateUI();
    };
});

function renderOutfits(){
    let container = document.getElementById('outfitList'); if(!container) return;
    container.innerHTML = '';
    outfitsList.forEach(o => {
        let owned = state.outfits.owned.includes(o.id);
        let div = document.createElement('div'); div.style.display = 'flex'; div.style.justifyContent = 'space-between'; div.style.margin = '8px 0';
        div.innerHTML = `<span>${o.name} (${o.price}💰) ${owned?'✅':''}</span>`;
        let btnGroup = document.createElement('div');
        if(!owned){
            let buy = document.createElement('button'); buy.innerText = '购买'; buy.className = 'small-btn';
            buy.onclick = () => { let p = state.shopDiscount<1 ? Math.floor(o.price*state.shopDiscount) : o.price; if(state.gold >= p){ state.gold-=p; state.outfits.owned.push(o.id); showMsg(`获得${o.name}`,1000); saveState(); renderOutfits(); updateUI(); } else showMsg('金币不足',1000); };
            btnGroup.appendChild(buy);
        } else {
            let wear = document.createElement('button'); wear.innerText = (state.currentOutfit===o.id)?'已穿戴':'穿戴'; wear.className = 'small-btn';
            if(state.currentOutfit !== o.id) wear.onclick = () => { state.currentOutfit = o.id; saveState(); updateUI(); renderOutfits(); };
            btnGroup.appendChild(wear);
            if(state.currentOutfit === o.id){
                let reset = document.createElement('button'); reset.innerText = '重置'; reset.className = 'small-btn';
                reset.onclick = () => { state.currentOutfit = null; saveState(); updateUI(); renderOutfits(); };
                btnGroup.appendChild(reset);
            }
        }
        div.appendChild(btnGroup); container.appendChild(div);
    });
}

document.getElementById('wheelBtn').onclick = () => {
    let today = new Date().toDateString();
    if(localStorage.getItem('wheelLast') === today){ showMsg('今日免费次数已用完',1000); return; }
    let r = Math.random(), prize;
    if(r<0.4) prize=10; else if(r<0.6) prize=20; else if(r<0.75) prize=50; else if(r<0.85) prize=100; else if(r<0.92) prize='shield'; else prize='recall';
    if(typeof prize === 'number') addGold(prize);
    else if(prize === 'shield'){ state.shields++; showMsg('获得护身符',1000); }
    else{ state.streak = Math.max(state.streak,1); showMsg('获得时光沙漏效果',1000); }
    localStorage.setItem('wheelLast', today); saveState(); updateUI();
};

document.getElementById('resetSettingsBtn').onclick = () => {
    state.reminders = {water:{enabled:true,interval:60}, sit:{enabled:true,interval:45}};
    saveState(); initReminders(); showMsg('提醒设置已重置',1000);
};

document.getElementById('vacationModeBtn').onclick = () => {
    if(state.vacationLeft > 0 && !state.vacationActive){
        state.vacationLeft--; state.vacationActive = true;
        let end = new Date(); end.setDate(end.getDate()+3); state.vacationEndDate = end.toISOString();
        showMsg('休假模式开启，3天内不扣连击',2000); saveState();
    } else if(state.vacationActive) showMsg('已在休假中',1000);
    else showMsg('假期券不足',1000);
};

document.getElementById('weeklyReportBtn').onclick = () => {
    let report = generateWeeklyReport();
    showMsg(report, 5000);
};

document.getElementById('exportDataBtn').onclick = () => {
    let data = JSON.stringify(state); let blob = new Blob([data],{type:'application/json'});
    let a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'queen_save.json'; a.click(); URL.revokeObjectURL(blob);
};

document.getElementById('importDataBtn').onclick = () => document.getElementById('importFile').click();
document.getElementById('importFile').onchange = e => {
    let file = e.target.files[0]; let reader = new FileReader();
    reader.onload = ev => { Object.assign(state, JSON.parse(ev.target.result)); saveState(); updateUI(); showMsg('数据导入成功',1500); };
    reader.readAsText(file);
};

// ==========================================
//  💫 进化系统 v2 事件绑定
// ==========================================

// 抵抗诅咒（iOS 摇一摇降级）
document.getElementById('resistCurseBtn').onclick = () => {
    if (state.blackDrops > 0) {
        state.blackDrops--;
        state.standTime = (state.standTime || 0) + 1;
        updateUI(); saveState(); checkChallenge();
        hapticFeedback(document.getElementById('resistCurseBtn'));
        showMsg('💪 诅咒抵抗成功', 500);
        state.lastActivity = Date.now();
    }
};
// 诅咒值 > 0 时显示按钮（iOS 始终显示，因为摇一摇不可用）
const _isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
setInterval(() => {
    let btn = document.getElementById('resistCurseBtn');
    if (btn) btn.style.display = (_isIOS || state.blackDrops > 0) ? 'block' : 'none';
}, 2000);

// 承诺合约 — 选择类型（事件委托）
document.getElementById('contractTypes').addEventListener('click', e => {
    let btn = e.target.closest('.contract-type-btn');
    if (!btn || btn.classList.contains('done')) return;
    let typeId = btn.dataset.type;
    document.getElementById('contractStake').dataset.selectedType = typeId;
    document.querySelectorAll('.contract-type-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
});

// 创建合约
document.getElementById('createContractBtn').onclick = () => {
    let typeId = (document.getElementById('contractStake').dataset.selectedType);
    let stake = parseInt(document.getElementById('contractStake').value) || 20;
    if (!typeId) { showMsg('请先选择合约类型', 1000); return; }
    let r = createContract(state, typeId, stake);
    if (r.ok) {
        showMsg(`📜 合约已立！完成可得 +${Math.floor(stake * 0.8)}💰 奖励`, 1500);
        saveState(); updateUI();
    } else {
        showMsg(r.msg, 1500);
    }
};

// 异步结对 — 分享
document.getElementById('shareAllyCodeBtn').onclick = async () => {
    let code = generateAllyCode(state);
    try {
        await navigator.clipboard.writeText(code);
        showMsg('✅ 结盟码已复制到剪贴板，分享给朋友吧', 2000);
    } catch(e) {
        // iOS 剪贴板降级
        let ta = document.createElement('textarea');
        ta.value = code; document.body.appendChild(ta); ta.select();
        document.execCommand('copy'); ta.remove();
        showMsg('✅ 结盟码已复制', 1500);
    }
};

// 异步结对 — 导入
document.getElementById('importAllyBtn').onclick = () => {
    let input = document.getElementById('allyCodeInput');
    let code = input.value.trim();
    if (!code) { showMsg('请输入结盟码', 1000); return; }
    let data = decodeAllyData(code);
    if (data) {
        state.allyData = data;
        state.allyName = data.name || '盟友';
        saveState(); updateUI();
        showMsg('🤝 盟友数据已同步', 1500);
        input.value = '';
    } else {
        showMsg('❌ 结盟码无效，请检查', 1500);
    }
};

// 习惯锚点 — 手动添加
document.getElementById('addAnchorBtn').onclick = () => {
    if (!state.anchors) state.anchors = [];
    // 如果已有建议列表，提供手动输入
    let trigger = prompt('输入锚点触发器（如：刷完牙、午休结束）：');
    if (!trigger) return;
    let action = prompt('输入对应行动（如：喝一杯水、站立5分钟）：');
    if (!action) return;
    state.anchors.push({ trigger, time: '08:00', action, type: 'custom', enabled: true });
    saveState(); updateUI();
    showMsg('🔗 习惯锚点已添加', 1000);
};

// 铭显示身份叙事消息
function showNarrative(action) {
    let msg = narrateAction(action);
    if (msg) document.getElementById('storyText').innerText = msg;
}

// 覆盖现有叙事 — 喝水时显示身份叙事
let _origWaterMsg = document.getElementById('waterPlusBtn').onclick;
// 我们不替换原来的 onclick，而是增强它：在 storyText 中显示叙事
// 水、运动、体重等操作在完成后会调用 showNarrative
// 在对应操作中嵌入即可

document.getElementById('prevKnowledge').onclick = () => {
    state.knowledgeIndex = (state.knowledgeIndex - 1 + knowledgeCards.length) % knowledgeCards.length;
    showKnowledgeCard();
};
document.getElementById('nextKnowledge').onclick = () => {
    state.knowledgeIndex = (state.knowledgeIndex + 1) % knowledgeCards.length;
    showKnowledgeCard();
};

// 底部导航
document.querySelectorAll('.nav-item').forEach(item => {
    item.onclick = () => {
        let tab = item.dataset.tab;
        document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
        let panel = document.getElementById(tab + 'Panel');
        if(panel) panel.classList.add('active');
        // 切换面板时刷新对应内容
        if(tab === 'achievement') { renderAchievements(); renderMonsterDex(); }
        if(tab === 'journal') renderJournal();
    };
});

// 提醒
function initReminders(){
    if(state.reminders.water.enabled && Notification.permission==='granted'){
        setInterval(()=>{
            if(document.visibilityState==='visible') new Notification("喝水时间",{body:"喝一杯水，击退懒散魔",icon:"icon-192.png"});
        }, state.reminders.water.interval*60*1000);
    }
    if(state.reminders.sit.enabled && Notification.permission==='granted'){
        setInterval(()=>{
            let idle=Date.now()-state.lastActivity;
            if(idle>=state.reminders.sit.interval*60*1000) new Notification("久坐警报",{body:"站起来活动2分钟",icon:"icon-192.png"});
        }, 60*1000);
    }
}

// 久坐诅咒
setInterval(() => {
    if(document.visibilityState === 'visible'){
        let idle = Date.now() - state.lastActivity;
        let curseLimit = state.streak >= 21 ? 6 : 5;
        if(idle >= 30*60*1000 && state.blackDrops < curseLimit){
            state.blackDrops++;
            if(state.blackDrops === curseLimit-1) {
                showMsg('⚠️ 诅咒条即将满溢！',2000);
                showNarrative('curse');
                speakOnAction('curse');
            }
            if(state.blackDrops >= curseLimit){
                let lossRatio = state.streak >= 21 ? 0.07 : 0.1;
                if(state.curseResist){ lossRatio *= 0.5; state.curseResist = false; }
                let loss = Math.max(3, Math.floor(state.power * lossRatio));
                state.power = Math.max(0, state.power - loss); state.blackDrops = 0;
                showMsg(`💀 懒散魔攻击！魄力-${loss}`,2000);
            }
            updateUI(); saveState();
        }
    }
}, 60*1000);

window.addEventListener('devicemotion', (e) => {
    let acc = e.accelerationIncludingGravity;
    let delta = Math.abs(acc.x) + Math.abs(acc.y) + Math.abs(acc.z);
    if(delta > 25 && state.blackDrops > 0){
        state.blackDrops--;
        state.standTime = (state.standTime || 0) + 1;
        updateUI(); saveState(); checkChallenge();
        hapticFeedback();
        showMsg('🔄 摇一摇化解诅咒',500);
        state.lastActivity = Date.now();
    }
});

window.addEventListener('click', () => state.lastActivity = Date.now());

// ==========================================
//  成就系统
// ==========================================
function checkAchievements(){
    let awarded = false;
    achievementsDef.forEach(a => {
        if(!state.achievements.includes(a.id) && a.check(state)){
            state.achievements.push(a.id);
            addGold(a.reward);
            showMsg(`🏆 成就解锁：${a.name} +${a.reward}💰`,3000);
            confettiBurst();
            awarded = true;
        }
    });
    if(awarded) renderAchievements();
}

function renderAchievements(){
    let container = document.getElementById('achievementList');
    if(!container) return;
    container.innerHTML = achievementsDef.map(a => {
        let unlocked = state.achievements.includes(a.id);
        return `<div style="margin:4px 0; opacity:${unlocked?1:0.5}">${unlocked?'✅':'🔒'} ${a.name} - ${a.desc} (${a.reward}💰)</div>`;
    }).join('');
}

// ==========================================
//  粒子背景
// ==========================================
function createParticles() {
    const container = document.getElementById('particles');
    for (let i = 0; i < 30; i++) {
        let p = document.createElement('div');
        p.className = 'particle';
        p.style.left = Math.random() * 100 + '%';
        p.style.animationDelay = Math.random() * 8 + 's';
        p.style.animationDuration = (6 + Math.random() * 6) + 's';
        p.style.width = (2 + Math.random() * 4) + 'px';
        p.style.height = p.style.width;
        container.appendChild(p);
    }
}

// ==========================================
//  初始化
// ==========================================
function init() {
    createParticles();
    loadState();
    applyDayNightTheme();
    fetchWeather();
    generateDailyChallenge();
    renderOutfits();
    renderAchievements();
    renderMonsterDex();
    renderJournal();
    if(Notification.permission === 'default') Notification.requestPermission();
    initReminders();
    updateUI();

    // 💫 身份里程碑检测
    let newIdentities = checkIdentityMilestones(state);
    newIdentities.forEach(m => {
        showMsg(`👑 身份觉醒：${m.title} — ${m.msg}`, 4000);
        confettiBurst();
    });

    // 早上问候（使用身份叙事）
    let h = new Date().getHours();
    if (h >= 5 && h < 9) speakOnAction('morning');
    else if (h >= 21) speakOnAction('night');

    // 定时刷新天气（每小时）
    setInterval(fetchWeather, 60 * 60 * 1000);
    // 定时刷新昼夜
    setInterval(applyDayNightTheme, 10 * 60 * 1000);

    // 💫 页面关闭前自动保存（iOS PWA 尤其重要）
    window.addEventListener('beforeunload', () => saveState());
    window.addEventListener('pagehide', () => saveState());

    // 💫 iOS 适配：切回前台时补齐状态 + 显示待办提醒
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) {
            catchUpOnMissedTime(state);
            saveState(); updateUI();
            // 显示滞留提醒
            let now = Date.now();
            let idle = Math.floor((now - state.lastActivity) / 60000);
            if (idle >= 60) showMsg(`⏰ 你离开了 ${Math.floor(idle/60)} 小时，来喝杯水吧`, 3000);
        }
    });
}

init();