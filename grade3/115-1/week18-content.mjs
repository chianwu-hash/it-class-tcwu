export const WEEK18_LEVELS = [
    {
        "id": 1,
        "lang": "zh",
        "title": "這是哪座島？",
        "ans": "拜訪火燒島",
        "source": "康軒國語三上閱讀階梯二〈拜訪火燒島〉 p.136",
        "hint": "「拜訪」的訪是言字旁，記得打完「島」再檢查。"
    },
    {
        "id": 2,
        "lang": "en",
        "title": "撿到什麼？",
        "ans": "stone",
        "source": "翰林 Here We Go! 1 I Can Read B p.82",
        "hint": "五個小寫字母，先打 s、t，再接 o、n、e。"
    },
    {
        "id": 3,
        "lang": "zh",
        "title": "下次還要來",
        "ans": "這趟綠島之旅，讓我大開眼界，下次我還要再來。",
        "source": "康軒國語三上閱讀階梯二〈拜訪火燒島〉 p.141",
        "hint": "注意「趟、旅」的選字，找出兩個逗號和一個句號。"
    },
    {
        "id": 4,
        "lang": "en",
        "title": "認識 Andy",
        "ans": "My name is Andy.",
        "source": "翰林 Here We Go! 1 I Can Read A p.80",
        "hint": "句首的 M 和人名的 A 要大寫，最後加上英文句點。"
    },
    {
        "id": 5,
        "lang": "zh",
        "title": "飛機快降落了",
        "ans": "原來飛機快降落了，我從天空往下看，整個島在藍海上，像一顆耀眼的綠寶石。",
        "source": "康軒國語三上閱讀階梯二〈拜訪火燒島〉 p.136",
        "hint": "從天空看到綠寶石，留意「顆、耀」與三個逗號。"
    },
    {
        "id": 6,
        "lang": "mixed",
        "title": "星空與顏色",
        "ans": "躺在溫泉池中，抬頭看著滿天星斗，\n一閃一閃的，好像對我說著綠島的美麗故事。\nIt's not red. It's black.\nCool! Thank you.",
        "source": "康軒國語三上閱讀階梯二〈拜訪火燒島〉 p.139 × 翰林 Here We Go! 1 I Can Read B p.83",
        "hint": "前三行結束按 Enter 換行。第三行切到英數，注意兩個撇號，最後一行有驚嘆號。"
    }
];

const readings = new Map([
    [WEEK18_LEVELS[0].ans, 'ㄅㄞˋ ㄈㄤˇ ㄏㄨㄛˇ ㄕㄠ ㄉㄠˇ'],
    [WEEK18_LEVELS[2].ans, 'ㄓㄜˋ ㄊㄤˋ ㄌㄩˋ ㄉㄠˇ ㄓ ㄌㄩˇ ㄖㄤˋ ㄨㄛˇ ㄉㄚˋ ㄎㄞ ㄧㄢˇ ㄐㄧㄝˋ ㄒㄧㄚˋ ㄘˋ ㄨㄛˇ ㄏㄞˊ ㄧㄠˋ ㄗㄞˋ ㄌㄞˊ'],
    [WEEK18_LEVELS[4].ans, 'ㄩㄢˊ ㄌㄞˊ ㄈㄟ ㄐㄧ ㄎㄨㄞˋ ㄐㄧㄤˋ ㄌㄨㄛˋ ㄌㄜ˙ ㄨㄛˇ ㄘㄨㄥˊ ㄊㄧㄢ ㄎㄨㄥ ㄨㄤˇ ㄒㄧㄚˋ ㄎㄢˋ ㄓㄥˇ ㄍㄜˋ ㄉㄠˇ ㄗㄞˋ ㄌㄢˊ ㄏㄞˇ ㄕㄤˋ ㄒㄧㄤˋ ㄧ ㄎㄜ ㄧㄠˋ ㄧㄢˇ ㄉㄜ˙ ㄌㄩˋ ㄅㄠˇ ㄕˊ'],
    [WEEK18_LEVELS[5].ans.split('\n')[0], 'ㄊㄤˇ ㄗㄞˋ ㄨㄣ ㄑㄩㄢˊ ㄔˊ ㄓㄨㄥ ㄊㄞˊ ㄊㄡˊ ㄎㄢˋ ㄓㄜ˙ ㄇㄢˇ ㄊㄧㄢ ㄒㄧㄥ ㄉㄡˇ'],
    [WEEK18_LEVELS[5].ans.split('\n')[1], 'ㄧ ㄕㄢˇ ㄧ ㄕㄢˇ ㄉㄜ˙ ㄏㄠˇ ㄒㄧㄤˋ ㄉㄨㄟˋ ㄨㄛˇ ㄕㄨㄛ ㄓㄜ˙ ㄌㄩˋ ㄉㄠˇ ㄉㄜ˙ ㄇㄟˇ ㄌㄧˋ ㄍㄨˋ ㄕˋ']
]);

export function getWeek18KeyboardTarget(text) {
    return readings.has(text) ? { lang: 'zh', text, zhuyin: readings.get(text) } : text;
}
