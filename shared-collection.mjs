import { japanBanknotes } from "./japan-banknotes.mjs";

const repository = "https://api.github.com/repos/Rune-markar/folio-7c4e19a2";
const file = repository + "/contents/data/collection.json";
const publicText = (value) => String(value ?? "").trim().slice(0, 160);

export const publicDescriptionFields = [
  ["portrait", "肖像・人物"],
  ["issueBackground", "発行背景"],
  ["socialContext", "当時の社会情勢"],
  ["noteFeatures", "この紙幣の特徴"],
  ["collectionContext", "収蔵資料として"],
  ["motifsFront", "表面のモチーフ"],
  ["motifsBack", "裏面のモチーフ"]
];

export function publicDescription(draft) {
  return Object.fromEntries(publicDescriptionFields.map(([name, label]) => {
    const text = typeof draft[name] === "string" ? draft[name].trim() : "";
    if (!text) throw Error(`「${label}」を入力してください。`);
    return [name, text];
  }));
}

export function publicItem(draft, database) {
  const id = String(draft.id);
  if (!/^local-[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id)) throw Error("登録IDを確認してください。");
  const country = publicText(draft.country);
  const currency = publicText(draft.currency);
  const denomination = publicText(draft.denomination);
  const quantity = Number(draft.quantity);
  if (!country || !currency || !denomination || !Number.isSafeInteger(quantity) || quantity < 1) throw Error("国・通貨・額面・枚数を確認してください。");
  const duplicates = Number(draft.duplicateQty ?? 0);
  if (!Number.isSafeInteger(duplicates) || duplicates < 0 || duplicates > quantity) throw Error("重複枚数は総枚数の範囲で指定してください。");
  const issue = japanBanknotes.find(({id}) => id === draft.japanIssueId);
  if (draft.japanIssueId && (!issue || !["日本", "大日本帝国"].includes(country))) throw Error("日本紙幣の券種と国を確認してください。");
  if (issue) {
    const amount = issue.title.match(/(半|[0-9]+)(円|銭|両|分|朱)(?:券|札)$/);
    const entered = denomination.normalize("NFKC").replaceAll(",", "").replace(/\s/g, "");
    const enteredCurrency = currency.normalize("NFKC").toUpperCase();
    if (amount) {
      const [, value, unit] = amount;
      const face = value === "半" ? "0.5" : value;
      const accepted = new Set([face + unit, value + unit]);
      if (enteredCurrency === unit || (unit === "円" && ["JPY", "日本円"].includes(enteredCurrency))) accepted.add(face);
      if (unit === "銭" && ["円", "JPY", "日本円"].includes(enteredCurrency)) accepted.add(String(Number(face) / 100));
      if (value === "半") accepted.add("50銭");
      if (!accepted.has(entered)) throw Error("入力した額面と選択した券種が一致しません。");
    }
  }
  if (draft.referenceId && (draft.referenceId !== "euro-first-five" || issue || !/^(ユーロ|EUR|euro)$/i.test(currency) || !/^5(?:ユーロ)?$/.test(denomination))) throw Error("ユーロの参照券種と通貨・額面を確認してください。");
  if (issue && draft.year && Number(draft.year) < issue.year) throw Error("発行年が指定した券種の初回発行年より前です。");
  const catalogNumber = publicText(draft.catalogNo);
  const description = publicDescription(draft);
  const motifs = `表：${description.motifsFront}／裏：${description.motifsBack}`;
  // Keep the archive's existing story markers and indent user-entered continuation lines.
  const story = [
    ["肖像・人物：", description.portrait],
    ["発行背景：", description.issueBackground],
    ["当時の社会情勢：", description.socialContext],
    ["特殊な点：", description.noteFeatures],
    ["採用モチーフは、", motifs],
    ["通貨制度と、", description.collectionContext]
  ].map(([marker, text]) => marker + text.replace(/\r\n?|\n/g, "\n  ")).join("\n");
  return {
    id: id.replace("local-", "folio-"), type: "banknote", country,
    region: database.collectionIndex.find(row => row.country === country)?.region || "",
    currency, denomination, year: publicText(draft.year), title: issue?.title ||
      (draft.referenceId ? "第1シリーズ 5ユーロ券" : [country, denomination, currency].join(" ")),
    story, motifs, collectionQty: quantity - duplicates, duplicateQty: duplicates, condition: publicText(draft.condition),
    ...(catalogNumber ? {catalogNumber} : {}), ...(issue ? {japanIssueId: issue.id} : {}),
    ...(draft.referenceId ? {referenceId: draft.referenceId} : {}), cataloguingStatus: "pending"
  };
}

export function applyChange(database, change) {
  if (database.schemaVersion !== 5 || !Array.isArray(database.items) || !Array.isArray(database.collectionIndex) ||
      database.runtime?.mediaDirectory !== "GitHub Pages（閲覧専用）" || database.trades?.length !== 0 || database.lots?.length !== 0)
    throw Error("共有台帳の形式が変わりました。登録を中断しました。");
  if (change.kind !== "register") throw Error("未対応の操作です。");
  const item = publicItem(change.draft, database);
  const existing = database.items.find(row => row.id === item.id);
  if (existing) {
    if (Object.entries(item).every(([key, value]) => existing[key] === value)) return false;
    throw Error("同じIDで異なる資料が登録済みです。");
  }
  database.items.unshift(item);
  database.updatedAt = new Date().toISOString();
  return true;
}

const decode = value => new TextDecoder().decode(Uint8Array.from(atob(value), c => c.charCodeAt(0)));
function encode(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 16384) binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(binary);
}

export async function saveSharedChange(token, change) {
  const headers = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" };
  async function request(url, options = {}) {
    const response = await fetch(url, { headers, cache: "no-store", redirect: "error", ...options });
    if (!response.ok) {
      if ([409, 422].includes(response.status)) throw Error("台帳が更新されたか、登録が拒否されました。内容を確認して再実行してください。");
      throw Error("共有台帳に接続できません（HTTP " + response.status + "）。アーカイブへの書き込み権限を確認してください。");
    }
    return response.json();
  }
  const entry = await request(file + "?ref=main");
  const content = entry.content || (await request(repository + "/git/blobs/" + encodeURIComponent(entry.sha))).content;
  const database = JSON.parse(decode(content));
  if (applyChange(database, change)) {
    await request(file, {method: "PUT", body: JSON.stringify({
      branch: "main", sha: entry.sha, message: "Register a public collection item",
      content: encode(JSON.stringify(database, null, 2) + "\n")
    })});
  }
  return database;
}
