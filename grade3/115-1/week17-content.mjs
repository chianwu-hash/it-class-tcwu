export const WEEK17_LEVELS = [
    {
        "id": 1,
        "lang": "zh",
        "title": "模仿貓",
        "ans": "農場裡住著一隻黑貓",
        "source": "康軒國語三上第十二課〈模仿貓〉p.124",
        "hint": "先打完整個詞再檢查「農」、「場」和「隻」的選字。"
    },
    {
        "id": 2,
        "lang": "en",
        "title": "環遊世界打招呼",
        "ans": "Hello!",
        "source": "翰林 Here We Go! 1 Culture〈Say Hello to the World〉p.76",
        "hint": "注意 H 大寫，最後是半形驚嘆號（Shift＋1）。"
    },
    {
        "id": 3,
        "lang": "zh",
        "title": "看見大白鵝",
        "ans": "大白鵝在水裡游來游去。",
        "source": "康軒國語三上第十二課〈模仿貓〉p.125",
        "hint": "注意「鵝」和「游」的選字，句尾加上全形句號。"
    },
    {
        "id": 4,
        "lang": "en",
        "title": "世界各國的問候",
        "ans": "France, Spain, Japan and South Korea.",
        "source": "翰林 Here We Go! 1 Culture〈Say Hello to the World〉p.76–77",
        "hint": "國家名稱首字都要大寫，逗號後面記得空一格，最後加上句點。"
    },
    {
        "id": 5,
        "lang": "zh",
        "title": "認清自己，發揮特長",
        "ans": "只要認清自己，發揮特長，就能得到真正的掌聲。",
        "source": "康軒國語三上第十二課〈模仿貓〉p.127",
        "hint": "三個分句連起來，先打完常用詞再檢查「發揮」、「特長」與「掌聲」。"
    },
    {
        "id": 6,
        "lang": "mixed",
        "title": "模仿貓的發現 × 世界你好",
        "ans": "從那天起，\n牠發現自己也有許多優點。\nHello! Say hello to the world!\nBonjour! Konnichiwa!",
        "source": "康軒國語三上第十二課 p.127；翰林 Here We Go! 1 Culture p.76–77，教師跨科組題",
        "hint": "逐行輸入。兩行中文留意動物的「牠」與「優點」；兩行英文留意大小寫和半形驚嘆號。"
    }
];

const readings = new Map([
    [WEEK17_LEVELS[0].ans, 'ㄋㄨㄥˊ ㄔㄤˇ ㄌㄧˇ ㄓㄨˋ ㄓㄜ˙ ㄧ ㄓ ㄏㄟ ㄇㄠ'],
    [WEEK17_LEVELS[2].ans, 'ㄉㄚˋ ㄅㄞˊ ㄜˊ ㄗㄞˋ ㄕㄨㄟˇ ㄌㄧˇ ㄧㄡˊ ㄌㄞˊ ㄧㄡˊ ㄑㄩˋ'],
    [WEEK17_LEVELS[4].ans, 'ㄓˇ ㄧㄠˋ ㄖㄣˋ ㄑㄧㄥ ㄗˋ ㄐㄧˇ ㄈㄚ ㄏㄨㄟ ㄊㄜˋ ㄔㄤˊ ㄐㄧㄡˋ ㄋㄥˊ ㄉㄜˊ ㄉㄠˋ ㄓㄣ ㄓㄥˋ ㄉㄜ˙ ㄓㄤˇ ㄕㄥ'],
    [WEEK17_LEVELS[5].ans.split('\n')[0], 'ㄘㄨㄥˊ ㄋㄚˋ ㄊㄧㄢ ㄑㄧˇ'],
    [WEEK17_LEVELS[5].ans.split('\n')[1], 'ㄊㄚ ㄈㄚ ㄒㄧㄢˋ ㄗˋ ㄐㄧˇ ㄧㄝˇ ㄧㄡˇ ㄒㄩˇ ㄉㄨㄛ ㄧㄡ ㄉㄧㄢˇ']
]);

export function getWeek17KeyboardTarget(text) {
    return readings.has(text) ? { lang: 'zh', text, zhuyin: readings.get(text) } : text;
}
