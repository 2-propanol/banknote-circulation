import { japanBanknotes } from "./japan-banknotes.mjs";

export const themeCategories = {
  japan: "日本",
  major: "主要国・通貨圏",
  holdings: "所蔵の多い国・地域"
};

const isBoj = ({ group }) => group === "日本銀行券";
const catalogue = (id, title, scope, match, parentId) => ({
  id, title, scope, category: "japan", parentId, issues: japanBanknotes.filter(match)
});

const era = (id, title, first, last) => catalogue(id, title,
  "日本銀行券のうち、この時代に初めて発行された券種。",
  issue => isBoj(issue) && issue.year >= first && issue.year <= last, "boj");

export const featuredJapanThemes = [
  catalogue("boj", "日本銀行券", "日本銀行の発券開始から現在まで。初回発行の時代ごとに確認できます。", isBoj),
  era("boj-meiji-taisho", "明治・大正期", 1885, 1926),
  era("boj-showa", "昭和期", 1927, 1988),
  era("boj-heisei", "平成期", 1989, 2018),
  era("boj-f", "令和期（F号券）", 2019, Infinity),
  catalogue("japan-government", "政府紙幣・国立銀行紙幣",
    "明治初期の政府紙幣と国立銀行紙幣、大正・昭和の小額政府紙幣。", issue => !isBoj(issue))
];

export function summarizeCatalogue(theme, holdings) {
  const issues = theme.issues.map(issue => ({ ...issue, ownedItems: holdings.get(issue.id) || [] }));
  return summarizeProgress({ ...theme, issues }, issues.filter(issue => issue.ownedItems.length).length, issues.length);
}

const goal = 5;
const minimumPieces = 5;

const majorCountries = [
  ["us", "アメリカ", ["米国", "アメリカ合衆国"]],
  ["gb", "イギリス", ["英国", "スコットランド", "北アイルランド"]],
  ["de", "ドイツ", ["ドイツ連邦共和国", "ドイツ民主共和国", "東ドイツ", "西ドイツ", "ドイツ帝国", "ドイツ（ヴァイマル共和国）", "ナチス・ドイツ"]],
  ["fr", "フランス", ["フランス共和国"]],
  ["it", "イタリア", ["イタリア共和国", "イタリア王国"]],
  ["cn", "中国", ["中華人民共和国"]],
  ["ru", "ロシア・ソ連", ["ロシア", "ロシア連邦", "ソビエト連邦", "ソ連", "ロシア帝国"]],
  ["ca", "カナダ", []],
  ["au", "オーストラリア", []],
  ["in", "インド", ["インド共和国"]],
  ["br", "ブラジル", ["ブラジル連邦共和国"]],
  ["kr", "韓国", ["大韓民国"]]
];

const normalize = value => String(value ?? "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
const countryIndex = new Map(majorCountries.flatMap(([id, title, aliases]) =>
  [title, ...aliases].map(name => [normalize(name), id])));
const euroCurrencies = new Set(["ユーロ", "eur", "euro"]);
const japanNames = new Set(["日本", "大日本帝国"]);
const euro = ["euro", "ユーロ圏"];

function describe(item) {
  const country = normalize(item.country);
  const unit = normalize(item.currency);
  const currency = euroCurrencies.has(unit) ? "eur" : unit;
  const amount = normalize(item.denomination).replace(/[, ]/g, "").replace(/^(\d+)\.0+$/, "$1");
  const year = normalize(item.year).replace(/[–—〜～]/g, "-").replace(/\s*-\s*/g, "-");
  const catalogNumber = normalize(item.catalogNumber);
  const pick = catalogNumber.match(/^(?:pick|p)\s*[#-]?\s*([a-z]*\d+)/);
  const catalog = pick?.[1] ? `p:${pick[1]}` : /[0-9]/.test(catalogNumber) ? catalogNumber : "";
  const knownEuroIssue = item.referenceId === "euro-first-five";
  const fallback = currency && /^\d/.test(amount) && /^\d{4}(?:$|[-/.年])/.test(year)
    ? JSON.stringify([currency, amount, year]) : "";
  const identifier = knownEuroIssue ? "ref:euro-first-five" : catalog && `catalog:${catalog}`;
  return { item, country, currency, fallback, identifier };
}

function confirmedIssues(records, byCurrency) {
  const region = country => byCurrency ? "" : countryIndex.get(country) || country;
  const fingerprint = record => JSON.stringify([region(record.country), record.fallback]);
  const identified = new Set(records.filter(record => record.identifier && record.fallback).map(fingerprint));
  const issues = new Map();
  for (const record of records) {
    const { item, country, fallback, identifier } = record;
    if (!identifier && (!fallback || (!byCurrency && identified.has(fingerprint(record))))) continue;
    const id = JSON.stringify([region(country), byCurrency && fallback ? fallback : identifier || fallback]);
    if (issues.has(id)) continue;
    issues.set(id, { id, title: item.title, year: item.year, ownedItems: [{ id: item.id, title: item.title }] });
  }
  return [...issues.values()];
}

function summarizeProgress(theme, ownedCount, total) {
  const remaining = Math.max(0, total - ownedCount);
  return {
    ...theme, ownedCount, total, remaining,
    progress: Math.min(100, Math.floor(100 * ownedCount / total)),
    status: remaining === 0 ? "complete" : ownedCount > 0 ? "in-progress" : "unstarted"
  };
}

export function overseasThemes(items) {
  const groups = new Map([...majorCountries, euro].map(([id, title]) => [id, { title, records: [], pieces: 0 }]));
  for (const item of items) {
    const record = describe(item);
    if (record.country && !japanNames.has(record.country) && !["不明", "未確認", "未分類"].includes(record.country)) {
      const id = countryIndex.get(record.country) || "country-" + Array.from(record.country, char => char.codePointAt(0).toString(16)).join("-");
      if (!groups.has(id)) groups.set(id, { title: item.country.trim(), records: [], pieces: 0 });
      const group = groups.get(id);
      group.records.push(record);
      group.pieces += Number(item.collectionQty || 0) + Number(item.duplicateQty || 0);
    }
    if (record.currency === "eur") groups.get("euro").records.push(record);
  }
  const fixed = majorCountries.length + 1;
  const list = [...groups];
  const selected = [...list.slice(0, fixed), ...list.slice(fixed)
    .filter(([, group]) => group.pieces >= minimumPieces)
    .sort(([, a], [, b]) => b.pieces - a.pieces || a.title.localeCompare(b.title, "ja"))];
  return selected.map(([id, group]) => {
    const issues = confirmedIssues(group.records, id === "euro");
    return summarizeProgress({
      id: `world-${id}`, title: group.title, method: "holdings",
      category: id.startsWith("country-") ? "holdings" : "major",
      scope: "台帳で識別できる異なる紙幣を5券種集める。カタログ番号、または通貨・額面・年で照合します。",
      issues
    }, issues.length, goal);
  });
}

export function recommendTheme(themes) {
  const unfinished = themes.filter(theme => theme.remaining > 0 && !themes.some(child => child.parentId === theme.id));
  const inProgress = unfinished.filter(theme => theme.ownedCount > 0);
  return (inProgress.length ? inProgress.sort((a, b) => a.remaining - b.remaining || b.progress - a.progress)[0]
    : unfinished.find(theme => theme.id === "boj-f") || unfinished[0])?.id || null;
}
