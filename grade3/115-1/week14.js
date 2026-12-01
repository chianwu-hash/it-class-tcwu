import { initGoogleCourseAuth, createGoogleCourseProgress } from '../../shared/grade3-google-course.js?v=20261028-drafts';
import { initTypingChallenge } from '../../shared/typing-challenge.js?v=20261113-locator';
import { initTypingTools } from '../../shared/typing-tools.js?v=20261028-keyboard';
import { WEEK14_LEVELS, getWeek14KeyboardTarget } from './week14-content.mjs?v=20261201';

const activity = { courseId: 'grade3-115-1', weekCode: '14', activityKey: 'typing_task_6' };
const levelsData = WEEK14_LEVELS.map(({ id, ans }) => ({ id, ans }));
const container = document.getElementById('typing-levels-container');
let activeInput;
const tools = initTypingTools({
    keyboardGuide: true,
    getKeyboardTarget() {
        const id = Number(activeInput?.id.replace('input-level', '') ?? 1);
        const prefix = activeInput?.value.slice(0, activeInput.selectionStart ?? 0) ?? '';
        const line = prefix.split('\n').length - 1;
        return getWeek14KeyboardTarget(levelsData[id - 1].ans.split('\n')[line] ?? '');
    }
});
for (const input of container.querySelectorAll('input,textarea')) {
    for (const event of ['focus', 'input', 'click', 'keyup']) {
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
            ? '身分已確認，正在讀取第 14 週進度。'
            : '請先登入學校 Google 帳號，才能開始闖關並保存進度。')
    },
    levelEncouragements: {
        5: '完成前五關，努力樹長出一片葉子！',
        6: '完成魔王關，努力樹再開一朵花！'
    },
    celebrationContent: {
        title: '你完成了中英打六關！',
        message: '你的努力樹長了一片葉，也開了一朵花。',
        buttonText: '看看我的努力樹',
        buttonHref: '/my-tree.html?course=grade3-115-1&returnTo=%2Fgrade3%2F115-1%2Fweek14.html'
    }
});
