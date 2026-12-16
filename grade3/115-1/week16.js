import { initGoogleCourseAuth, createGoogleCourseProgress } from '../../shared/grade3-google-course.js?v=20261028-drafts';
import { initTypingChallenge } from '../../shared/typing-challenge.js?v=20261113-locator';
import { initTypingTools } from '../../shared/typing-tools.js?v=20261028-keyboard';
import { WEEK16_LEVELS, getWeek16KeyboardTarget } from './week16-content.mjs?v=20261212';

/* ===== 1. 本週課堂互動練習區（免登入、不寫入 localStorage、不干擾注音組字） ===== */
(() => {
    const stepCards = Array.from(document.querySelectorAll('[data-main-step]'));
    const countEl = document.getElementById('mission-count');
    const fillEl = document.getElementById('mission-fill');
    const total = stepCards.length;

    function updateMissionTracker() {
        const done = stepCards.filter((card) => card.classList.contains('is-done')).length;
        if (countEl) {
            countEl.textContent = done === total
                ? `太棒了！主線 ${total} / ${total} 步全部完成！`
                : `已完成 ${done} / ${total} 步`;
            countEl.classList.toggle('all-done', done === total);
        }
        if (fillEl) {
            fillEl.style.width = `${Math.round((done / total) * 100)}%`;
        }
    }

    function setStepDone(stepNum, isDone) {
        const card = document.querySelector(`[data-main-step="${stepNum}"]`);
        if (!card) return;
        card.classList.toggle('is-done', isDone);
        const btn = card.querySelector('.step-check-btn');
        if (btn) {
            btn.setAttribute('aria-pressed', String(isDone));
            btn.innerHTML = isDone
                ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> 已完成'
                : '<i class="fa-regular fa-circle-check" aria-hidden="true"></i> 我做完了';
        }
        updateMissionTracker();
    }

    stepCards.forEach((card) => {
        const btn = card.querySelector('.step-check-btn');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const nextDone = !card.classList.contains('is-done');
            setStepDone(card.dataset.mainStep, nextDone);
        });
    });

    const practiceState = new Map();
    const FULLWIDTH_NUM_RE = /[０-９]/;
    const FULLWIDTH_ALPHA_RE = /[Ａ-Ｚａ-ｚ]/;
    const BOPOMOFO_RE = /[ㄅ-ㄩˊˇˋ˙]/;

    const evaluators = {
        'park': (val) => {
            if (!val) return { state: 'idle', msg: '輸入 ㄍㄨㄥ＋空白鍵 再接 ㄩㄢˊ，打完兩個音再看字。' };
            if (val === '公園') return { state: 'pass', msg: '✓ 過關！打完整個詞，電腦就猜對「公園」了！' };
            return { state: 'warn', msg: '再讀一遍看看，要打出「公園」（ㄍㄨㄥ ㄩㄢˊ）喔！' };
        },
        'work': (val) => {
            if (!val) return { state: 'idle', msg: '再打一次 ㄍㄨㄥ＋空白鍵，這次接 ㄗㄨㄛˋ。' };
            if (val === '工作') return { state: 'pass', msg: '✓ 過關！同樣是 ㄍㄨㄥ，加上第二個音就變成「工作」！' };
            return { state: 'warn', msg: '再檢查一下，要打出「工作」（ㄍㄨㄥ ㄗㄨㄛˋ）喔！' };
        },
        'xiaoyu': (val) => {
            if (!val) return { state: 'idle', msg: '先打完四個音，不按 Enter，用 ← 移到第二格按 ↓ 選「宇」。' };
            if (val === '小宇來了') return { state: 'pass', msg: '🎉 過關！「來了」穩穩留在後面，名字也改成「小宇」了！' };
            if (val === '小雨來了') return { state: 'warn', msg: '👀 第二個字還是「雨」喔！清空重打，先別按 Enter，用 ← 回到第二格按 ↓ 選「宇」。' };
            if (/^小[魚餘與羽語]來了$/.test(val)) return { state: 'warn', msg: '🔊 聽聽看聲調！「宇」是三聲（ㄩˇ），不是二聲「魚（ㄩˊ）」喔，再選一次！' };
            return { state: 'warn', msg: '還沒完全一樣喔！目標是四個字「小宇來了」，記得留住後面的「來了」。' };
        },
        'bee': (val) => {
            if (!val) return { state: 'idle', msg: '打完 ㄇㄧˋ ㄈㄥ ㄈㄟ 先別按 Enter，回頭檢查是不是會飛的「蜜蜂」。' };
            if (val === '蜜蜂飛') return { state: 'pass', msg: '🎉 過關！你選對會飛的「蜜蜂」，「飛」也留住了！' };
            if (val === '密封飛') return { state: 'warn', msg: '👀 這是蓋盒子的「密封」喔！用 ← 回到「密」按 ↓ 換成「蜜蜂」。' };
            return { state: 'warn', msg: '再看一次目標：「蜜蜂飛」（三個字），中間要是會飛的「蜜蜂」喔！' };
        },
        'fullwidth': (val) => {
            if (!val) return { state: 'idle', msg: '在微軟注音「英」下按一次 Shift＋空白鍵，再打 12 試試看。' };
            if (val === '１２') return { state: 'pass', msg: '✓ 成功做出寬寬的全形「１２」！現在保留這格，到右邊那格救回來！' };
            if (BOPOMOFO_RE.test(val)) return { state: 'warn', msg: '👀 跑出注音了！先單按一下 Shift 切到「英」，再清空重試。' };
            if (val === '12') return { state: 'warn', msg: '現在還是瘦瘦的半形 12。確認右下角是微軟注音「英」（不是 ENG），按住 Shift 輕點一下空白鍵再試！' };
            return { state: 'warn', msg: '請在這格故意打出兩個全形數字「１２」。' };
        },
        'halfwidth': (val) => {
            if (!val) return { state: 'idle', msg: '再按一次 Shift＋空白鍵 切回半形，打出瘦瘦的 12。' };
            if (val === '12') return { state: 'pass', msg: '🎉 成功救回半形「12」！看左邊那格，舊的「１２」沒有自己變喔！' };
            if (BOPOMOFO_RE.test(val)) return { state: 'warn', msg: '👀 跑出注音了！先單按一下 Shift 切回「英」，清空再打 12。' };
            if (FULLWIDTH_NUM_RE.test(val)) return { state: 'warn', msg: '還是寬寬的全形喔！按住 Shift 輕點一下空白鍵，清空後再打 12 檢查！' };
            return { state: 'warn', msg: '請在這格打出半形數字「12」。' };
        },
        'label': (val) => {
            if (!val) return { state: 'idle', msg: '先確認中文「小宇的桌布」，再到字尾切「英」打半形 12。' };
            if (val === '小宇的桌布12') return { state: 'pass', msg: '🏆 任務完成！名字對了、數字也是半形，小宇一定很喜歡這張標籤！' };
            if (val === '小宇的桌布１２') return { state: 'warn', msg: '👀 中文全對，但後面的「１２」是全形！刪掉舊的 １２，按 Shift＋空白鍵切回半形再打 12！' };
            if (val === '小雨的桌布12' || val === '小雨的桌布１２') return { state: 'warn', msg: '👀 名字還是「小雨」喔！要改成宇宙的「宇」，數字也要是半形 12！' };
            if (FULLWIDTH_NUM_RE.test(val)) return { state: 'warn', msg: '偵測到全形數字喔！把寬數字刪掉，按 Shift＋空白鍵切回半形再打 12。' };
            return { state: 'warn', msg: '再核對委託單：小宇的桌布12（共 7 個字元，最後兩個是半形數字 12）。' };
        },
        'bonus-bee': (val) => {
            if (!val) return { state: 'idle', msg: '遮住提示自己試：保留前面的「我看」和後面的「飛」。' };
            if (val === '我看蜜蜂飛') return { state: 'pass', msg: '🌟 快手過關！「我看蜜蜂飛」五個字一次到位！' };
            if (val === '我看密封飛') return { state: 'warn', msg: '👀 中間還是「密封」喔！試著只把中間兩字換成「蜜蜂」。' };
            return { state: 'warn', msg: '再檢查一次目標：「我看蜜蜂飛」。' };
        },
        'bonus-label': (val) => {
            if (!val) return { state: 'idle', msg: '中文後面接半形小寫 a 和半形數字 12。' };
            if (val === '小宇的桌布a12') return { state: 'pass', msg: '🌟 快手過關！中文、半形字母 a 與半形數字 12 全部正確！' };
            if (FULLWIDTH_NUM_RE.test(val) || FULLWIDTH_ALPHA_RE.test(val)) return { state: 'warn', msg: '👀 裡面有全形字母或數字喔！切回半形後刪掉重打 a12。' };
            return { state: 'warn', msg: '目標是「小宇的桌布a12」（a 要小寫且半形，12 也要半形）。' };
        }
    };

    function syncStepAutoCheck(key) {
        if (key === 'park' || key === 'work') {
            if (practiceState.get('park') && practiceState.get('work')) setStepDone('1', true);
        } else if (key === 'xiaoyu' && practiceState.get('xiaoyu')) {
            setStepDone('2', true);
        } else if (key === 'bee' && practiceState.get('bee')) {
            setStepDone('3', true);
        } else if (key === 'fullwidth' || key === 'halfwidth') {
            if (practiceState.get('fullwidth') && practiceState.get('halfwidth')) setStepDone('4', true);
        } else if (key === 'label' && practiceState.get('label')) {
            setStepDone('5', true);
            if (typeof window.confetti === 'function') {
                window.confetti({ particleCount: 45, spread: 60, origin: { y: 0.72 } });
            }
        }
    }

    document.querySelectorAll('[data-practice-box]').forEach((box) => {
        const key = box.dataset.practiceBox;
        const input = box.querySelector('[data-practice-input]');
        const feedback = box.querySelector('[data-practice-feedback]');
        const clearBtn = box.querySelector('[data-practice-clear]');
        const evaluate = evaluators[key];
        if (!input || !feedback || !evaluate) return;

        let composing = false;

        function runCheck() {
            const val = input.value.trim();
            const res = evaluate(val);
            box.classList.toggle('is-pass', res.state === 'pass');
            box.classList.toggle('is-warn', res.state === 'warn');
            feedback.textContent = res.msg;
            const prevPass = practiceState.get(key) === true;
            const nowPass = res.state === 'pass';
            practiceState.set(key, nowPass);
            if (nowPass && !prevPass) syncStepAutoCheck(key);
        }

        input.addEventListener('compositionstart', () => { composing = true; });
        input.addEventListener('compositionend', () => { composing = false; runCheck(); });
        input.addEventListener('input', () => { if (!composing) runCheck(); });

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                input.value = '';
                composing = false;
                runCheck();
                input.focus();
            });
        }
    });
})();

/* ===== 2. 快手中英打六關＋全頁「看鍵盤圖」亮鍵連動 ===== */
const activity = { courseId: 'grade3-115-1', weekCode: '16', activityKey: 'typing_task_6' };
const levelsData = WEEK16_LEVELS.map(({ id, ans }) => ({ id, ans }));
const container = document.getElementById('typing-levels-container');
const practiceKeyboardTargets = {
    'park': () => ({ lang: 'zh', text: '公園', zhuyin: 'ㄍㄨㄥ ㄩㄢˊ' }),
    'work': () => ({ lang: 'zh', text: '工作', zhuyin: 'ㄍㄨㄥ ㄗㄨㄛˋ' }),
    'xiaoyu': () => ({ lang: 'zh', text: '小宇來了', zhuyin: 'ㄒㄧㄠˇ ㄩˇ ㄌㄞˊ ㄌㄜ˙' }),
    'bee': () => ({ lang: 'zh', text: '蜜蜂飛', zhuyin: 'ㄇㄧˋ ㄈㄥ ㄈㄟ' }),
    'fullwidth': () => '12',
    'halfwidth': () => '12',
    'label': (val) => val.startsWith('小宇的桌布')
        ? '12'
        : { lang: 'zh', text: '小宇的桌布', zhuyin: 'ㄒㄧㄠˇ ㄩˇ ㄉㄜ˙ ㄓㄨㄛ ㄅㄨˋ' },
    'bonus-bee': () => ({ lang: 'zh', text: '我看蜜蜂飛', zhuyin: 'ㄨㄛˇ ㄎㄢˋ ㄇㄧˋ ㄈㄥ ㄈㄟ' }),
    'bonus-label': (val) => val.startsWith('小宇的桌布')
        ? 'a12'
        : { lang: 'zh', text: '小宇的桌布', zhuyin: 'ㄒㄧㄠˇ ㄩˇ ㄉㄜ˙ ㄓㄨㄛ ㄅㄨˋ' }
};

let activeInput = document.querySelector('[data-practice-box="park"] [data-practice-input]') || null;
const tools = initTypingTools({
    keyboardGuide: true,
    getKeyboardTarget() {
        const practiceBox = activeInput?.closest?.('[data-practice-box]');
        if (practiceBox) {
            const key = practiceBox.dataset.practiceBox;
            const resolver = practiceKeyboardTargets[key];
            if (resolver) return resolver(activeInput.value.trim());
        }
        const id = Number(activeInput?.id.replace('input-level', '') ?? 1);
        const level = levelsData[id - 1] ?? levelsData[0];
        const prefix = activeInput?.value.slice(0, activeInput.selectionStart ?? 0) ?? '';
        const line = prefix.split('\n').length - 1;
        return getWeek16KeyboardTarget(level.ans.split('\n')[line] ?? '');
    }
});

const allGuideInputs = [
    ...document.querySelectorAll('[data-practice-input]'),
    ...container.querySelectorAll('input,textarea')
];
for (const input of allGuideInputs) {
    for (const event of ['focus', 'input', 'click', 'keyup', 'compositionend']) {
        input.addEventListener(event, () => {
            activeInput = input;
            tools?.refreshKeyboardGuide?.();
        });
    }
}
container.addEventListener('click', event => {
    if (event.target.closest('.typing-error-jump')) tools?.refreshKeyboardGuide?.();
});

const auth = await initGoogleCourseAuth({ courseId: activity.courseId }).catch(() => ({
    hasIdentity: () => false,
    getIdentity: () => null,
    getIdentityError: () => '網站身分暫時無法確認。可先使用離線練習，或請老師協助。'
}));
const store = createGoogleCourseProgress({ ...activity, total: levelsData.length, getIdentity: auth.getIdentity });

initTypingChallenge({
    ...activity,
    levelsData,
    errorLocator: true,
    draftOptions: { enabled: true, getSession: () => auth.getDraftSession?.() },
    progressAdapter: {
        async load() {
            if (!auth.hasIdentity()) return null;
            const progress = await store.load();
            if (!auth.hasIdentity()) return null;
            container.inert = false;
            for (const field of container.querySelectorAll('input,textarea,button')) field.disabled = false;
            return progress;
        },
        save(value) {
            return auth.hasIdentity() && !container.inert ? store.save(value) : false;
        }
    },
    progressMessages: {
        guestReady: auth.getIdentityError() || (auth.hasIdentity()
            ? '身分已確認，正在讀取第 16 週進度。'
            : '請先登入學校 Google 帳號，才能開始闖關並保存進度。')
    },
    levelEncouragements: {
        5: '完成前五關，努力樹長出一片葉子！',
        6: '完成魔王關，努力樹再開一朵花！'
    },
    celebrationContent: {
        title: '你完成了第 16 週中英打六關！',
        message: '你的努力樹長了一片葉，也開了一朵花。',
        buttonText: '看看我的努力樹',
        buttonHref: '/my-tree.html?course=grade3-115-1&returnTo=%2Fgrade3%2F115-1%2Fweek16.html'
    }
});
