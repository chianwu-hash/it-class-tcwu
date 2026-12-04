export const WEEK15_LEVELS = [
    {
        "id": 1,
        "lang": "zh",
        "title": "狐狸兩兄弟",
        "ans": "大小狐狸兩兄弟",
        "source": "康軒國語三上第十課〈狐狸的故事〉p.108",
        "hint": "注意「狸」和「弟」的選字。"
    },
    {
        "id": 2,
        "lang": "en",
        "title": "文具總稱",
        "ans": "stationery",
        "source": "翰林 Here We Go! 1 Review 2 p.67",
        "hint": "文具的英文，全部小寫。"
    },
    {
        "id": 3,
        "lang": "zh",
        "title": "想出好辦法",
        "ans": "左思右想找妙計。",
        "source": "康軒國語三上第十課〈狐狸的故事〉p.110",
        "hint": "輸入完整句子，留意最後的全形句號。"
    },
    {
        "id": 4,
        "lang": "en",
        "title": "介紹我的書包",
        "ans": "This is my school bag. It's blue.",
        "source": "翰林 Here We Go! 1 Review 2〈My School Bag〉p.68，依圖選 blue",
        "hint": "檢查 This 和 It's 的大寫、空格、半形直撇號與句點。"
    },
    {
        "id": 5,
        "lang": "zh",
        "title": "烏鴉開口了",
        "ans": "烏鴉聽了心歡喜，開口一唱肉落地，才知不妙來不及。",
        "source": "康軒國語三上第十課〈狐狸的故事〉p.111",
        "hint": "三個分句連起來，檢查兩個全形逗號、「烏鴉」和「肉」。"
    },
    {
        "id": 6,
        "lang": "mixed",
        "title": "狐狸的祕密 × 我的文具",
        "ans": "萬里無雲好天氣，\n坐在樹下說祕密。\nThis is a pencil. It's green.\nThat is an eraser.\nIt's white. It's cool!",
        "source": "康軒國語三上第十課 p.108（第一、三行選段）；翰林 Here We Go! 1 Review 2 p.68，依圖選 green、eraser、white，教師跨科組題",
        "hint": "逐行輸入。兩行中文是課文選段，留意「祕」；英文切換大小寫，保留直撇號和五行換行。"
    }
];

const readings = new Map([
    [WEEK15_LEVELS[0].ans, 'ㄉㄚˋ ㄒㄧㄠˇ ㄏㄨˊ ㄌㄧˊ ㄌㄧㄤˇ ㄒㄩㄥ ㄉㄧˋ'],
    [WEEK15_LEVELS[2].ans, 'ㄗㄨㄛˇ ㄙ ㄧㄡˋ ㄒㄧㄤˇ ㄓㄠˇ ㄇㄧㄠˋ ㄐㄧˋ'],
    [WEEK15_LEVELS[4].ans, 'ㄨ ㄧㄚ ㄊㄧㄥ ㄌㄜ˙ ㄒㄧㄣ ㄏㄨㄢ ㄒㄧˇ ㄎㄞ ㄎㄡˇ ㄧˋ ㄔㄤˋ ㄖㄡˋ ㄌㄨㄛˋ ㄉㄧˋ ㄘㄞˊ ㄓ ㄅㄨˊ ㄇㄧㄠˋ ㄌㄞˊ ㄅㄨˋ ㄐㄧˊ'],
    [WEEK15_LEVELS[5].ans.split('\n')[0], 'ㄨㄢˋ ㄌㄧˇ ㄨˊ ㄩㄣˊ ㄏㄠˇ ㄊㄧㄢ ㄑㄧˋ'],
    [WEEK15_LEVELS[5].ans.split('\n')[1], 'ㄗㄨㄛˋ ㄗㄞˋ ㄕㄨˋ ㄒㄧㄚˋ ㄕㄨㄛ ㄇㄧˋ ㄇㄧˋ']
]);

export function getWeek15KeyboardTarget(text) {
    return readings.has(text) ? { lang: 'zh', text, zhuyin: readings.get(text) } : text;
}
