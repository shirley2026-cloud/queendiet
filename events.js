// ==========================================
//  随机事件 + 每日挑战
// ==========================================

function checkDailyEvent() {
    if (state.dailyEventTriggered) return;
    let today = new Date().toDateString();
    if (localStorage.getItem('lastEventDate') !== today && Math.random() < 0.6) {
        let filteredPool = eventPool.filter(ev => {
            if (ev.type === 'debuff' && Date.now() - lastDebuffTime < 86400000) return false;
            return true;
        });
        if (filteredPool.length === 0) filteredPool = eventPool;
        let ev = filteredPool[Math.floor(Math.random() * filteredPool.length)];
        ev.effect(state);
        showMsg(`✨ 随机事件：${ev.text}`, 3000);
        if (ev.type === 'debuff') lastDebuffTime = Date.now();
        localStorage.setItem('lastEventDate', today);
    }
    state.dailyEventTriggered = true;
    saveState();
}

// ==========================================
//  每日挑战
// ==========================================
function generateDailyChallenge() {
    let today = new Date().toDateString();
    if (localStorage.getItem('challengeDate') === today) {
        // 恢复已保存的挑战
        let saved = localStorage.getItem('currentChallenge');
        if (saved) state.dailyChallenge = JSON.parse(saved);
        return;
    }
    // 生成新挑战
    let challenge = challengePool[Math.floor(Math.random() * challengePool.length)];
    state.dailyChallenge = {
        text: challenge.text,
        reward: challenge.reward,
        check: challenge.check,
        type: challenge.type,
        completed: false
    };
    state.challengeProgress = 0;
    state.challengeStartKills = state.killCount;
    localStorage.setItem('challengeDate', today);
    localStorage.setItem('currentChallenge', JSON.stringify(state.dailyChallenge));
}

function checkChallenge() {
    if (!state.dailyChallenge || state.dailyChallenge.completed) return;
    let check = state.dailyChallenge.check(state);
    if (check) {
        state.dailyChallenge.completed = true;
        addGold(state.dailyChallenge.reward);
        showMsg(`🎯 每日挑战完成！+${state.dailyChallenge.reward}💰`, 2500);
        confettiBurst();
        saveState();
        updateUI();
    }
}