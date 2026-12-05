import { japanBanknotes } from "./japan-banknotes.mjs";
import { japanCollectionThemes, themeCategories } from "./japan-collection-themes.mjs";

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

export function summarizeThemes(database) {
  const holdings = new Map();
  const unlinked = [];
  for (const item of database.items) {
    if (!(Number(item.collectionQty || 0) + Number(item.duplicateQty || 0) > 0) || item.type !== "banknote") continue;
    const issueId = matchIssue(item);
    if (issueId) {
      const items = holdings.get(issueId) || [];
      items.push({ id: item.id, title: item.title });
      holdings.set(issueId, items);
    } else if (isJapaneseBanknote(item) && item.japanIssueId !== "out-of-catalog") {
      unlinked.push({ id: item.id, title: item.title });
    }
  }

  const entries = japanCollectionThemes.map((theme) => {
    const issues = theme.issues.map((issue) => ({ ...issue, ownedItems: holdings.get(issue.id) || [] }));
    const ownedCount = issues.filter(({ ownedItems }) => ownedItems.length).length;
    const total = issues.length;
    const remaining = total - ownedCount;
    return {
      ...theme, issues, ownedCount, total, remaining, progress: Math.floor(100 * ownedCount / total),
      status: remaining === 0 ? "complete" : ownedCount > 0 ? "in-progress" : "unstarted"
    };
  });
  const euroItems = database.items.filter((item) => item.referenceId === "euro-first-five" &&
    item.type === "banknote" && Number(item.collectionQty || 0) + Number(item.duplicateQty || 0) > 0);
  entries.push({
    id: "de-euro-example", category: "overview", title: "ユーロ現金導入の代表資料",
    scope: "2002年の第1シリーズ5ユーロ券。登録時に券種を確認した資料を数えます。",
    source: "https://www.ecb.europa.eu/euro/banknotes/current/html/index.en.html",
    issues: [{ id: "euro-first-five", title: "第1シリーズ 5ユーロ券", year: 2002, ownedItems: euroItems }],
    ownedCount: Number(Boolean(euroItems.length)), total: 1, remaining: euroItems.length ? 0 : 1,
    progress: euroItems.length ? 100 : 0, status: euroItems.length ? "complete" : "unstarted"
  });
  const unfinished = entries.filter(({ remaining }) => remaining > 0);
  const inProgress = unfinished.filter(({ ownedCount }) => ownedCount > 0);
  const closest = (inProgress.length ? inProgress : unfinished)
    .sort((left, right) => left.remaining - right.remaining || right.progress - left.progress)[0];
  const starter = inProgress.length ? null : unfinished.find(({ id }) => id === "boj-f");
  const recommendedThemeId = (starter || closest)?.id || null;
  return { themes: entries, themeCategories, recommendedThemeId, unlinked, issues: japanBanknotes, source };
}
