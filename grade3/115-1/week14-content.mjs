export const WEEK14_LEVELS = [
    { id: 1, lang: 'zh', title: '認識魚屋', ans: '巴拉告', source: '康軒國語第九課 p.92', hint: '三個字慢慢選。' },
    { id: 2, lang: 'en', title: '顏色小偵探', ans: 'brown', source: '翰林英語 Unit 4 p.65', hint: '切到英文，全部用小寫。' },
    { id: 3, lang: 'zh', title: '看看魚屋的底層', ans: '中空的大竹子', source: '康軒國語第九課 p.93', hint: '檢查「空」和「竹」有沒有選對。' },
    { id: 4, lang: 'en', title: '說出黃色', ans: "It's yellow.", source: '翰林英語 Unit 4 p.64', hint: '記得大寫 I、半形直撇號、空格和句點。' },
    {
        id: 5, lang: 'zh', title: '魚屋蓋好了',
        ans: '魚屋蓋好以後，大魚就會到這裡來找食物，上層的水生植物，讓牠們不被水鳥發現。',
        source: '康軒國語第九課 p.94',
        hint: '留意三個全形逗號和「牠們」的選字。'
    },
    {
        id: 6, lang: 'mixed', title: '魚屋的智慧 × 顏色小偵探',
        ans: "馬太鞍的「巴拉告」，讓我們看到阿美族先人的智慧。\nWhat color is it?\nIt's green.",
        source: '康軒國語第九課 p.94、翰林英語 Unit 4 p.64–65，教師跨科組題',
        hint: '打完中文再切英文，一行打完再換行。留意中文引號、英文問號和直撇號。'
    }
];

const readings = new Map([
    [WEEK14_LEVELS[0].ans, 'ㄅㄚ ㄌㄚ ㄍㄠˋ'],
    [WEEK14_LEVELS[2].ans, 'ㄓㄨㄥ ㄎㄨㄥ ㄉㄜ˙ ㄉㄚˋ ㄓㄨˊ ㄗ˙'],
    [WEEK14_LEVELS[4].ans, 'ㄩˊ ㄨ ㄍㄞˋ ㄏㄠˇ ㄧˇ ㄏㄡˋ ㄉㄚˋ ㄩˊ ㄐㄧㄡˋ ㄏㄨㄟˋ ㄉㄠˋ ㄓㄜˋ ㄌㄧˇ ㄌㄞˊ ㄓㄠˇ ㄕˊ ㄨˋ ㄕㄤˋ ㄘㄥˊ ㄉㄜ˙ ㄕㄨㄟˇ ㄕㄥ ㄓˊ ㄨˋ ㄖㄤˋ ㄊㄚ ㄇㄣ˙ ㄅㄨˋ ㄅㄟˋ ㄕㄨㄟˇ ㄋㄧㄠˇ ㄈㄚ ㄒㄧㄢˋ'],
    [WEEK14_LEVELS[5].ans.split('\n')[0], 'ㄇㄚˇ ㄊㄞˋ ㄢ ㄉㄜ˙ ㄅㄚ ㄌㄚ ㄍㄠˋ ㄖㄤˋ ㄨㄛˇ ㄇㄣ˙ ㄎㄢˋ ㄉㄠˋ ㄚ ㄇㄟˇ ㄗㄨˊ ㄒㄧㄢ ㄖㄣˊ ㄉㄜ˙ ㄓˋ ㄏㄨㄟˋ']
]);

export function getWeek14KeyboardTarget(text) {
    return readings.has(text) ? { lang: 'zh', text, zhuyin: readings.get(text) } : text;
}
