export const WEEK16_LEVELS = [
    {
        "id": 1,
        "lang": "zh",
        "title": "巨人的花園",
        "ans": "巨人的花園",
        "source": "康軒國語三上第十一課〈巨人的花園〉p.116",
        "hint": "留意「的」是輕聲，先打完「花園」再檢查選字。"
    },
    {
        "id": 2,
        "lang": "en",
        "title": "最喜愛的物品",
        "ans": "favorite",
        "source": "翰林 Here We Go! 1 Final Review p.79",
        "hint": "最喜愛的英文，全部小寫。"
    },
    {
        "id": 3,
        "lang": "zh",
        "title": "一座大花園",
        "ans": "有一個巨人，他蓋了一座大花園。",
        "source": "康軒國語三上第十一課〈巨人的花園〉p.117",
        "hint": "先打完詞再確認選字，留意「蓋」、「座」和全形逗號、句號。"
    },
    {
        "id": 4,
        "lang": "en",
        "title": "自我介紹",
        "ans": "My name is Marie. I'm 9 years old.",
        "source": "翰林 Here We Go! 1 Final Review〈Me and My Favorite Thing〉p.78",
        "hint": "檢查 My、Marie、I'm 的大寫、半形直撇號，還有半形數字 9。"
    },
    {
        "id": 5,
        "lang": "zh",
        "title": "春天又回來了",
        "ans": "這時百花盛開，鳥語花香，春天隨著孩子們的笑聲，又回到花園裡來了。",
        "source": "康軒國語三上第十一課〈巨人的花園〉p.119",
        "hint": "四個分句連起來，先打完常用詞再檢查「盛開」、「隨著」和三個全形逗號。"
    },
    {
        "id": 6,
        "lang": "mixed",
        "title": "花園變熱鬧 × 我最愛的文具",
        "ans": "他們走過的地方，草綠了！\n跑過的地方，花開了！\nThis is my favorite pencil.\nIt's yellow and green.",
        "source": "康軒國語三上第十一課 p.118；翰林 Here We Go! 1 Final Review p.79，教師跨科組題",
        "hint": "逐行輸入。兩行中文留意全形驚嘆號「！」；兩行英文切換大小寫並使用半形直撇號與句點。"
    }
];

const readings = new Map([
    [WEEK16_LEVELS[0].ans, 'ㄐㄩˋ ㄖㄣˊ ㄉㄜ˙ ㄏㄨㄚ ㄩㄢˊ'],
    [WEEK16_LEVELS[2].ans, 'ㄧㄡˇ ㄧ ㄍㄜ˙ ㄐㄩˋ ㄖㄣˊ ㄊㄚ ㄍㄞˋ ㄌㄜ˙ ㄧ ㄗㄨㄛˋ ㄉㄚˋ ㄏㄨㄚ ㄩㄢˊ'],
    [WEEK16_LEVELS[4].ans, 'ㄓㄜˋ ㄕˊ ㄅㄞˇ ㄏㄨㄚ ㄕㄥˋ ㄎㄞ ㄋㄧㄠˇ ㄩˇ ㄏㄨㄚ ㄒㄧㄤ ㄔㄨㄣ ㄊㄧㄢ ㄙㄨㄟˊ ㄓㄜ˙ ㄏㄞˊ ㄗ˙ ㄇㄣ˙ ㄉㄜ˙ ㄒㄧㄠˋ ㄕㄥ ㄧㄡˋ ㄏㄨㄟˊ ㄉㄠˋ ㄏㄨㄚ ㄩㄢˊ ㄌㄧˇ ㄌㄞˊ ㄌㄜ˙'],
    [WEEK16_LEVELS[5].ans.split('\n')[0], 'ㄊㄚ ㄇㄣ˙ ㄗㄡˇ ㄍㄨㄛˋ ㄉㄜ˙ ㄉㄧˋ ㄈㄤ ㄘㄠˇ ㄌㄩˋ ㄌㄜ˙'],
    [WEEK16_LEVELS[5].ans.split('\n')[1], 'ㄆㄠˇ ㄍㄨㄛˋ ㄉㄜ˙ ㄉㄧˋ ㄈㄤ ㄏㄨㄚ ㄎㄞ ㄌㄜ˙']
]);

export function getWeek16KeyboardTarget(text) {
    return readings.has(text) ? { lang: 'zh', text, zhuyin: readings.get(text) } : text;
}
