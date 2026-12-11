// Text and context-specific keyboard readings were checked against Grade 6 Lesson 9 and WW7 Review 2 / Culture & Festivals.
export const courseId = 'grade6-115-1';
export const weekCode = '15';

const zh = (text, zhuyin) => ({ text, zhuyin, lang: 'zh' });
const prompt = (source, ...lines) => ({
    source,
    lines,
    ans: lines.map(line => typeof line === 'string' ? line : line.text).join('\n')
});
const level = (id, title, main, ...replays) => ({ id, title, main, replays });

const chSrc = (pages) => `康軒國語六上第九課〈空城計〉${pages}`;
const enRev = (pages) => `康軒 Wonder World 7 Review 2 ${pages}`;
const enFest = (pages) => `康軒 Wonder World 7 Culture & Festivals〈Moon Festival〉${pages}`;

// Level 1 (p.95)
const l1Main = zh('字仲達，三國時魏將。', 'ㄗˋ ㄓㄨㄥˋ ㄉㄚˊ ㄙㄢ ㄍㄨㄛˊ ㄕˊ ㄨㄟˋ ㄐㄧㄤˋ');
const l1R1 = zh('有雄才，善於隨機應變。', 'ㄧㄡˇ ㄒㄩㄥˊ ㄘㄞˊ ㄕㄢˋ ㄩˊ ㄙㄨㄟˊ ㄐㄧ ㄧㄥˋ ㄅㄧㄢˋ');
const l1R2 = zh('屢次出兵與諸葛亮相抗。', 'ㄌㄩˇ ㄘˋ ㄔㄨ ㄅㄧㄥ ㄩˇ ㄓㄨ ㄍㄜˇ ㄌㄧㄤˋ ㄒㄧㄤ ㄎㄤˋ');

// Level 3 (p.96, 98, 103)
const l3Main = zh('重地街亭失守後，孔明立即分批調度兵馬。', 'ㄓㄨㄥˋ ㄉㄧˋ ㄐㄧㄝ ㄊㄧㄥˊ ㄕ ㄕㄡˇ ㄏㄡˋ ㄎㄨㄥˇ ㄇㄧㄥˊ ㄌㄧˋ ㄐㄧˊ ㄈㄣ ㄆㄧ ㄉㄧㄠˋ ㄉㄨˋ ㄅㄧㄥ ㄇㄚˇ');
const l3R1 = zh('左右各有一名書僮，城門內外有二十多名百姓低頭灑掃，旁若無人。', 'ㄗㄨㄛˇ ㄧㄡˋ ㄍㄜˋ ㄧㄡˇ ㄧ ㄇㄧㄥˊ ㄕㄨ ㄊㄨㄥˊ ㄔㄥˊ ㄇㄣˊ ㄋㄟˋ ㄨㄞˋ ㄧㄡˇ ㄦˋ ㄕˊ ㄉㄨㄛ ㄇㄧㄥˊ ㄅㄞˇ ㄒㄧㄥˋ ㄉㄧ ㄊㄡˊ ㄙㄚˇ ㄙㄠˇ ㄆㄤˊ ㄖㄨㄛˋ ㄨˊ ㄖㄣˊ');
const l3R2 = zh('吾非行險，蓋因不得已而用之。', 'ㄨˊ ㄈㄟ ㄒㄧㄥˊ ㄒㄧㄢˇ ㄍㄞˋ ㄧㄣ ㄅㄨˋ ㄉㄜˊ ㄧˇ ㄦˊ ㄩㄥˋ ㄓ');

// Level 5 (p.96, 98, 100)
const l5Main = zh('孔明調度完後，先帶領五千名士兵到西城縣搬運糧草，以備不時之需。', 'ㄎㄨㄥˇ ㄇㄧㄥˊ ㄉㄧㄠˋ ㄉㄨˋ ㄨㄢˊ ㄏㄡˋ ㄒㄧㄢ ㄉㄞˋ ㄌㄧㄥˇ ㄨˇ ㄑㄧㄢ ㄇㄧㄥˊ ㄕˋ ㄅㄧㄥ ㄉㄠˋ ㄒㄧ ㄔㄥˊ ㄒㄧㄢˋ ㄅㄢ ㄩㄣˋ ㄌㄧㄤˊ ㄘㄠˇ ㄧˇ ㄅㄟˋ ㄅㄨˋ ㄕˊ ㄓ ㄒㄩ');
const l5R1 = zh('最後，孔明披上外衣，戴上頭巾，帶著兩個書僮和一張琴，端坐在城門上的樓臺，氣定神閒的薰著香、彈著琴。', 'ㄗㄨㄟˋ ㄏㄡˋ ㄎㄨㄥˇ ㄇㄧㄥˊ ㄆㄧ ㄕㄤˋ ㄨㄞˋ ㄧ ㄉㄞˋ ㄕㄤˋ ㄊㄡˊ ㄐㄧㄣ ㄉㄞˋ ㄓㄜ˙ ㄌㄧㄤˇ ㄍㄜ˙ ㄕㄨ ㄊㄨㄥˊ ㄏㄢˋ ㄧ ㄓㄤ ㄑㄧㄣˊ ㄉㄨㄢ ㄗㄨㄛˋ ㄗㄞˋ ㄔㄥˊ ㄇㄣˊ ㄕㄤˋ ㄉㄜ˙ ㄌㄡˊ ㄊㄞˊ ㄑㄧˋ ㄉㄧㄥˋ ㄕㄣˊ ㄒㄧㄢˊ ㄉㄜ˙ ㄒㄩㄣ ㄓㄜ˙ ㄒㄧㄤ ㄊㄢˊ ㄓㄜ˙ ㄑㄧㄣˊ');
const l5R2 = zh('次子司馬昭問：「莫非諸葛亮無軍，所以故布疑陣？父親為何就這樣輕易撤軍？」', 'ㄘˋ ㄗˇ ㄙ ㄇㄚˇ ㄓㄠ ㄨㄣˋ ㄇㄛˋ ㄈㄟ ㄓㄨ ㄍㄜˇ ㄌㄧㄤˋ ㄨˊ ㄐㄩㄣ ㄙㄨㄛˇ ㄧˇ ㄍㄨˋ ㄅㄨˋ ㄧˊ ㄓㄣˋ ㄈㄨˋ ㄑㄧㄣ ㄨㄟˋ ㄏㄜˊ ㄐㄧㄡˋ ㄓㄜˋ ㄧㄤˋ ㄑㄧㄥ ㄧˋ ㄔㄜˋ ㄐㄩㄣ');

// Level 6 Chinese lines (p.101, 100, 102)
const l6M1 = zh('孔明見到魏軍遠去，撫掌而笑。', 'ㄎㄨㄥˇ ㄇㄧㄥˊ ㄐㄧㄢˋ ㄉㄠˋ ㄨㄟˋ ㄐㄩㄣ ㄩㄢˇ ㄑㄩˋ ㄈㄨˇ ㄓㄤˇ ㄦˊ ㄒㄧㄠˋ');
const l6M2 = zh('將士們驚魂未定，不解的問：「司馬懿是魏國名將，今日率領十五萬精兵前來，為何一見到丞相便立即退兵？」', 'ㄐㄧㄤˋ ㄕˋ ㄇㄣ˙ ㄐㄧㄥ ㄏㄨㄣˊ ㄨㄟˋ ㄉㄧㄥˋ ㄅㄨˋ ㄐㄧㄝˇ ㄉㄜ˙ ㄨㄣˋ ㄙ ㄇㄚˇ ㄧˋ ㄕˋ ㄨㄟˋ ㄍㄨㄛˊ ㄇㄧㄥˊ ㄐㄧㄤˋ ㄐㄧㄣ ㄖˋ ㄕㄨㄞˋ ㄌㄧㄥˇ ㄕˊ ㄨˇ ㄨㄢˋ ㄐㄧㄥ ㄅㄧㄥ ㄑㄧㄢˊ ㄌㄞˊ ㄨㄟˋ ㄏㄜˊ ㄧ ㄐㄧㄢˋ ㄉㄠˋ ㄔㄥˊ ㄒㄧㄤˋ ㄅㄧㄢˋ ㄌㄧˋ ㄐㄧˊ ㄊㄨㄟˋ ㄅㄧㄥ');
const l6R1 = zh('司馬懿看完後，覺得很可疑，於是便到中軍，讓後軍改作前軍，前軍作後軍，朝著北方山路撤退。', 'ㄙ ㄇㄚˇ ㄧˋ ㄎㄢˋ ㄨㄢˊ ㄏㄡˋ ㄐㄩㄝˊ ㄉㄜ˙ ㄏㄣˇ ㄎㄜˇ ㄧˊ ㄩˊ ㄕˋ ㄅㄧㄢˋ ㄉㄠˋ ㄓㄨㄥ ㄐㄩㄣ ㄖㄤˋ ㄏㄡˋ ㄐㄩㄣ ㄍㄞˇ ㄗㄨㄛˋ ㄑㄧㄢˊ ㄐㄩㄣ ㄑㄧㄢˊ ㄐㄩㄣ ㄗㄨㄛˋ ㄏㄡˋ ㄐㄩㄣ ㄔㄠˊ ㄓㄜ˙ ㄅㄟˇ ㄈㄤ ㄕㄢ ㄌㄨˋ ㄔㄜˋ ㄊㄨㄟˋ');
const l6R2 = zh('眾人聽了全都驚嘆折服，高聲說：「丞相神機妙算，真是神鬼莫測呀！換作是我們必定棄城逃跑。」', 'ㄓㄨㄥˋ ㄖㄣˊ ㄊㄧㄥ ㄌㄜ˙ ㄑㄩㄢˊ ㄉㄡ ㄐㄧㄥ ㄊㄢˋ ㄓㄜˊ ㄈㄨˊ ㄍㄠ ㄕㄥ ㄕㄨㄛ ㄔㄥˊ ㄒㄧㄤˋ ㄕㄣˊ ㄐㄧ ㄇㄧㄠˋ ㄙㄨㄢˋ ㄓㄣ ㄕˋ ㄕㄣˊ ㄍㄨㄟˇ ㄇㄛˋ ㄘㄜˋ ㄧㄚ˙ ㄏㄨㄢˋ ㄗㄨㄛˋ ㄕˋ ㄨㄛˇ ㄇㄣ˙ ㄅㄧˋ ㄉㄧㄥˋ ㄑㄧˋ ㄔㄥˊ ㄊㄠˊ ㄆㄠˇ');

// Boss ZH (p.96, 98, 100, 101-102)
const bzhM1 = zh('數支精兵有的負責誘敵，有的派去修路，有的埋伏於山谷中。', 'ㄕㄨˋ ㄓ ㄐㄧㄥ ㄅㄧㄥ ㄧㄡˇ ㄉㄜ˙ ㄈㄨˋ ㄗㄜˊ ㄧㄡˋ ㄉㄧˊ ㄧㄡˇ ㄉㄜ˙ ㄆㄞˋ ㄑㄩˋ ㄒㄧㄡ ㄌㄨˋ ㄧㄡˇ ㄉㄜ˙ ㄇㄞˊ ㄈㄨˊ ㄩˊ ㄕㄢ ㄍㄨˇ ㄓㄨㄥ');
const bzhM2 = zh('忽然，連續來了十幾個傳送緊急軍情的士兵，回報司馬懿率領十五萬大軍，朝西城縣蜂擁而來。', 'ㄏㄨ ㄖㄢˊ ㄌㄧㄢˊ ㄒㄩˋ ㄌㄞˊ ㄌㄜ˙ ㄕˊ ㄐㄧˇ ㄍㄜ˙ ㄔㄨㄢˊ ㄙㄨㄥˋ ㄐㄧㄣˇ ㄐㄧˊ ㄐㄩㄣ ㄑㄧㄥˊ ㄉㄜ˙ ㄕˋ ㄅㄧㄥ ㄏㄨㄟˊ ㄅㄠˋ ㄙ ㄇㄚˇ ㄧˋ ㄕㄨㄞˋ ㄌㄧㄥˇ ㄕˊ ㄨˇ ㄨㄢˋ ㄉㄚˋ ㄐㄩㄣ ㄔㄠˊ ㄒㄧ ㄔㄥˊ ㄒㄧㄢˋ ㄈㄥ ㄩㄥˇ ㄦˊ ㄌㄞˊ');
const bzhM3 = zh('此時孔明身邊並無大將，只有一些文官，所帶領五千名士兵，已分一半去運糧草了，只剩二千五百名士兵在城中，一聽到這個消息，眾人全都嚇得驚慌失措。', 'ㄘˇ ㄕˊ ㄎㄨㄥˇ ㄇㄧㄥˊ ㄕㄣ ㄅㄧㄢ ㄅㄧㄥˋ ㄨˊ ㄉㄚˋ ㄐㄧㄤˋ ㄓˇ ㄧㄡˇ ㄧ ㄒㄧㄝ ㄨㄣˊ ㄍㄨㄢ ㄙㄨㄛˇ ㄉㄞˋ ㄌㄧㄥˇ ㄨˇ ㄑㄧㄢ ㄇㄧㄥˊ ㄕˋ ㄅㄧㄥ ㄧˇ ㄈㄣ ㄧ ㄅㄢˋ ㄑㄩˋ ㄩㄣˋ ㄌㄧㄤˊ ㄘㄠˇ ㄌㄜ˙ ㄓˇ ㄕㄥˋ ㄦˋ ㄑㄧㄢ ㄨˇ ㄅㄞˇ ㄇㄧㄥˊ ㄕˋ ㄅㄧㄥ ㄗㄞˋ ㄔㄥˊ ㄓㄨㄥ ㄧ ㄊㄧㄥ ㄉㄠˋ ㄓㄜˋ ㄍㄜ˙ ㄒㄧㄠ ㄒㄧˊ ㄓㄨㄥˋ ㄖㄣˊ ㄑㄩㄢˊ ㄉㄡ ㄒㄧㄚˋ ㄉㄜ˙ ㄐㄧㄥ ㄏㄨㄤ ㄕ ㄘㄨㄛˋ');

const bzhR1_1 = zh('不久，司馬懿的先鋒來到城下，見了如此模樣，都不敢前進，急忙向司馬懿報告。', 'ㄅㄨˋ ㄐㄧㄡˇ ㄙ ㄇㄚˇ ㄧˋ ㄉㄜ˙ ㄒㄧㄢ ㄈㄥ ㄌㄞˊ ㄉㄠˋ ㄔㄥˊ ㄒㄧㄚˋ ㄐㄧㄢˋ ㄌㄜ˙ ㄖㄨˊ ㄘˇ ㄇㄨˊ ㄧㄤˋ ㄉㄡ ㄅㄨˋ ㄍㄢˇ ㄑㄧㄢˊ ㄐㄧㄣˋ ㄐㄧˊ ㄇㄤˊ ㄒㄧㄤˋ ㄙ ㄇㄚˇ ㄧˋ ㄅㄠˋ ㄍㄠˋ');
const bzhR1_2 = zh('司馬懿笑而不信，於是止住三軍，親自坐上快馬一探究竟，果然見到孔明坐在城樓上，笑容滿面的薰香、彈琴。', 'ㄙ ㄇㄚˇ ㄧˋ ㄒㄧㄠˋ ㄦˊ ㄅㄨˋ ㄒㄧㄣˋ ㄩˊ ㄕˋ ㄓˇ ㄓㄨˋ ㄙㄢ ㄐㄩㄣ ㄑㄧㄣ ㄗˋ ㄗㄨㄛˋ ㄕㄤˋ ㄎㄨㄞˋ ㄇㄚˇ ㄧ ㄊㄢˋ ㄐㄧㄡˋ ㄐㄧㄥˋ ㄍㄨㄛˇ ㄖㄢˊ ㄐㄧㄢˋ ㄉㄠˋ ㄎㄨㄥˇ ㄇㄧㄥˊ ㄗㄨㄛˋ ㄗㄞˋ ㄔㄥˊ ㄌㄡˊ ㄕㄤˋ ㄒㄧㄠˋ ㄖㄨㄥˊ ㄇㄢˇ ㄇㄧㄢˋ ㄉㄜ˙ ㄒㄩㄣ ㄒㄧㄤ ㄊㄢˊ ㄑㄧㄣˊ');
const bzhR1_3 = zh('司馬懿回答：「諸葛亮平生謹慎，不會輕易冒險。如今城門大開，必有埋伏。我軍如果進攻，必定中計。你們怎麼會知道其中的理由？還是趕緊撤退吧！」', 'ㄙ ㄇㄚˇ ㄧˋ ㄏㄨㄟˊ ㄉㄚˊ ㄓㄨ ㄍㄜˇ ㄌㄧㄤˋ ㄆㄧㄥˊ ㄕㄥ ㄐㄧㄣˇ ㄕㄣˋ ㄅㄨˊ ㄏㄨㄟˋ ㄑㄧㄥ ㄧˋ ㄇㄠˋ ㄒㄧㄢˇ ㄖㄨˊ ㄐㄧㄣ ㄔㄥˊ ㄇㄣˊ ㄉㄚˋ ㄎㄞ ㄅㄧˋ ㄧㄡˇ ㄇㄞˊ ㄈㄨˊ ㄨㄛˇ ㄐㄩㄣ ㄖㄨˊ ㄍㄨㄛˇ ㄐㄧㄣˋ ㄍㄨㄥ ㄅㄧˋ ㄉㄧㄥˋ ㄓㄨㄥˋ ㄐㄧˋ ㄋㄧˇ ㄇㄣ˙ ㄗㄣˇ ㄇㄜ˙ ㄏㄨㄟˋ ㄓ ㄉㄠˋ ㄑㄧˊ ㄓㄨㄥ ㄉㄜ˙ ㄌㄧˇ ㄧㄡˊ ㄏㄞˊ ㄕˋ ㄍㄢˇ ㄐㄧㄣˇ ㄔㄜˋ ㄊㄨㄟˋ ㄅㄚ˙');
const bzhR1_4 = zh('於是，兩路魏軍全部撤離。', 'ㄩˊ ㄕˋ ㄌㄧㄤˇ ㄌㄨˋ ㄨㄟˋ ㄐㄩㄣ ㄑㄩㄢˊ ㄅㄨˋ ㄔㄜˋ ㄌㄧˊ');

const bzhR2_1 = zh('孔明說：「司馬懿推測我平生謹慎，必不輕易冒險，見如此模樣，疑有伏兵，所以退去。我絕非想要冒險，實在是迫不得已呀！司馬懿必定率領軍隊前往北方的山路而去，我已經命令關興、張苞二位將軍在那邊埋伏。」', 'ㄎㄨㄥˇ ㄇㄧㄥˊ ㄕㄨㄛ ㄙ ㄇㄚˇ ㄧˋ ㄊㄨㄟ ㄘㄜˋ ㄨㄛˇ ㄆㄧㄥˊ ㄕㄥ ㄐㄧㄣˇ ㄕㄣˋ ㄅㄧˋ ㄅㄨˋ ㄑㄧㄥ ㄧˋ ㄇㄠˋ ㄒㄧㄢˇ ㄐㄧㄢˋ ㄖㄨˊ ㄘˇ ㄇㄨˊ ㄧㄤˋ ㄧˊ ㄧㄡˇ ㄈㄨˊ ㄅㄧㄥ ㄙㄨㄛˇ ㄧˇ ㄊㄨㄟˋ ㄑㄩˋ ㄨㄛˇ ㄐㄩㄝˊ ㄈㄟ ㄒㄧㄤˇ ㄧㄠˋ ㄇㄠˋ ㄒㄧㄢˇ ㄕˊ ㄗㄞˋ ㄕˋ ㄆㄛˋ ㄅㄨˋ ㄉㄜˊ ㄧˇ ㄧㄚ˙ ㄙ ㄇㄚˇ ㄧˋ ㄅㄧˋ ㄉㄧㄥˋ ㄕㄨㄞˋ ㄌㄧㄥˇ ㄐㄩㄣ ㄉㄨㄟˋ ㄑㄧㄢˊ ㄨㄤˇ ㄅㄟˇ ㄈㄤ ㄉㄜ˙ ㄕㄢ ㄌㄨˋ ㄦˊ ㄑㄩˋ ㄨㄛˇ ㄧˇ ㄐㄧㄥ ㄇㄧㄥˋ ㄌㄧㄥˋ ㄍㄨㄢ ㄒㄧㄥ ㄓㄤ ㄅㄠ ㄦˋ ㄨㄟˋ ㄐㄧㄤ ㄐㄩㄣ ㄗㄞˋ ㄋㄚˋ ㄅㄧㄢ ㄇㄞˊ ㄈㄨˊ');
const bzhR2_2 = zh('孔明說：「我方只有二千五百名士兵，如果棄城逃跑，想必無法逃遠，如此一來，能不被司馬懿捉住嗎？」', 'ㄎㄨㄥˇ ㄇㄧㄥˊ ㄕㄨㄛ ㄨㄛˇ ㄈㄤ ㄓˇ ㄧㄡˇ ㄦˋ ㄑㄧㄢ ㄨˇ ㄅㄞˇ ㄇㄧㄥˊ ㄕˋ ㄅㄧㄥ ㄖㄨˊ ㄍㄨㄛˇ ㄑㄧˋ ㄔㄥˊ ㄊㄠˊ ㄆㄠˇ ㄒㄧㄤˇ ㄅㄧˋ ㄨˊ ㄈㄚˇ ㄊㄠˊ ㄩㄢˇ ㄖㄨˊ ㄘˇ ㄧ ㄌㄞˊ ㄋㄥˊ ㄅㄨˊ ㄅㄟˋ ㄙ ㄇㄚˇ ㄧˋ ㄓㄨㄛ ㄓㄨˋ ㄇㄚ˙');
const bzhR2_3 = zh('說完，便拍手大笑說：「如果我是司馬懿，就不會輕率的退兵啊！」', 'ㄕㄨㄛ ㄨㄢˊ ㄅㄧㄢˋ ㄆㄞ ㄕㄡˇ ㄉㄚˋ ㄒㄧㄠˋ ㄕㄨㄛ ㄖㄨˊ ㄍㄨㄛˇ ㄨㄛˇ ㄕˋ ㄙ ㄇㄚˇ ㄧˋ ㄐㄧㄡˋ ㄅㄨˊ ㄏㄨㄟˋ ㄑㄧㄥ ㄕㄨㄞˋ ㄉㄜ˙ ㄊㄨㄟˋ ㄅㄧㄥ ㄚ˙');

export const challenges = {
    regular: {
        key: 'typing_task_6',
        title: '第 15 週中英打六關',
        boss: false,
        levels: [
            level(
                1,
                '司馬懿是誰',
                prompt(chSrc('p.95'), l1Main),
                prompt(chSrc('p.95'), l1R1),
                prompt(chSrc('p.95'), l1R2)
            ),
            level(
                2,
                '我的日常',
                prompt(enRev('p.75'), 'I go to bed at nine.'),
                prompt(enRev('p.75'), 'I do my homework at seven thirty.'),
                prompt(enRev('p.75'), "I'd like some steak, please.")
            ),
            level(
                3,
                '故事裡的動作',
                prompt(chSrc('p.96'), l3Main),
                prompt(chSrc('p.98'), l3R1),
                prompt(chSrc('p.103'), l3R2)
            ),
            level(
                4,
                '從問句到回答',
                prompt(enRev('p.75'), 'What time do you have breakfast?', 'I have breakfast at seven thirty.'),
                prompt(enRev('p.75'), 'What would you like to eat for lunch?', "I'd like some dumplings and soup, please."),
                prompt(enRev('p.76'), 'Do you go to bed early, too?', 'Yes, I go to bed at nine thirty.')
            ),
            level(
                5,
                '把長句打完整',
                prompt(chSrc('p.96'), l5Main),
                prompt(chSrc('p.98'), l5R1),
                prompt(chSrc('p.100'), l5R2)
            ),
            level(
                6,
                '中英混打魔王',
                prompt(
                    '康軒國語六上第九課 p.101 ＋ Wonder World 7 Review 2 p.76',
                    l6M1,
                    l6M2,
                    'Great! Early to bed and early to rise.',
                    'What do you have for breakfast?',
                    'I usually have a sandwich and some milk.'
                ),
                prompt(
                    '康軒國語六上第九課 p.100 ＋ Wonder World 7 Review 2 p.77',
                    l6R1,
                    'Guess what? After lunch, we take a nap at twelve forty.',
                    "That's interesting. What time do you go home?",
                    'I go home at four.'
                ),
                prompt(
                    '康軒國語六上第九課 p.102 ＋ Wonder World 7 Review 2 p.77',
                    l6R2,
                    "Oh! It's six thirty now. Time for dinner.",
                    'We have dumplings for dinner today. I have to go!'
                )
            )
        ]
    },
    zh: {
        key: 'typing_boss_zh_1',
        title: '空城計',
        boss: true,
        levels: [
            level(
                1,
                '空城計',
                prompt(chSrc('p.96｜急報抵達'), bzhM1, bzhM2, bzhM3),
                prompt(chSrc('p.98、100｜城樓觀察'), bzhR1_1, bzhR1_2, bzhR1_3, bzhR1_4),
                prompt(chSrc('p.101～102｜孔明解釋'), bzhR2_1, bzhR2_2, bzhR2_3)
            )
        ]
    },
    en: {
        key: 'typing_boss_en_1',
        title: 'Moon Festival',
        boss: true,
        levels: [
            level(
                1,
                'Moon Festival',
                prompt(
                    enFest('p.80～82｜中秋聚會'),
                    'Hi, guys!',
                    'Hi, Amy! We are having a barbecue. Join us!',
                    'Would you like some barbecue?',
                    'Would you like some moon cakes?',
                    "What's wrong?",
                    "Don't eat too fast.",
                    'Would you like to try some pomelos, Joe?',
                    'Sure. Thank you.'
                ),
                prompt(
                    enFest('p.82～84｜柚子的滋味'),
                    'This one looks good.',
                    'But this one tastes good.',
                    "You're right, Amy. It's sweet.",
                    "I like Moon Festival. It's fun!",
                    'Happy Moon Festival!',
                    'Put pomelos in a cool place for one to two weeks.',
                    'The pomelos will become sweet!'
                ),
                prompt(
                    enRev('p.76｜在臺灣的早晨'),
                    'How is your life in Taiwan?',
                    "It's good! But I have to get up very early.",
                    'Why?',
                    'School starts at seven fifty.',
                    'I go to school at seven thirty, so I get up at six forty-five.',
                    "Wow! That's early."
                )
            )
        ]
    }
};
