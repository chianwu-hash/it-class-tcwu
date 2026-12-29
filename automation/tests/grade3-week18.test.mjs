import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEEK18_LEVELS, getWeek18KeyboardTarget } from '../../grade3/115-1/week18-content.mjs';
import { buildKeyboardGuideModel } from '../../shared/typing-guide-model.mjs';

const read = file => readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
const page = read('grade3/115-1/week18.html');

test('第 18 週兩個主題各有兩張可放大的原圖，保留簡化交件流程', () => {
    for (const theme of ['lantern', 'rocket']) {
        assert.ok(page.includes('data-choice="' + theme + '"'));
        for (const variant of ['basic', 'bonus']) {
            const url = 'images/week18/' + theme + '-' + variant + '.webp';
            assert.ok(page.includes('href="' + url + '" data-image-lightbox'));
            assert.ok(page.includes('src="' + url + '"'));
            assert.equal(read('grade3/115-1/' + url).slice(8, 12), 'WEBP');
        }
    }
    assert.equal(page.match(/class="guide-panel[ "]/g).length, 4);
    assert.match(page, /圖片[\s\S]*檔名不用打[\s\S]*未命名.png[\s\S]*確認上傳交作業[\s\S]*已繳交・待評/);
    assert.ok(page.includes('href="homework.html"'));
});

test('六關教材、離線練習與教案一致，每行的鍵盤提示可用', () => {
    const plan = read('grade3/LessonPlan/115-1/Week 18.md');
    const answers = [...plan.matchAll(/ans: (".*?") }/g)].map(m => JSON.parse(m[1]));
    assert.equal(answers.length, 6);
    assert.deepEqual(WEEK18_LEVELS.map(l => l.ans), answers);
    assert.deepEqual([...page.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(m => m[1]), answers.concat(answers));
    for (const { id, ans } of WEEK18_LEVELS) {
        assert.ok(page.includes('id="target-level' + id + '">' + ans + '</pre>'));
        for (const text of ans.split('\n')) {
            const target = getWeek18KeyboardTarget(text);
            const guide = buildKeyboardGuideModel(typeof target === 'string' ? { lang: 'en', text } : target);
            assert.equal(guide.warning, '', text);
            assert.equal(guide.items.map(i => i.char).join(''), text);
            assert.ok(guide.items.every(i => i.kind === 'punct' || i.keys.length > 0), text);
        }
    }
});
