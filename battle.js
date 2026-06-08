// ==========================================
//  战斗系统（属性挂钩 + Boss）
// ==========================================

function getAttackPower() {
    let base = 5;
    // 今日喝水加成
    base += state.waterToday * 1;
    // 运动完成大幅加成
    if (state.exerciseDone) base += 15;
    // 连击加成
    if (state.streak >= 7) base += 3;
    if (state.streak >= 21) base += 5;
    // 魅力加成（每20点+1攻击）
    base += Math.floor(state.charm / 20);
    // 健康值加成（健康>70时额外+3）
    if (state.health > 70) base += 3;
    return base;
}

function spawnMonster() {
    if (state.battleInProgress || state.monsterActive) return;
    if (state.energy <= 0) return; // 没体力不刷怪
    let today = new Date().toDateString();
    if (state.lastMonsterDate === today) return;

    // 诅咒值越高，出现概率越大（方向一）
    let curseLimit = state.streak >= 21 ? 6 : 5;
    let probability = (state.blackDrops / curseLimit) * 0.5;
    // 天气加成：阴天概率+10%
    if (state.weather === 'cloudy') probability += 0.1;

    if (Math.random() < probability) {
        state.monsterActive = true;
        // 选择怪物类型
        let monsterType = selectMonsterType();
        state.currentMonsterType = monsterType;
        state.monsterHP = monsterType === 'king' ? 120 : 30 + Math.floor(Math.random() * 40);
        state.bossBattle = monsterType === 'king';

        document.getElementById('monsterArea').style.display = 'block';
        document.getElementById('monsterSprite').textContent = monsterDexData.find(m => m.id === monsterType)?.emoji || '👾';
        showMsg(`🐉 ${monsterDexData.find(m=>m.id===monsterType)?.name||'懒散魔'}出现了！快点击它！`, 2000);
        saveState();

        // 60秒不点击自动消失
        setTimeout(() => {
            if (state.monsterActive && !state.battleInProgress) {
                document.getElementById('monsterArea').style.display = 'none';
                state.monsterActive = false;
                state.lastMonsterDate = today;
                showMsg('懒散魔溜走了...', 1500);
                saveState();
            }
        }, 60000);
    }
}

function selectMonsterType() {
    // Boss：体重新低时触发（方向三）
    if (state.bossBattle === false && state.lastWeight < state.lowestWeight) {
        return 'king';
    }
    // 普通怪物随机，但根据行为调整概率
    let roll = Math.random();
    if (state.dailyCalories > state.calorieBudget && roll < 0.3) return 'sweet'; // 超预算易出甜食魔
    if (!state.exerciseDone && roll < 0.5) return 'lazy'; // 没运动易出懒惰魔
    if (state.streak < 3 && roll < 0.4) return 'night'; // 连击低易出熬夜魔
    return 'normal';
}

function startBattle() {
    if (state.energy <= 0) { showMsg('体力不足，无法战斗！', 1000); return; }
    state.battleInProgress = true;
    state.monsterActive = false;
    state.energy--;
    document.getElementById('monsterArea').style.display = 'none';
    document.getElementById('battleModal').style.display = 'flex';

    // 设置战斗UI
    let monsterType = state.currentMonsterType || 'normal';
    let monsterData = monsterDexData.find(m => m.id === monsterType) || monsterDexData[0];
    document.getElementById('battleTitle').innerText = state.bossBattle ? '👑 懒散魔王降临！' : `${monsterData.emoji} ${monsterData.name}来袭！`;
    document.getElementById('battleMonster').textContent = monsterData.emoji;
    document.getElementById('battleMonsterHP').textContent = state.monsterHP;
    document.getElementById('battleMonsterHPBar').style.width = '100%';
    document.getElementById('battleTimer').textContent = state.bossBattle ? '15' : '10';
    document.getElementById('battleHint').innerText = getBattleHint(monsterType);

    let timeLeft = state.bossBattle ? 15 : 10;
    let maxHP = state.monsterHP;
    let battleTimer = setInterval(() => {
        timeLeft--;
        document.getElementById('battleTimer').textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(battleTimer);
            endBattle(false, maxHP);
        }
    }, 1000);
    window.battleTimer = battleTimer;
}

function getBattleHint(monsterType) {
    let atk = getAttackPower();
    let hint = `攻击力：${atk}（由喝水+运动决定）`;
    switch(monsterType) {
        case 'sweet': hint += ' | 弱点：喝水时攻击×2'; break;
        case 'lazy': hint += ' | 弱点：运动后暴击率+30%'; break;
        case 'night': hint += ' | 连击天数削弱它'; break;
        case 'king': hint += ' | 越接近目标体重越弱'; break;
    }
    return hint;
}

document.getElementById('attackBtn').onclick = () => {
    if (!state.battleInProgress) return;

    let damage = getAttackPower();
    let monsterType = state.currentMonsterType || 'normal';

    // 弱点加成
    if (monsterType === 'sweet' && state.waterToday >= state.waterTarget) damage *= 2;
    if (monsterType === 'lazy' && state.exerciseDone && Math.random() < 0.3) damage *= 3; // 暴击
    if (monsterType === 'night') damage += state.streak * 2;
    if (monsterType === 'king') {
        let curW = state.weightHistory[state.weightHistory.length-1].weight;
        damage += Math.max(0, Math.floor((72 - curW) * 0.5)); // 越轻伤害越高
    }

    state.monsterHP -= damage;
    if (state.monsterHP <= 0) {
        state.monsterHP = 0;
        clearInterval(window.battleTimer);
        endBattle(true);
        return;
    }

    document.getElementById('battleMonsterHP').textContent = state.monsterHP;
    let maxHP = state.bossBattle ? 120 : 70;
    document.getElementById('battleMonsterHPBar').style.width = (state.monsterHP / maxHP * 100) + '%';

    // 攻击特效
    let hit = document.createElement('div');
    hit.className = 'water-ripple';
    hit.style.left = (40 + Math.random() * 20) + '%';
    hit.style.top = (30 + Math.random() * 20) + '%';
    document.body.appendChild(hit);
    setTimeout(() => hit.remove(), 600);
    if (navigator.vibrate) navigator.vibrate(30);
};

function endBattle(won) {
    state.battleInProgress = false;
    document.getElementById('battleModal').style.display = 'none';
    let today = new Date().toDateString();
    state.lastMonsterDate = today;

    if (won) {
        state.killCount++;
        let monsterType = state.currentMonsterType || 'normal';
        monsterKillCounts[monsterType] = (monsterKillCounts[monsterType] || 0) + 1;

        let goldReward = 20 + Math.floor(Math.random() * 30);
        let powerReward = 10 + Math.floor(Math.random() * 15);
        addGold(goldReward);
        addPower(powerReward);
        state.blackDrops = Math.max(0, state.blackDrops - 2);

        if (state.bossBattle) {
            state.bossBattle = false;
            showMsg(`🎉 击败懒散魔王！+${goldReward}💰 +${powerReward}魄力`, 3000);
            confettiBurst();
        } else {
            showMsg(`🎉 击败懒散魔！+${goldReward}💰 +${powerReward}魄力，诅咒-2`, 2500);
        }
        checkAchievements();
        renderMonsterDex();
    } else {
        let loss = 5 + Math.floor(Math.random() * 10);
        state.power = Math.max(0, state.power - loss);
        state.blackDrops = Math.min(state.streak >= 21 ? 6 : 5, state.blackDrops + 1);
        showMsg(`💀 懒散魔逃走了！魄力-${loss}，诅咒+1`, 2000);
    }
    updateUI();
    saveState();
}

document.getElementById('monsterArea').onclick = () => {
    if (!state.monsterActive || state.battleInProgress) return;
    startBattle();
};

// 体力恢复：每小时恢复1点
setInterval(() => {
    if (state.energy < state.maxEnergy) {
        state.energy++;
        updateUI();
        saveState();
    }
}, 60 * 60 * 1000);

// 每10分钟检查是否刷怪
setInterval(() => {
    if (!state.battleInProgress && !state.monsterActive) spawnMonster();
}, 10 * 60 * 1000);