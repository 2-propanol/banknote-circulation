import { japanBanknotes } from "./japan-banknotes.mjs";
import { japanCollectionThemes } from "./japan-collection-themes.mjs";
import { featuredJapanThemes, overseasThemes, recommendTheme, summarizeCatalogue, themeCategories } from "./collection-achievements.mjs";

const source = "https://www.imes.boj.or.jp/cm/history/haifu/mod/meijiiko_shihei.pdf";
export const japanIssueIds = new Set(japanBanknotes.map(({ id }) => id));
// Exact identifying titles used by the existing archive and the reference catalogue.
const titleAliases = {
  "i-5-sen": ["5銭券（楠木正成像）"],
  "i-10-sen": ["10銭券（八紘一宇塔）"],
  "f-10000": ["F一万円券", "F一万円券（渋沢栄一）", "F号一万円券"],
  "f-5000": ["F五千円券", "F五千円券（津田梅子）", "F号五千円券"],
  "f-1000": ["F千円券", "F千円券（北里柴三郎）", "F号千円券"]
};

const titleKey = (title) => String(title || "").normalize("NFKC").replace(/\s+/gu, "").toUpperCase();
const issuesByTitle = new Map(japanBanknotes.flatMap((issue) => [issue.title, ...(titleAliases[issue.id] || [])]
  .map((title) => [titleKey(title), issue])));

export function isJapaneseBanknote(item) {
  return item.type === "banknote" && ["日本", "大日本帝国"].includes(String(item.country || "").trim());
}

function matchIssue(item) {
  if (!isJapaneseBanknote(item)) return "";
  if (japanIssueIds.has(item.japanIssueId)) return item.japanIssueId;
  if (item.japanIssueId) return "";
  const title = titleKey(item.title);
  const issue = issuesByTitle.get(title) || issuesByTitle.get(title.replace(/\([^()]+\)$/, ""));
  const issueYear = String(item.year || "").normalize("NFKC").trim().match(/^(\d{4})(?:$|[-/.年])/);
  return issue && Number(issueYear?.[1]) === issue.year ? issue.id : "";
}

export function summarizeThemes(database, { includeLegacy = false } = {}) {
  const holdings = new Map();
  const unlinked = [];
  const owned = [];
  for (const item of database.items) {
    if (!(Number(item.collectionQty || 0) + Number(item.duplicateQty || 0) > 0) || item.type !== "banknote") continue;
    owned.push(item);
    const issueId = matchIssue(item);
    if (issueId) {
      const items = holdings.get(issueId) || [];
      items.push({ id: item.id, title: item.title });
      holdings.set(issueId, items);
    } else if (isJapaneseBanknote(item) && item.japanIssueId !== "out-of-catalog") {
      unlinked.push({ id: item.id, title: item.title });
    }
  }

  const themes = [...featuredJapanThemes.map(theme => summarizeCatalogue(theme, holdings)), ...overseasThemes(owned)];
  const recommendedThemeId = recommendTheme(themes);
  const legacy = includeLegacy ? japanCollectionThemes.filter(({ id }) => !themes.some(theme => theme.id === id))
    .map(theme => summarizeCatalogue(theme, holdings)) : [];
  if (includeLegacy) {
    const euroItems = owned.filter(item => item.referenceId === "euro-first-five");
    legacy.push({
      id: "de-euro-example", title: "ユーロ現金導入の代表資料",
      scope: "2002年の第1シリーズ5ユーロ券。",
      issues: [{ ownedItems: euroItems }], status: euroItems.length ? "complete" : "unstarted"
    });
  }
  return { themes, legacy, themeCategories, recommendedThemeId, unlinked, issues: japanBanknotes, source };
}
