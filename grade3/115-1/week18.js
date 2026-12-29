import { initImageLightbox } from '../../shared/image-lightbox.js';
import { WEEK18_LEVELS, getWeek18KeyboardTarget } from './week18-content.mjs?v=20261229';

initImageLightbox();

/* ===== 1. 當堂視覺進度小幫手與一鍵複製（不使用 localStorage） ===== */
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

    // Each drawing has its own temporary checklist. Only the homework page confirms receipt.
    const choices = document.querySelectorAll('[data-choice]');
    const completed = { lantern: new Set(), rocket: new Set() };
    let theme = 'lantern';

    function renderStep(card) {
        const done = completed[theme].has(card.dataset.mainStep);
        card.classList.toggle('is-done', done);
        const btn = card.querySelector('.step-check-btn');
        btn.setAttribute('aria-pressed', String(done));
        btn.innerHTML = done
            ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i> 已完成'
            : '<i class="fa-regular fa-circle-check" aria-hidden="true"></i> 我做完了';
    }

    choices.forEach(button => button.addEventListener('click', () => {
        theme = button.dataset.choice;
        choices.forEach(el => el.setAttribute('aria-pressed', String(el === button)));
        document.querySelectorAll('[data-theme]').forEach(el => {
            el.hidden = el.dataset.theme !== theme;
        });
        stepCards.forEach(renderStep);
        updateMissionTracker();
    }));

    stepCards.forEach((card) => {
        const btn = card.querySelector('.step-check-btn');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const nextDone = !card.classList.contains('is-done');
            const steps = completed[theme];
            if (nextDone) steps.add(card.dataset.mainStep);
            else steps.delete(card.dataset.mainStep);
            renderStep(card);
            updateMissionTracker();
            if (nextDone && stepCards.every((c) => c.classList.contains('is-done')) && typeof window.confetti === 'function') {
                window.confetti({ particleCount: 45, spread: 60, origin: { y: 0.72 } });
            }
        });
    });

    async function copyText(text) {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const area = document.createElement('textarea');
        area.value = text;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
            if (!document.execCommand('copy')) throw new Error('複製失敗');
        } finally { area.remove(); }
    }

    const copyStatus = document.getElementById('copy-live-status');
    document.querySelectorAll('[data-copy-value]').forEach((btn) => {
        const value = btn.dataset.copyValue;
        const feedbackEl = btn.querySelector('[data-copy-feedback]');
        const defaultLabel = feedbackEl?.textContent || '';
        let timer = null;

        btn.addEventListener('click', async () => {
            try {
                await copyText(value);
                btn.classList.add('is-copied');
                if (feedbackEl) feedbackEl.textContent = '✓ 已複製！去小畫家按 Ctrl+V';
                if (copyStatus) copyStatus.textContent = `已複製「${value}」，可以回到小畫家按 Ctrl+V 貼上。`;
                clearTimeout(timer);
                timer = setTimeout(() => {
                    btn.classList.remove('is-copied');
                    if (feedbackEl) feedbackEl.textContent = defaultLabel;
                }, 2200);
            } catch {
                if (feedbackEl) feedbackEl.textContent = `請手動輸入 ${value}`;
                if (copyStatus) copyStatus.textContent = `無法自動複製，請手動輸入：${value}`;
            }
        });
    });
})();

/* ===== 2. 快手中英打六關 ===== */
const [{ initGoogleCourseAuth, createGoogleCourseProgress }, { initTypingChallenge }, { initTypingTools }] =
    await Promise.all([
        import('../../shared/grade3-google-course.js?v=20261028-drafts'),
        import('../../shared/typing-challenge.js?v=20261113-locator'),
        import('../../shared/typing-tools.js?v=20261028-keyboard')
    ]).catch(error => {
        document.getElementById('progress-status').textContent = '闖關暫時無法載入，請重新整理或展開下方離線練習。';
        throw error;
    });

const activity = { courseId: 'grade3-115-1', weekCode: '18', activityKey: 'typing_task_6' };
const levelsData = WEEK18_LEVELS.map(({ id, ans }) => ({ id, ans }));
const container = document.getElementById('typing-levels-container');
let activeInput;
const tools = initTypingTools({
    keyboardGuide: true,
    getKeyboardTarget() {
        const id = Number(activeInput?.id.replace('input-level', '') ?? 1);
        const level = levelsData[id - 1] ?? levelsData[0];
        const prefix = activeInput?.value.slice(0, activeInput.selectionStart ?? 0) ?? '';
        const line = prefix.split('\n').length - 1;
        return getWeek18KeyboardTarget(level.ans.split('\n')[line] ?? '');
    }
});
for (const input of container.querySelectorAll('input,textarea')) {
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
            ? '身分已確認，正在讀取第 18 週進度。'
            : '請先登入學校 Google 帳號，才能開始闖關並保存進度。')
    },
    levelEncouragements: {
        5: '完成前五關，努力樹長出一片葉子！',
        6: '完成魔王關，努力樹再開一朵花！'
    },
    celebrationContent: {
        title: '你完成了第 18 週中英打六關！',
        message: '你的努力樹長了一片葉，也開了一朵花。',
        buttonText: '看看我的努力樹',
        buttonHref: '/my-tree.html?course=grade3-115-1&returnTo=%2Fgrade3%2F115-1%2Fweek18.html'
    }
});
