// ==========================================
//  UI 更新 & 渲染
// ==========================================

function updateUI() {
    document.getElementById('powerVal').innerText = state.power;
    document.getElementById('charmVal').innerText = state.charm;
    document.getElementById('healthVal').innerText = state.health;
    document.getElementById('streakDays').innerText = state.streak;
    document.getElementById('shieldCount').innerText = state.shields;
    document.getElementById('goldCoin').innerText = state.gold;
    document.getElementById('waterToday').innerText = state.waterToday;
    document.getElementById('waterTarget').innerText = state.waterTarget;
    document.getElementById('exerciseStatus').innerText = state.exerciseDone ? '✅ 完成' : '未完成';
    document.getElementById('exerciseCheck').innerText = state.exerciseDone ? '●' : '○';
    document.getElementById('killCount').innerText = state.killCount;
    document.getElementById('killCountProfile').innerText = state.killCount;
    document.getElementById('energyVal').innerText = state.energy;
    document.getElementById('vacationLeft').innerText = state.vacationLeft;
    document.getElementById('skullCount').innerText = state.killCount;
    document.getElementById('wardrobeCount').innerText = state.outfits.owned.length;

    let wp = state.waterToday / state.waterTarget * 100;
    document.getElementById('waterProgressFill').style.width = wp + '%';
    let curW = state.weightHistory[state.weightHistory.length-1].weight;
    let percent = ((72 - state.lowestWeight) / (72 - 60)) * 100;
    percent = Math.min(100, Math.max(0, percent));
    document.getElementById('weightProgressFill').style.width = percent + '%';
    document.getElementById('currentWeight').innerText = curW.toFixed(1);
    document.getElementById('weightRemain').innerText = Math.max(0, curW - 60).toFixed(1);

    let msgs = getTimeBasedMessages();
    document.getElementById('storyText').innerText = msgs[Math.floor(Math.random()*msgs.length)];

    // 女王形象
    let img = document.getElementById('queenImage');
    img.onerror = function(){
        this.src = `images/queen/queen_${Math.min(72,Math.max(55,Math.round(curW)))}kg.png`;
        this.onerror = function(){ this.src = 'data:image/svg+xml,...'; };
    };
    if(state.currentOutfit){
        let o = outfitsList.find(o => o.id === state.currentOutfit);
        img.src = `images/queen/${o.img}`;
        let diff = curW - state.standardOutfitWeight;
        diff = Math.min(15, Math.max(-10, diff));
        img.style.filter = `blur(${diff>0?diff*0.08:0}px) brightness(${1-diff*0.01})`;
    } else {
        let kg = Math.round(curW); kg = Math.min(72, Math.max(55, kg));
        img.src = `images/queen/queen_${kg}kg.png`; img.style.filter = 'none';
    }
    if(state.streak >= 7) img.classList.add('streak-glow');
    else img.classList.remove('streak-glow');

    let curseLimit = state.streak >= 21 ? 6 : 5;
    document.getElementById('curseCount').innerText = `${state.blackDrops}/${curseLimit}`;
    if(state.blackDrops >= curseLimit) {
        document.body.classList.add('curse-active');
        img.classList.add('curse-warning');
        animateQueen('cursed');
    } else {
        document.body.classList.remove('curse-active');
        img.classList.remove('curse-warning');
    }
    if(state.streak >= 7) document.getElementById('queenHalo').classList.add('active');
    else document.getElementById('queenHalo').classList.remove('active');

    let emoji = '😐';
    if(state.blackDrops >= curseLimit-1) emoji = '😫';
    else if(state.streak >= 7) emoji = '😊';
    else if(state.waterToday >= state.waterTarget && state.exerciseDone) emoji = '😌';
    document.getElementById('emotionBadge').innerText = emoji;

    document.getElementById('skill7').innerText = state.streak>=7?'✅':'❌';
    document.getElementById('skill14').innerText = state.streak>=14?'✅':'❌';
    document.getElementById('skill21').innerText = state.streak>=21?'✅':'❌';
    document.getElementById('skill30').innerText = state.streak>=30?'✅':'❌';

    state.calorieBudget = Math.round(1600 + (curW - 60) * 25);
    document.getElementById('calBudget').innerText = state.calorieBudget;
    document.getElementById('calToday').innerText = state.dailyCalories;

    drawWeightChart();
    renderBadgeWall();
    renderDailyChallenge();
    showKnowledgeCard();
    updateTitleBadge();
    // 💫 进化系统 v2
    renderProcessScore();
    renderMicroHabit();
    renderContracts();
    renderExperiment();
    renderAnchors();
    renderAlly();
    renderIdentityMilestones();
}

function drawWeightChart(){
    let c = document.getElementById('weightCanvas'); if(!c) return;
    let ctx = c.getContext('2d'); let w = c.width, h = c.height;
    ctx.clearRect(0,0,w,h);
    if(state.weightHistory.length < 2) return;
    let recent = state.weightHistory.slice(-7);
    let weights = recent.map(d => d.weight);
    let minW = Math.min(...weights)-0.5, maxW = Math.max(...weights)+0.5;
    let stepX = w / (weights.length-1);
    ctx.beginPath(); ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
    for(let i=0;i<weights.length;i++){
        let x = i*stepX, y = h - ((weights[i]-minW)/(maxW-minW))*h;
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        ctx.fillStyle = "#ec4899"; ctx.fillRect(x-2,y-2,4,4);
    }
    ctx.stroke();
}

function updateTitleBadge(){
    let badge = document.getElementById('titleBadge');
    // 优先使用身份系统称号
    let identity = getIdentity(state.streak);
    badge.innerText = identity.title;
}

function getTimeBasedMessages(){
    let h = new Date().getHours();
    if(h >= 5 && h < 8) return ["晨曦微露，击退懒散魔！","清晨的第一杯水，唤醒女王之力。","新的一天，新的战斗。"];
    if(h >= 8 && h < 17) return ["白昼之光，懒散魔无处遁形！","女王在日光下更加闪耀。","喝水、运动、保持活力！"];
    if(h >= 17 && h < 20) return ["黄昏时分，回顾今天的战绩。","夕阳下的女王格外美丽。","再坚持一下，目标就在前方。"];
    return ["星夜中女王依然坚守。","夜晚是修复身体的时间。","好梦，明天的女王会更强大。"];
}

// ==========================================
//  女王动画
// ==========================================
function animateQueen(action) {
    const container = document.getElementById('queenContainer');
    container.classList.add(action);
    setTimeout(() => container.classList.remove(action), 1500);
}

// ==========================================
//  徽章墙
// ==========================================
function renderBadgeWall() {
    let wall = document.getElementById('badgeWall');
    wall.innerHTML = achievementsDef.slice(0,8).map(a => {
        let unlocked = state.achievements.includes(a.id);
        return `<div class="badge-icon ${unlocked?'unlocked':'locked'}" title="${a.name}">${a.icon}</div>`;
    }).join('');
}

// ==========================================
//  里程碑特效
// ==========================================
function milestoneFlash() {
    let fill = document.getElementById('weightProgressFill');
    fill.classList.add('pulse');
    setTimeout(() => fill.classList.remove('pulse'), 2000);
    confettiBurst();
}

function confettiBurst() {
    const container = document.getElementById('confetti-container');
    const colors = ['#f59e0b','#ec4899','#3b82f6','#10b981','#ef4444','#a855f7'];
    for (let i = 0; i < 50; i++) {
        let conf = document.createElement('div');
        conf.className = 'confetti';
        conf.style.left = Math.random() * 100 + '%';
        conf.style.background = colors[Math.floor(Math.random()*colors.length)];
        conf.style.animationDelay = Math.random() * 0.5 + 's';
        container.appendChild(conf);
        setTimeout(() => conf.remove(), 2500);
    }
}

// ==========================================
//  每日挑战渲染
// ==========================================
function renderDailyChallenge() {
    let div = document.getElementById('dailyChallenge');
    if(!state.dailyChallenge) { div.style.display = 'none'; return; }
    div.style.display = 'block';
    document.getElementById('challengeText').innerText = state.dailyChallenge.text;
    document.getElementById('challengeReward').innerText = `奖励: ${state.dailyChallenge.reward}💰`;
    let fill = document.getElementById('challengeProgressFill');
    let check = state.dailyChallenge.check(state);
    fill.style.width = check ? '100%' : '0%';
    if(check && !state.dailyChallenge.completed) {
        state.dailyChallenge.completed = true;
        addGold(state.dailyChallenge.reward);
        showMsg(`🎯 挑战完成！+${state.dailyChallenge.reward}💰`, 2000);
    }
}

// ==========================================
//  知识卡片
// ==========================================
function showKnowledgeCard() {
    document.getElementById('knowledgeText').innerText = knowledgeCards[state.knowledgeIndex];
    document.getElementById('knowledgeIndex').innerText = `${state.knowledgeIndex+1}/${knowledgeCards.length}`;
}

// ==========================================
//  图鉴渲染
// ==========================================
function renderMonsterDex() {
    let container = document.getElementById('monsterDex');
    container.innerHTML = monsterDexData.map(m => {
        let count = monsterKillCounts[m.id] || 0;
        return `<div style="margin:4px 0; display:flex; align-items:center; gap:8px;">
            <span>${m.emoji}</span>
            <span>${m.name} ×${count}</span>
            <span style="font-size:0.6rem; color:var(--text-muted);">${m.desc}</span>
        </div>`;
    }).join('');
}

// ==========================================
//  日记渲染
// ==========================================
function renderJournal() {
    let container = document.getElementById('journalEntries');
    if(state.journal.length === 0) {
        container.innerHTML = '<p style="color:var(--text-muted);">还没有日记，开始你的冒险吧！</p>';
        return;
    }
    container.innerHTML = state.journal.slice(-14).reverse().map(entry => {
        return `<div style="margin:8px 0; padding:8px; background:rgba(255,255,255,0.03); border-radius:12px;">
            <div style="font-size:0.7rem; color:var(--text-muted);">${entry.date}</div>
            <div style="font-size:0.8rem;">${entry.content}</div>
        </div>`;
    }).join('');
}

// ==========================================
//  💫 进化系统 v2 渲染
// ==========================================

// 1. 今日选择得分
function renderProcessScore() {
    let score = calculateProcessScore(state);
    let el = document.getElementById('scoreGrade');
    if (!el) return;
    el.textContent = score.grade;
    el.style.color = score.gradeColor;
    document.getElementById('scoreValue').textContent = score.total;
    document.getElementById('scoreMax').textContent = score.max;
    let fill = document.getElementById('scoreProgressFill');
    fill.style.width = score.percent + '%';
    fill.style.background = score.grade === 'S' ? 'linear-gradient(90deg,#f59e0b,#ec4899)' :
                            score.grade === 'A' ? 'linear-gradient(90deg,#f59e0b,#f59e0b)' :
                            score.grade === 'B' ? '#ec4899' : '#ef4444';
    let detailsEl = document.getElementById('scoreDetails');
    detailsEl.innerHTML = score.items.map(it =>
        `<div class="score-detail-item">
            <span class="sdi-icon">${it.icon}</span>
            <span class="sdi-label">${it.label}</span>
            <span class="sdi-bar"><span class="sdi-fill" style="width:${(it.score/it.max*100)}%;background:${it.score >= it.max*0.8 ? '#10b981' : it.score >= it.max*0.5 ? '#f59e0b' : '#ef4444'};"></span></span>
            <span style="min-width:28px;text-align:right;">${it.detail}</span>
        </div>`
    ).join('');
}

// 2. 微习惯
function renderMicroHabit() {
    let r = checkMicroHabit(state);
    let t = r.target;
    let emoji = getMicroHabitEmoji(state.microHabitLevel || 1);
    document.getElementById('microEmoji').textContent = emoji;
    document.getElementById('microLevel').textContent = state.microHabitLevel || 1;
    document.getElementById('microTarget').textContent = t.label;
    let status = document.getElementById('microStatus');
    if (state.microHabitDone) {
        status.textContent = '✅ 已完成';
        status.className = 'micro-status done';
    } else {
        status.textContent = '进行中';
        status.className = 'micro-status';
    }
    // 计算完成进度
    let doneCount = 0, totalCount = 0;
    if (state.waterToday >= t.water) doneCount++; totalCount++;
    if (t.exercise === 0 || (state.exerciseDone && (state.exerciseDuration||0) >= t.exercise)) { if (t.exercise > 0) doneCount++; }
    if (t.exercise > 0) totalCount++;
    if (t.stand === 0 || (state.standTime||0) >= t.stand) { if (t.stand > 0) doneCount++; }
    if (t.stand > 0) totalCount++;
    if (!t.meal || state.dailyCalories > 0) { if (t.meal) doneCount++; }
    if (t.meal) totalCount++;
    let pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : (state.microHabitDone ? 100 : 0);
    document.getElementById('microProgressFill').style.width = Math.min(100, pct) + '%';
    let streak = state.microHabitStreak || 0;
    document.getElementById('microStreak').textContent = streak;
    document.getElementById('microNext').textContent = Math.max(1, 3 - streak);
}

// 3. 承诺合约
function renderContracts() {
    renderContractPreview();
    renderContractSection();
}

function renderContractPreview() {
    let preview = document.getElementById('contractPreview');
    let active = getActiveContracts(state);
    if (active.length === 0) { preview.style.display = 'none'; return; }
    preview.style.display = 'block';
    document.getElementById('contractPreviewList').innerHTML = active.map(c =>
        `<div class="contract-preview-item">📜 ${c.label} · <span style="color:var(--gold-amber);">${c.stake}💰</span> · ${state.gold >= c.stake ? '💰足够' : '💰不足'}</div>`
    ).join('');
}

function renderContractSection() {
    let container = document.getElementById('contractTypes');
    if (!container) return;
    let today = new Date().toISOString().slice(0, 10);
    container.innerHTML = CONTRACT_TYPES.map(ct => {
        let active = (state.contracts||[]).find(c => c.type === ct.id && c.date === today && !c.settled);
        let done = active ? ct.check(state) : false;
        return `<button class="contract-type-btn ${active?'selected':''} ${done?'done':''}" data-type="${ct.id}">
            ${done ? '✅' : '📜'} ${ct.label} · ${ct.defaultStake}💰 ${active ? (done?'(已完成)':'(进行中)') :''}
        </button>`;
    }).join('');
    // 显示活跃合约
    let activeEl = document.getElementById('activeContracts');
    let active = getActiveContracts(state);
    if (active.length > 0) {
        activeEl.innerHTML = active.map(c =>
            `<div class="active-contract-item"><span>📜 ${c.label}</span><span style="color:var(--gold-amber);">-${c.stake}💰 ${c.done ? '✅ 已完成' : '⏳ 进行中'}</span></div>`
        ).join('');
    } else {
        activeEl.innerHTML = '<div style="font-size:0.65rem;color:var(--text-muted);">暂无活跃合约</div>';
    }
}

// 4. 科学实验
function renderExperiment() {
    if (!state.activeExperiment) {
        // 显示可选实验列表
        let avail = getAvailableExperiments(state);
        let sel = document.getElementById('experimentSelect');
        if (sel) {
            if (avail.length === 0) {
                sel.innerHTML = '<div style="font-size:0.7rem;color:var(--text-muted);">已参与全部实验</div>';
            } else {
                sel.innerHTML = '<div style="font-size:0.65rem;color:var(--text-muted);margin-bottom:6px;">选择本周实验：</div>' +
                    avail.map(e => `<div class="exp-select-item" data-exp="${e.id}">
                        <div class="exp-name">🧪 ${e.name}</div>
                        <div class="exp-desc">${e.desc}</div>
                    </div>`).join('');
                // 绑定点击事件（只绑一次）
                sel.querySelectorAll('.exp-select-item').forEach(el => {
                    el.onclick = () => {
                        let id = el.dataset.exp;
                        startExperiment(state, id);
                        saveState(); updateUI();
                        showMsg(`🔬 开始实验：${id}`, 1500);
                    };
                });
            }
        }
        document.getElementById('experimentActive').innerHTML = '';
        return;
    }
    // 显示活跃实验
    let result = checkExperiment(state);
    let sel = document.getElementById('experimentSelect');
    if (sel) sel.innerHTML = '';
    let actEl = document.getElementById('experimentActive');
    if (result) {
        let barColor = result.percent >= 70 ? '#10b981' : result.percent >= 40 ? '#f59e0b' : '#ef4444';
        actEl.innerHTML = `<div class="exp-active-card">
            <div class="exp-name">🧪 ${result.def.name}</div>
            <div class="exp-desc">${result.def.desc}</div>
            <div style="margin:6px 0;height:6px;border-radius:3px;background:rgba(255,255,255,0.12);overflow:hidden;">
                <div style="height:100%;width:${result.percent}%;background:${barColor};border-radius:3px;transition:width 0.4s;"></div>
            </div>
            <div class="exp-progress">本周进度：${result.weekDone}/${result.weekTotal} 天 (${result.percent}%)</div>
            <div style="font-size:0.6rem;color:var(--text-muted);margin-top:4px;">
                ${result.todayDone ? '✅ 今日已完成' : '⏳ 今日尚未完成'}
                ${result.weekTotal >= 7 ? (result.percent >= 70 ? '🎉 实验成功！' : '📊 实验结束') : `还差 ${7-result.weekTotal} 天`}
            </div>
            ${result.weekTotal >= 7 ? `<button class="small-btn primary" id="completeExpBtn" style="margin-top:6px;">✅ 完成实验并选择新实验</button>` : ''}
        </div>`;
        // 绑定完成实验按钮
        let completeBtn = document.getElementById('completeExpBtn');
        if (completeBtn) {
            completeBtn.onclick = () => {
                if (!state.completedExperiments) state.completedExperiments = [];
                state.completedExperiments.push({
                    id: state.activeExperiment.id,
                    name: state.activeExperiment.name,
                    startDate: state.activeExperiment.startDate,
                    endDate: new Date().toISOString().slice(0, 10),
                    data: state.activeExperiment.dailyLogs
                });
                state.activeExperiment = null;
                saveState(); updateUI();
                showMsg('🧪 实验已完成，可以开始新实验了', 2000);
            };
        }
    }
    }
}

// 5. 习惯锚点
function renderAnchors() {
    let container = document.getElementById('anchorList');
    if (!container) return;
    let anchors = state.anchors || [];
    if (anchors.length === 0) {
        container.innerHTML = '<div style="font-size:0.65rem;color:var(--text-muted);padding:4px 0;">还没有习惯锚点。添加一个试试：</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:4px;">' +
            ANCHOR_SUGGESTIONS.map(a =>
                `<button class="small-btn anchor-suggestion" data-trigger="${a.trigger}" data-time="${a.time}" data-action="${a.action}" data-type="${a.type}">${a.trigger} → ${a.action}</button>`
            ).join('') + '</div>';
        return;
    }
    container.innerHTML = anchors.map((a, i) =>
        `<div class="anchor-item">
            <span class="anchor-time">${a.time}</span>
            <span class="anchor-action">${a.trigger} → ${a.action}</span>
            <span style="font-size:0.6rem;">${a.enabled ? '🟢' : '🔴'}</span>
            <button class="anchor-del" data-idx="${i}">✕</button>
        </div>`
    ).join('');
    // 绑定删除
    container.querySelectorAll('.anchor-del').forEach(btn => {
        btn.onclick = () => {
            let idx = parseInt(btn.dataset.idx);
            state.anchors.splice(idx, 1);
            saveState(); updateUI();
        };
    });
    // 绑定建议按钮
    container.querySelectorAll('.anchor-suggestion').forEach(btn => {
        btn.onclick = () => {
            if (!state.anchors) state.anchors = [];
            state.anchors.push({
                trigger: btn.dataset.trigger,
                time: btn.dataset.time,
                action: btn.dataset.action,
                type: btn.dataset.type,
                enabled: true
            });
            saveState(); updateUI();
            showMsg('🔗 习惯锚点已添加', 1000);
        };
    });
}

// 6. 异步结对
function renderAlly() {
    let statusEl = document.getElementById('allyStatus');
    if (!statusEl) return;
    let myCode = generateAllyCode(state);
    statusEl.innerHTML = `我的结盟码：<code style="background:rgba(255,255,255,0.1);padding:2px 6px;border-radius:6px;font-size:0.65rem;">${myCode.slice(0,12)}...</code>`;
    let displayEl = document.getElementById('allyDataDisplay');
    if (state.allyData) {
        let ad = state.allyData;
        let name = state.allyName || '盟友';
        let today = new Date().toISOString().slice(0, 10);
        let isToday = ad.date === today;
        displayEl.innerHTML = `<div class="ally-partner-card">
            <div class="ally-header">
                <span class="ally-name">🤝 ${name}</span>
                <span class="ally-date">${ad.date} ${isToday ? '🟢 今日' : '🟡'}</span>
            </div>
            <div class="ally-stats">
                <span class="ally-stat">💧 ${ad.waterDone ? '✅' : '❌'}</span>
                <span class="ally-stat">🏃 ${ad.exerciseDone ? '✅' : '❌'}</span>
                <span class="ally-stat">⚔️ ×${ad.killCount}</span>
                <span class="ally-stat">🔥 ${ad.streak}天</span>
            </div>
        </div>`;
    } else {
        displayEl.innerHTML = '<div style="font-size:0.65rem;color:var(--text-muted);">导入盟友的结盟码即可查看对方今日状态</div>';
    }
}

// 7. 身份里程碑
function renderIdentityMilestones() {
    let container = document.getElementById('identityMilestonesDisplay');
    if (!container) return;
    let current = getIdentity(state.streak);
    container.innerHTML = '<div style="margin-bottom:6px;">当前身份：<strong style="color:var(--gold-amber);">' + current.title + '</strong></div>' +
        IDENTITY_MILESTONES.map(m => {
            let unlocked = (state.identityMilestones||[]).includes(m.threshold) || m.threshold === 0;
            let isCurrent = m.threshold === current.threshold;
            return `<div class="identity-milestone ${unlocked ? 'unlocked' : 'locked'}">
                <span class="im-icon">${unlocked ? (isCurrent ? '👑' : '✅') : '🔒'}</span>
                <span class="im-title">${m.title}</span>
                <span class="im-days">${m.threshold === 0 ? '初始' : `${m.threshold}天连击`}</span>
                ${isCurrent ? '<span style="font-size:0.55rem;color:#10b981;">当前</span>' : ''}
            </div>`;
        }).join('');
}