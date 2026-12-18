// Text and context-specific keyboard readings were checked against Grade 6 Lesson 10 and WW7 Unit 4 / Unit 3 Story.
export const courseId = 'grade6-115-1';
export const weekCode = '16';

const zh = (text, zhuyin) => ({ text, zhuyin, lang: 'zh' });
const prompt = (source, ...lines) => ({
    source,
    lines,
    ans: lines.map(line => typeof line === 'string' ? line : line.text).join('\n')
});
const level = (id, title, main, ...replays) => ({ id, title, main, replays });

const chSrc = (pages) => `康軒國語六上第十課〈耶誕節〉${pages}`;
const enU4 = (pages) => `康軒 Wonder World 7 Unit 4 Story ${pages}`;
const enU3 = (pages) => `康軒 Wonder World 7 Unit 3 Story ${pages}`;

// Level 1 (p.113)
const l1Main = zh('在美國一個大鎮的郊外，住著四姐妹一家人。', 'ㄗㄞˋ ㄇㄟˇ ㄍㄨㄛˊ ㄧ ㄍㄜ˙ ㄉㄚˋ ㄓㄣˋ ㄉㄜ˙ ㄐㄧㄠ ㄨㄞˋ ㄓㄨˋ ㄓㄜ˙ ㄙˋ ㄐㄧㄝˇ ㄇㄟˋ ㄧ ㄐㄧㄚ ㄖㄣˊ');
const l1R1 = zh('他們的母親馬區夫人是一位慈祥的婦人。', 'ㄊㄚ ㄇㄣ˙ ㄉㄜ˙ ㄇㄨˇ ㄑㄧㄣ ㄇㄚˇ ㄑㄩ ㄈㄨ ㄖㄣˊ ㄕˋ ㄧ ㄨㄟˋ ㄘˊ ㄒㄧㄤˊ ㄉㄜ˙ ㄈㄨˋ ㄖㄣˊ');
const l1R2 = zh('歲末降雪，耶誕節快來臨了。', 'ㄙㄨㄟˋ ㄇㄛˋ ㄐㄧㄤˋ ㄒㄩㄝˇ ㄧㄝ ㄉㄢˋ ㄐㄧㄝˊ ㄎㄨㄞˋ ㄌㄞˊ ㄌㄧㄣˊ ㄌㄜ˙');

// Level 3 (p.113, 114, 115)
const l3Main = zh('窗外已是薄暮時分，房間裡的爐火正燃燒得劈啪作響。', 'ㄔㄨㄤ ㄨㄞˋ ㄧˇ ㄕˋ ㄅㄛˊ ㄇㄨˋ ㄕˊ ㄈㄣ ㄈㄤˊ ㄐㄧㄢ ㄌㄧˇ ㄉㄜ˙ ㄌㄨˊ ㄏㄨㄛˇ ㄓㄥˋ ㄖㄢˊ ㄕㄠ ㄉㄜ˙ ㄆㄧ ㄆㄚ ㄗㄨㄛˋ ㄒㄧㄤˇ');
const l3R1 = zh('「一整年的辛勞，為的就是一個快快樂樂的耶誕節呀！」', 'ㄧ ㄓㄥˇ ㄋㄧㄢˊ ㄉㄜ˙ ㄒㄧㄣ ㄌㄠˊ ㄨㄟˋ ㄉㄜ˙ ㄐㄧㄡˋ ㄕˋ ㄧ ㄍㄜ˙ ㄎㄨㄞˋ ㄎㄨㄞˋ ㄌㄜˋ ㄌㄜˋ ㄉㄜ˙ ㄧㄝ ㄉㄢˋ ㄐㄧㄝˊ ㄧㄚ˙');
const l3R2 = zh('喬的這番話點醒了失望和苦惱的姐妹們。', 'ㄑㄧㄠˊ ㄉㄜ˙ ㄓㄜˋ ㄈㄢ ㄏㄨㄚˋ ㄉㄧㄢˇ ㄒㄧㄥˇ ㄌㄜ˙ ㄕ ㄨㄤˋ ㄏㄢˋ ㄎㄨˇ ㄋㄠˇ ㄉㄜ˙ ㄐㄧㄝˇ ㄇㄟˋ ㄇㄣ˙');

// Level 5 (p.116, 115, 118)
const l5Main = zh('這時，佩斯想起母親快回來了，連忙清掃壁爐，把母親的拖鞋取來，想趁她回來前把拖鞋烤暖和。', 'ㄓㄜˋ ㄕˊ ㄆㄟˋ ㄙ ㄒㄧㄤˇ ㄑㄧˇ ㄇㄨˇ ㄑㄧㄣ ㄎㄨㄞˋ ㄏㄨㄟˊ ㄌㄞˊ ㄌㄜ˙ ㄌㄧㄢˊ ㄇㄤˊ ㄑㄧㄥ ㄙㄠˇ ㄅㄧˋ ㄌㄨˊ ㄅㄚˇ ㄇㄨˇ ㄑㄧㄣ ㄉㄜ˙ ㄊㄨㄛ ㄒㄧㄝˊ ㄑㄩˇ ㄌㄞˊ ㄒㄧㄤˇ ㄔㄣˋ ㄊㄚ ㄏㄨㄟˊ ㄌㄞˊ ㄑㄧㄢˊ ㄅㄚˇ ㄊㄨㄛ ㄒㄧㄝˊ ㄎㄠˇ ㄋㄨㄢˇ ㄏㄨㄛ˙');
const l5R1 = zh('爸爸不是故意破產的，他是因為設立學校才不幸失敗的，好人絕不該自私自利。', 'ㄅㄚˋ ㄅㄚ˙ ㄅㄨˊ ㄕˋ ㄍㄨˋ ㄧˋ ㄆㄛˋ ㄔㄢˇ ㄉㄜ˙ ㄊㄚ ㄕˋ ㄧㄣ ㄨㄟˋ ㄕㄜˋ ㄌㄧˋ ㄒㄩㄝˊ ㄒㄧㄠˋ ㄘㄞˊ ㄅㄨˋ ㄒㄧㄥˋ ㄕ ㄅㄞˋ ㄉㄜ˙ ㄏㄠˇ ㄖㄣˊ ㄐㄩㄝˊ ㄅㄨˋ ㄍㄞ ㄗˋ ㄙ ㄗˋ ㄌㄧˋ');
const l5R2 = zh('到了晚上九點，像平常一樣，佩斯彈著老舊的鋼琴，姐妹們圍著母親合唱一首古老的晚安曲。', 'ㄉㄠˋ ㄌㄜ˙ ㄨㄢˇ ㄕㄤˋ ㄐㄧㄡˇ ㄉㄧㄢˇ ㄒㄧㄤˋ ㄆㄧㄥˊ ㄔㄤˊ ㄧ ㄧㄤˋ ㄆㄟˋ ㄙ ㄊㄢˊ ㄓㄜ˙ ㄌㄠˇ ㄐㄧㄡˋ ㄉㄜ˙ ㄍㄤ ㄑㄧㄣˊ ㄐㄧㄝˇ ㄇㄟˋ ㄇㄣ˙ ㄨㄟˊ ㄓㄜ˙ ㄇㄨˇ ㄑㄧㄣ ㄏㄜˊ ㄔㄤˋ ㄧ ㄕㄡˇ ㄍㄨˇ ㄌㄠˇ ㄉㄜ˙ ㄨㄢˇ ㄢ ㄑㄩˇ');

// Level 6 Chinese lines (p.116, 116, 118)
const l6M1 = zh('不久，馬區夫人從寒冷的外面走入溫暖的家裡。', 'ㄅㄨˋ ㄐㄧㄡˇ ㄇㄚˇ ㄑㄩ ㄈㄨ ㄖㄣˊ ㄘㄨㄥˊ ㄏㄢˊ ㄌㄥˇ ㄉㄜ˙ ㄨㄞˋ ㄇㄧㄢˋ ㄗㄡˇ ㄖㄨˋ ㄨㄣ ㄋㄨㄢˇ ㄉㄜ˙ ㄐㄧㄚ ㄌㄧˇ');
const l6M2 = zh('她那一頂過時的帽子和稍微寬長的大衣肩上都落著一層雪，可是孩子們一見到她，立刻熱烈的歡迎她。', 'ㄊㄚ ㄋㄚˋ ㄧ ㄉㄧㄥˇ ㄍㄨㄛˋ ㄕˊ ㄉㄜ˙ ㄇㄠˋ ㄗ˙ ㄏㄢˋ ㄕㄠ ㄨㄟˊ ㄎㄨㄢ ㄔㄤˊ ㄉㄜ˙ ㄉㄚˋ ㄧ ㄐㄧㄢ ㄕㄤˋ ㄉㄡ ㄌㄨㄛˋ ㄓㄜ˙ ㄧ ㄘㄥˊ ㄒㄩㄝˇ ㄎㄜˇ ㄕˋ ㄏㄞˊ ㄗ˙ ㄇㄣ˙ ㄧ ㄐㄧㄢˋ ㄉㄠˋ ㄊㄚ ㄌㄧˋ ㄎㄜˋ ㄖㄜˋ ㄌㄧㄝˋ ㄉㄜ˙ ㄏㄨㄢ ㄧㄥˊ ㄊㄚ');
const l6R1 = zh('佩斯還提醒大家：「我們要嚴守祕密，耶誕節當天讓媽媽親手拆開這些禮物。」', 'ㄆㄟˋ ㄙ ㄏㄞˊ ㄊㄧˊ ㄒㄧㄥˇ ㄉㄚˋ ㄐㄧㄚ ㄨㄛˇ ㄇㄣ˙ ㄧㄠˋ ㄧㄢˊ ㄕㄡˇ ㄇㄧˋ ㄇㄧˋ ㄧㄝ ㄉㄢˋ ㄐㄧㄝˊ ㄉㄤ ㄊㄧㄢ ㄖㄤˋ ㄇㄚ ㄇㄚ˙ ㄑㄧㄣ ㄕㄡˇ ㄔㄞ ㄎㄞ ㄓㄜˋ ㄒㄧㄝ ㄌㄧˇ ㄨˋ');
const l6R2 = zh('外面的雪光照亮著院中的樹影，好像夜神正聆聽著從窗口傳出的歌聲呢！', 'ㄨㄞˋ ㄇㄧㄢˋ ㄉㄜ˙ ㄒㄩㄝˇ ㄍㄨㄤ ㄓㄠˋ ㄌㄧㄤˋ ㄓㄜ˙ ㄩㄢˋ ㄓㄨㄥ ㄉㄜ˙ ㄕㄨˋ ㄧㄥˇ ㄏㄠˇ ㄒㄧㄤˋ ㄧㄝˋ ㄕㄣˊ ㄓㄥˋ ㄌㄧㄥˊ ㄊㄧㄥ ㄓㄜ˙ ㄘㄨㄥˊ ㄔㄨㄤ ㄎㄡˇ ㄔㄨㄢˊ ㄔㄨ ㄉㄜ˙ ㄍㄜ ㄕㄥ ㄋㄜ˙');

// Boss ZH (p.116-117, 118, 114 & 116)
const bzhM1 = zh('馬區夫人親一親每個孩子後，臉上露出罕見的微笑說：「有一件讓大家高興的事呢！」', 'ㄇㄚˇ ㄑㄩ ㄈㄨ ㄖㄣˊ ㄑㄧㄣ ㄧ ㄑㄧㄣ ㄇㄟˇ ㄍㄜ˙ ㄏㄞˊ ㄗ˙ ㄏㄡˋ ㄌㄧㄢˇ ㄕㄤˋ ㄌㄨˋ ㄔㄨ ㄏㄢˇ ㄐㄧㄢˋ ㄉㄜ˙ ㄨㄟˊ ㄒㄧㄠˋ ㄕㄨㄛ ㄧㄡˇ ㄧ ㄐㄧㄢˋ ㄖㄤˋ ㄉㄚˋ ㄐㄧㄚ ㄍㄠ ㄒㄧㄥˋ ㄉㄜ˙ ㄕˋ ㄋㄜ˙');
const bzhM2 = zh('喬馬上跳起來喊：「我知道了！是信，是信！爸爸萬歲！」', 'ㄑㄧㄠˊ ㄇㄚˇ ㄕㄤˋ ㄊㄧㄠˋ ㄑㄧˇ ㄌㄞˊ ㄏㄢˇ ㄨㄛˇ ㄓ ㄉㄠˋ ㄌㄜ˙ ㄕˋ ㄒㄧㄣˋ ㄕˋ ㄒㄧㄣˋ ㄅㄚˋ ㄅㄚ˙ ㄨㄢˋ ㄙㄨㄟˋ');
const bzhM3 = zh('馬區夫人坐在椅子上，拿出孩子父親的信。美格和愛米分別靠在她的兩旁，佩斯坐在她的腳邊，喬則是走到母親背後，從她的肩頭上窺看著信上的字，不然，假如自己被信感動得落淚，恐怕會被母親看見呢！', 'ㄇㄚˇ ㄑㄩ ㄈㄨ ㄖㄣˊ ㄗㄨㄛˋ ㄗㄞˋ ㄧˇ ㄗ˙ ㄕㄤˋ ㄋㄚˊ ㄔㄨ ㄏㄞˊ ㄗ˙ ㄈㄨˋ ㄑㄧㄣ ㄉㄜ˙ ㄒㄧㄣˋ ㄇㄟˇ ㄍㄜˊ ㄏㄢˋ ㄞˋ ㄇㄧˇ ㄈㄣ ㄅㄧㄝˊ ㄎㄠˋ ㄗㄞˋ ㄊㄚ ㄉㄜ˙ ㄌㄧㄤˇ ㄆㄤˊ ㄆㄟˋ ㄙ ㄗㄨㄛˋ ㄗㄞˋ ㄊㄚ ㄉㄜ˙ ㄐㄧㄠˇ ㄅㄧㄢ ㄑㄧㄠˊ ㄗㄜˊ ㄕˋ ㄗㄡˇ ㄉㄠˋ ㄇㄨˇ ㄑㄧㄣ ㄅㄟˋ ㄏㄡˋ ㄘㄨㄥˊ ㄊㄚ ㄉㄜ˙ ㄐㄧㄢ ㄊㄡˊ ㄕㄤˋ ㄎㄨㄟ ㄎㄢˋ ㄓㄜ˙ ㄒㄧㄣˋ ㄕㄤˋ ㄉㄜ˙ ㄗˋ ㄅㄨˋ ㄖㄢˊ ㄐㄧㄚˇ ㄖㄨˊ ㄗˋ ㄐㄧˇ ㄅㄟˋ ㄒㄧㄣˋ ㄍㄢˇ ㄉㄨㄥˋ ㄉㄜ˙ ㄌㄨㄛˋ ㄌㄟˋ ㄎㄨㄥˇ ㄆㄚˋ ㄏㄨㄟˋ ㄅㄟˋ ㄇㄨˇ ㄑㄧㄣ ㄎㄢˋ ㄐㄧㄢˋ ㄋㄜ˙');

const bzhR1_1 = zh('父親的信中並沒有寫戰場上的危險和困難，也沒有感傷的心情，只寫著軍中的生活和其他新聞，最後還對女兒表現出滿滿的愛護和體貼，鼓勵他們負起身為「小婦人」的責任。', 'ㄈㄨˋ ㄑㄧㄣ ㄉㄜ˙ ㄒㄧㄣˋ ㄓㄨㄥ ㄅㄧㄥˋ ㄇㄟˊ ㄧㄡˇ ㄒㄧㄝˇ ㄓㄢˋ ㄔㄤˇ ㄕㄤˋ ㄉㄜ˙ ㄨㄟˊ ㄒㄧㄢˇ ㄏㄢˋ ㄎㄨㄣˋ ㄋㄢˊ ㄧㄝˇ ㄇㄟˊ ㄧㄡˇ ㄍㄢˇ ㄕㄤ ㄉㄜ˙ ㄒㄧㄣ ㄑㄧㄥˊ ㄓˇ ㄒㄧㄝˇ ㄓㄜ˙ ㄐㄩㄣ ㄓㄨㄥ ㄉㄜ˙ ㄕㄥ ㄏㄨㄛˊ ㄏㄢˋ ㄑㄧˊ ㄊㄚ ㄒㄧㄣ ㄨㄣˊ ㄗㄨㄟˋ ㄏㄡˋ ㄏㄞˊ ㄉㄨㄟˋ ㄋㄩˇ ㄦˊ ㄅㄧㄠˇ ㄒㄧㄢˋ ㄔㄨ ㄇㄢˇ ㄇㄢˇ ㄉㄜ˙ ㄞˋ ㄏㄨˋ ㄏㄢˋ ㄊㄧˇ ㄊㄧㄝ ㄍㄨˇ ㄌㄧˋ ㄊㄚ ㄇㄣ˙ ㄈㄨˋ ㄑㄧˇ ㄕㄣ ㄨㄟˊ ㄒㄧㄠˇ ㄈㄨˋ ㄖㄣˊ ㄉㄜ˙ ㄗㄜˊ ㄖㄣˋ');
const bzhR1_2 = zh('姐妹們一邊看信，一邊想著：「戰場上很冷吧？那裡不像家裡溫暖，家裡不但有壁爐烤火，有熱騰騰的晚飯吃，還有暖烘烘的床可以睡覺。」', 'ㄐㄧㄝˇ ㄇㄟˋ ㄇㄣ˙ ㄧ ㄅㄧㄢ ㄎㄢˋ ㄒㄧㄣˋ ㄧ ㄅㄧㄢ ㄒㄧㄤˇ ㄓㄜ˙ ㄓㄢˋ ㄔㄤˇ ㄕㄤˋ ㄏㄣˇ ㄌㄥˇ ㄅㄚ˙ ㄋㄚˋ ㄌㄧˇ ㄅㄨˊ ㄒㄧㄤˋ ㄐㄧㄚ ㄌㄧˇ ㄨㄣ ㄋㄨㄢˇ ㄐㄧㄚ ㄌㄧˇ ㄅㄨˊ ㄉㄢˋ ㄧㄡˇ ㄅㄧˋ ㄌㄨˊ ㄎㄠˇ ㄏㄨㄛˇ ㄧㄡˇ ㄖㄜˋ ㄊㄥˊ ㄊㄥˊ ㄉㄜ˙ ㄨㄢˇ ㄈㄢˋ ㄔ ㄏㄞˊ ㄧㄡˇ ㄋㄨㄢˇ ㄏㄨㄥ ㄏㄨㄥ ㄉㄜ˙ ㄔㄨㄤˊ ㄎㄜˇ ㄧˇ ㄕㄨㄟˋ ㄐㄧㄠˋ');
const bzhR1_3 = zh('四姐妹都默默的掉下眼淚，衷心覺得對不起父親，決定今後再也不抱怨了。', 'ㄙˋ ㄐㄧㄝˇ ㄇㄟˋ ㄉㄡ ㄇㄛˋ ㄇㄛˋ ㄉㄜ˙ ㄉㄧㄠˋ ㄒㄧㄚˋ ㄧㄢˇ ㄌㄟˋ ㄓㄨㄥ ㄒㄧㄣ ㄐㄩㄝˊ ㄉㄜ˙ ㄉㄨㄟˋ ㄅㄨˋ ㄑㄧˇ ㄈㄨˋ ㄑㄧㄣ ㄐㄩㄝˊ ㄉㄧㄥˋ ㄐㄧㄣ ㄏㄡˋ ㄗㄞˋ ㄧㄝˇ ㄅㄨˊ ㄅㄠˋ ㄩㄢˋ ㄌㄜ˙');

const bzhR2_1 = zh('「難道有不送禮物的耶誕節？」', 'ㄋㄢˊ ㄉㄠˋ ㄧㄡˇ ㄅㄨˊ ㄙㄨㄥˋ ㄌㄧˇ ㄨˋ ㄉㄜ˙ ㄧㄝ ㄉㄢˋ ㄐㄧㄝˊ');
const bzhR2_2 = zh('「媽媽說，我們這個冬天的日子是最艱難的了。爸爸到現在還沒回來呀！」', 'ㄇㄚ ㄇㄚ˙ ㄕㄨㄛ ㄨㄛˇ ㄇㄣ˙ ㄓㄜˋ ㄍㄜ˙ ㄉㄨㄥ ㄊㄧㄢ ㄉㄜ˙ ㄖˋ ㄗ˙ ㄕˋ ㄗㄨㄟˋ ㄐㄧㄢ ㄋㄢˊ ㄉㄜ˙ ㄌㄜ˙ ㄅㄚˋ ㄅㄚ˙ ㄉㄠˋ ㄒㄧㄢˋ ㄗㄞˋ ㄏㄞˊ ㄇㄟˊ ㄏㄨㄟˊ ㄌㄞˊ ㄧㄚ˙');
const bzhR2_3 = zh('看到母親的拖鞋太破舊了，喬決定要送一雙新的拖鞋給母親當耶誕節禮物，另外三個姐妹也決定要送母親其他的禮物。', 'ㄎㄢˋ ㄉㄠˋ ㄇㄨˇ ㄑㄧㄣ ㄉㄜ˙ ㄊㄨㄛ ㄒㄧㄝˊ ㄊㄞˋ ㄆㄛˋ ㄐㄧㄡˋ ㄌㄜ˙ ㄑㄧㄠˊ ㄐㄩㄝˊ ㄉㄧㄥˋ ㄧㄠˋ ㄙㄨㄥˋ ㄧ ㄕㄨㄤ ㄒㄧㄣ ㄉㄜ˙ ㄊㄨㄛ ㄒㄧㄝˊ ㄍㄟˇ ㄇㄨˇ ㄑㄧㄣ ㄉㄤ ㄧㄝ ㄉㄢˋ ㄐㄧㄝˊ ㄌㄧˇ ㄨˋ ㄌㄧㄥˋ ㄨㄞˋ ㄙㄢ ㄍㄜ˙ ㄐㄧㄝˇ ㄇㄟˋ ㄧㄝˇ ㄐㄩㄝˊ ㄉㄧㄥˋ ㄧㄠˋ ㄙㄨㄥˋ ㄇㄨˇ ㄑㄧㄣ ㄑㄧˊ ㄊㄚ ㄉㄜ˙ ㄌㄧˇ ㄨˋ');

export const challenges = {
    regular: {
        key: 'typing_task_6',
        title: '第 16 週中英打六關',
        boss: false,
        levels: [
            level(
                1,
                '馬區一家',
                prompt(chSrc('p.113'), l1Main),
                prompt(chSrc('p.113'), l1R1),
                prompt(chSrc('p.113'), l1R2)
            ),
            level(
                2,
                '週六早晨',
                prompt(enU4('p.61'), "It's sunny today. Let's go to the park."),
                prompt(enU4('p.61'), 'Good idea! We can play basketball.'),
                prompt(enU3('p.47'), 'I like potatoes. I can make some French fries.')
            ),
            level(
                3,
                '爐火與心聲',
                prompt(chSrc('p.113'), l3Main),
                prompt(chSrc('p.114'), l3R1),
                prompt(chSrc('p.115'), l3R2)
            ),
            level(
                4,
                '早起與點餐',
                prompt(enU4('p.62'), 'Do you get up at six thirty on Saturdays?', "No, I get up at six o'clock every day."),
                prompt(enU4('p.62'), 'What time do you get up?', 'I get up at six thirty on weekdays. On weekends, I get up at eight.'),
                prompt(enU3('p.48～49'), 'What would you like to eat?', "I'd like a sandwich, please.")
            ),
            level(
                5,
                '體貼與祕密',
                prompt(chSrc('p.116'), l5Main),
                prompt(chSrc('p.115'), l5R1),
                prompt(chSrc('p.118'), l5R2)
            ),
            level(
                6,
                '中英混打魔王',
                prompt(
                    '康軒國語六上第十課 p.116 ＋ Wonder World 7 Unit 4 Story p.63',
                    l6M1,
                    l6M2,
                    'Oops! Sorry for waking you up.',
                    "It's OK. See you at the park at seven thirty."
                ),
                prompt(
                    '康軒國語六上第十課 p.116 ＋ Wonder World 7 Unit 4 Story p.63',
                    l6R1,
                    'Nice shot, Boka!',
                    "You're really good at basketball."
                ),
                prompt(
                    '康軒國語六上第十課 p.118 ＋ Wonder World 7 Unit 3 Story p.48～49',
                    l6R2,
                    "I'm done. It smells so good.",
                    'The sandwiches are ready.'
                )
            )
        ]
    },
    zh: {
        key: 'typing_boss_zh_1',
        title: '耶誕節',
        boss: true,
        levels: [
            level(
                1,
                '耶誕節',
                prompt(chSrc('p.116～117｜父親的來信'), bzhM1, bzhM2, bzhM3),
                prompt(chSrc('p.118｜家人的愛護'), bzhR1_1, bzhR1_2, bzhR1_3),
                prompt(chSrc('p.114、116｜歲末的心願'), bzhR2_1, bzhR2_2, bzhR2_3)
            )
        ]
    },
    en: {
        key: 'typing_boss_en_1',
        title: 'A Call in the Morning',
        boss: true,
        levels: [
            level(
                1,
                'A Call in the Morning',
                prompt(
                    enU4('p.61～62｜Saturday Morning'),
                    "It's sunny today. Let's go to the park.",
                    'Good idea! We can play basketball.',
                    "Who's calling?",
                    "It's six thirty on Saturday morning.",
                    "Morning, Amy. Let's go to the park.",
                    "Now? It's Saturday! It's six thirty in the morning.",
                    "You're an early bird."
                ),
                prompt(
                    enU4('p.62～63｜At the Park'),
                    'Yes, I am. What time do you get up?',
                    'I get up at six thirty on weekdays.',
                    'On weekends, I get up at eight.',
                    'Oops! Sorry for waking you up.',
                    "It's OK. See you at the park at seven thirty.",
                    'See you then.',
                    "Nice shot, Boka! You're really good at basketball."
                ),
                prompt(
                    enU3('p.47～49｜From Farm to Table'),
                    "Amy's dad takes the kids to the farm.",
                    'The corn is fresh.',
                    'I can make some sandwiches.',
                    'I can make a pizza.',
                    'Would you like some French fries?',
                    'No, thank you. My plate is full.',
                    "I'm so hungry. Me too. I could eat a horse."
                )
            )
        ]
    }
};
