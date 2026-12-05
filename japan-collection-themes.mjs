import { japanBanknotes } from "./japan-banknotes.mjs";

export const themeCategories = {
  overview: "全体・発行主体",
  series: "シリーズ",
  denomination: "額面",
  era: "発行時期",
  motif: "肖像・図柄"
};

const bankOfJapan = ({ group }) => group === "日本銀行券";

function theme(id, category, title, scope, includes) {
  return { id, category, title, scope, issues: japanBanknotes.filter(includes) };
}

const overview = [
  theme("boj", "overview", "日本銀行券 全券種", "貨幣博物館の「日本銀行券」に掲載された券種を各1種類。政府紙幣・国立銀行紙幣は対象外。", bankOfJapan),
  theme("boj-postwar", "overview", "戦後の日本銀行券（A～F号）", "戦後に発行されたA～F号の各券種。", ({ id }) => /^[a-f]-/.test(id)),
  theme("japan-all", "overview", "日本紙幣 総合目録", "本アーカイブの日本紙幣目録にある明治初期政府紙幣・国立銀行紙幣・日本銀行券・小額政府紙幣。", () => true),
  ...[
    ["government-early", "明治初期政府紙幣"],
    ["national-bank", "国立銀行紙幣"],
    ["government-small", "小額政府紙幣"]
  ].map(([id, group]) => theme(id, "overview", group, `本目録の「${group}」に含まれる各券種。`, (issue) => issue.group === group))
];

const series = [
  theme("boj-f", "series", "F号券 3券種", "2024年発行の一万円券・五千円券・千円券。", ({ id }) => id.startsWith("f-")),
  ...[
    ["e", "E号券"], ["d", "D号券"], ["c", "C号券"], ["b", "B号券"], ["a", "A号券"],
    ["ro", "ろ号券"], ["i", "い号券"], ["tei", "丁号券"], ["hei", "丙号券"], ["otsu", "乙号券"], ["ko", "甲号券"],
    ["kaizo", "日本銀行の改造券"], ["old", "日本銀行の旧券（大黒札）"]
  ].map(([key, title]) => theme(`boj-${key}`, "series", title, `日本銀行券の「${title}」に属する各券種。${key === "old" ? "大黒天の図柄が使われています。" : ""}`,
    (issue) => bankOfJapan(issue) && issue.id.startsWith(`${key}-`))),
  ...[
    ["dajokan", "太政官札"], ["minbusho", "民部省札"], ["okurasho", "大蔵省兌換証券"],
    ["kaitakushi", "開拓使兌換証券"], ["meiji-tsuho", "明治通宝"], ["kaizo-gov", "明治初期の改造紙幣"],
    ["national-old", "国立銀行紙幣の旧券"], ["national-new", "国立銀行紙幣の新券"],
    ["taisho", "大正小額政府紙幣"]
  ].map(([key, title]) => theme(`series-${key}`, "series", title, `本目録の「${title}」に含まれる各券種。`, ({ id }) => id.startsWith(`${key}-`)))
];

const amountNotes = { "50-sen": "半円券を含みます。", 500: "図柄は岩倉具視です。" };

const denominations = [
  theme("boj-1000", "denomination", "歴代の千円券", "日本銀行券の千円券を甲号からF号まで各券種。", (issue) => bankOfJapan(issue) && issue.id.endsWith("-1000")),
  ...[
    ["10000", "一万円", "10000円"], ["5000", "五千円", "5000円"], ["500", "五百円", "500円"],
    ["200", "二百円", "200円"], ["100", "百円", "100円"], ["50", "五十円", "50円"],
    ["20", "二十円", "20円"], ["10", "十円", "10円"], ["5", "五円", "5円"],
    ["2", "二円", "2円"], ["1", "一円", "1円"],
    ["50-sen", "五十銭", "(?:50銭|半円)"], ["20-sen", "二十銭", "20銭"],
    ["10-sen", "十銭", "10銭"], ["5-sen", "五銭", "5銭"]
  ].map(([id, label, amount]) => {
    const faceValue = new RegExp(`(?:^|[^0-9])${amount}券`);
    return theme(`denomination-${id}`, "denomination", `歴代の${label}券`,
      `本目録にある額面${label}の各券種。${amountNotes[id] || ""}`, ({ title }) => faceValue.test(title));
  }),
  theme("denomination-ryo-units", "denomination", "両・分・朱の紙幣", "本目録で額面を両・分・朱で表す各券種。", ({ title }) => /\d+[両分朱]札$/.test(title))
];

const eras = [
  ["1868-1884", "日本銀行券登場前の紙幣", 1868, 1884],
  ["1885-1911", "明治の日本銀行券", 1885, 1911],
  ["1913-1925", "大正期の紙幣（1913～1925年）", 1913, 1925],
  ["1927-1936", "昭和初期の紙幣（1927～1936年）", 1927, 1936],
  ["1937-1945", "戦時期の紙幣（1937～1945年）", 1937, 1945],
  ["1946-1953", "終戦直後の紙幣（1946～1953年）", 1946, 1953],
  ["1950-1969", "戦後の額面拡大期（1950～1969年）", 1950, 1969],
  ["1984-2024", "D・E・F号の紙幣（1984～2024年）", 1984, 2024]
].map(([id, title, first, last]) => theme(`era-${id}`, "era", title,
  `本目録で初回発行年が${first}～${last}年の券種。発行年は券種単位で数えます。`, ({ year }) => year >= first && year <= last));

const motifs = [
  ["shotoku", "聖徳太子", /聖徳太子/],
  ["michizane", "菅原道真", /菅原道真/], ["wake", "和気清麻呂", /和気清麻呂/],
  ["takenouchi", "武内宿禰", /武内宿禰/], ["kamatari", "藤原鎌足", /藤原鎌足/],
  ["fukuzawa", "福沢諭吉", /福沢諭吉/],
  ["jingu", "神功皇后", /神功皇后/], ["itagaki", "板垣退助", /板垣退助/],
  ["chrysanthemum", "菊", /菊/], ["yasukuni", "靖国神社", /靖国神社/],
  ["geometric", "彩紋", /彩紋/], ["buildings", "建築に注目する紙幣", /国会議事堂|守礼門|靖国神社|八紘一宇塔/]
].map(([id, label, pattern]) => theme(`motif-${id}`, "motif",
  id === "buildings" ? label : `${label}が描かれた紙幣`,
  id === "buildings" ? "本目録の代表図柄が国会議事堂・守礼門・靖国神社・八紘一宇塔の券種。"
    : `本目録の代表図柄に「${label}」が含まれる券種。表裏の追加図柄は集計対象外。`,
  ({ design }) => pattern.test(design || "")));

export const japanCollectionThemes = [...overview, ...series, ...denominations, ...eras, ...motifs];
