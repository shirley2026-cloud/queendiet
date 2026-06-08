// ==========================================
//  天气系统（Open-Meteo免费API）
// ==========================================
async function fetchWeather() {
    if (!state.location) {
        // 尝试获取位置
        try {
            const pos = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
            });
            state.location = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        } catch (e) {
            // 默认北京
            state.location = { lat: 39.9, lon: 116.4 };
        }
    }
    try {
        let resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${state.location.lat}&longitude=${state.location.lon}&current_weather=true`);
        let data = await resp.json();
        let code = data.current_weather?.weathercode || 0;
        if (code <= 1) state.weather = 'clear';
        else if (code <= 3) state.weather = 'cloudy';
        else if (code <= 65) state.weather = 'rain';
        else state.weather = 'snow';
    } catch (e) {
        state.weather = 'clear';
    }
    applyWeatherEffects();
}

function applyWeatherEffects() {
    // 清除旧效果
    document.querySelectorAll('.rain-drop,.snow-flake').forEach(el => el.remove());

    if (state.weather === 'rain') {
        for (let i = 0; i < 50; i++) {
            let drop = document.createElement('div');
            drop.className = 'rain-drop';
            drop.style.left = Math.random() * 100 + '%';
            drop.style.animationDuration = (0.5 + Math.random()) + 's';
            drop.style.animationDelay = Math.random() * 2 + 's';
            document.body.appendChild(drop);
        }
        // 雨天运动奖励+20%
        state.rainBonus = true;
    } else if (state.weather === 'snow') {
        for (let i = 0; i < 30; i++) {
            let flake = document.createElement('div');
            flake.className = 'snow-flake';
            flake.style.left = Math.random() * 100 + '%';
            flake.style.animationDuration = (2 + Math.random() * 4) + 's';
            flake.style.animationDelay = Math.random() * 3 + 's';
            document.body.appendChild(flake);
        }
    }
}

// ==========================================
//  昼夜主题
// ==========================================
function applyDayNightTheme() {
    let h = new Date().getHours();
    document.body.classList.remove('dawn', 'day', 'dusk', 'night');
    if (h >= 5 && h < 8) document.body.classList.add('dawn');
    else if (h >= 8 && h < 17) document.body.classList.add('day');
    else if (h >= 17 && h < 20) document.body.classList.add('dusk');
    else document.body.classList.add('night');
}

// ==========================================
//  女王语音（Web Speech API）
// ==========================================
function queenSpeak(text) {
    if (!('speechSynthesis' in window)) return;
    // 取消当前正在播放的语音
    window.speechSynthesis.cancel();
    let utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.pitch = 0.8; // 低沉威严
    utterance.rate = 0.9;
    utterance.volume = 0.7;
    window.speechSynthesis.speak(utterance);
}

function speakOnAction(action) {
    let phrases = {
        'water': ['甘泉入喉，力量涌现。', '每一杯水，都是对懒散魔的宣战。'],
        'exercise': ['汗水是女王的勋章。', '身体在燃烧，懒散魔在颤抖。'],
        'weightNew': ['我又轻盈了一分。', '离目标更近了，继续前进。'],
        'curse': ['诅咒在侵蚀我…快行动！', '我不能被懒散魔控制…'],
        'monster': ['准备战斗！', '来吧，让你见识女王的力量！'],
        'morning': ['新的一天，新的战斗。', '晨曦已至，击退懒散魔！'],
        'night': ['星夜降临，好好休息。', '今日的汗水，明日的轻盈。']
    };
    let pool = phrases[action] || ['继续加油！'];
    queenSpeak(pool[Math.floor(Math.random() * pool.length)]);
}

// ==========================================
//  女王日记
// ==========================================
function generateJournalEntry() {
    let today = new Date().toDateString();
    // 检查今天是否已写日记
    if (state.journal.length > 0 && state.journal[state.journal.length-1].date === today) return;

    let curW = state.weightHistory[state.weightHistory.length-1].weight;
    let weightChange = state.lastWeight ? (curW - state.lastWeight).toFixed(1) : '0';
    let weightTrend = weightChange < 0 ? '下降了' : weightChange > 0 ? '上升了' : '保持';

    let content = `今天喝了${state.waterToday}杯水，`;
    content += state.exerciseDone ? '完成了运动打卡，' : '没有运动，';
    content += `体重${curW}kg（${weightTrend}${Math.abs(weightChange)}kg）。`;
    if (state.killCount > (state._lastKillCount || 0)) {
        content += `击败了${state.killCount - (state._lastKillCount||0)}只懒散魔！`;
    }
    content += state.streak >= 7 ? '连击天数持续增长，我感到力量在增强。' : '明天要继续加油！';

    state.journal.push({ date: today, content: content });
    state._lastKillCount = state.killCount;
    saveState();
}

// ==========================================
//  每周战报
// ==========================================
function generateWeeklyReport() {
    let weekData = state.weightHistory.slice(-7);
    if (weekData.length < 2) return '需要至少2次体重记录才能生成战报。';

    let startW = weekData[0].weight;
    let endW = weekData[weekData.length-1].weight;
    let change = (endW - startW).toFixed(1);
    let trend = change < 0 ? '📉 下降' : change > 0 ? '📈 上升' : '➡️ 持平';

    let totalWater = state.totalWaterCups - (state._lastWeekWater || 0);
    let totalKills = state.killCount - (state._lastWeekKills || 0);

    let report = `
📊 本周战报
━━━━━━━━━━━━
体重：${startW}kg → ${endW}kg
变化：${change}kg ${trend}
喝水：约${Math.max(0,totalWater)}杯
运动：${state.exerciseCount}次
击杀懒散魔：${Math.max(0,totalKills)}只
连击：${state.streak}天
━━━━━━━━━━━━
    `.trim();

    state._lastWeekWater = state.totalWaterCups;
    state._lastWeekKills = state.killCount;
    saveState();

    // 尝试分享
    if (navigator.share) {
        navigator.share({ title: '女王密令 · 本周战报', text: report }).catch(() => {});
    }
    return report;
}