import test from "node:test";
import assert from "node:assert/strict";
import { applyChange } from "../shared-collection.mjs";

function database() {
  return { schemaVersion: 6, items: [], collectionIndex: [{country: "日本", region: "東アジア"}],
    lots: [], trades: [], runtime: {mediaDirectory: "GitHub Pages（閲覧専用）"} };
}
const draft = { id: "local-11111111-1111-4111-8111-111111111111", country: "日本", currency: "円",
  denomination: "1000", year: "2024", quantity: 2, japanIssueId: "f-1000",
  catalogNo: "P-123", condition: "UNC", series: "旧下書きのシリーズ",
  portrait: "北里柴三郎", issueBackground: "発行背景の説明", socialContext: "当時の社会情勢の説明",
  noteFeatures: "特殊印刷", collectionContext: "券面を比較できる。\n発行背景：関連する資料もある。",
  motifsFront: " 北里柴三郎 ", motifsBack: "富嶽三十六景",
  acquisitionCost: 54321, acquisitionPurpose: "private", privateMemo: "private" };

test("共有登録を再送しても1件だけ保存し、私有データを送らない", () => {
  const db = database();
  const change = {kind: "register", draft};
  assert.ok(applyChange(db, change));
  assert.equal(applyChange(db, change), false);
  assert.throws(() => applyChange(db, {...change, draft: {...draft, quantity: 3}}), /同じID/);
  assert.equal(db.items.length, 1);
  assert.equal(db.items[0].id, "folio-11111111-1111-4111-8111-111111111111");
  assert.equal(db.items[0].collectionQty, 2);
  assert.equal(db.items[0].region, "東アジア");
  assert.equal(db.items[0].story, [
    "肖像・人物：北里柴三郎",
    "発行背景：発行背景の説明",
    "当時の社会情勢：当時の社会情勢の説明",
    "特殊な点：特殊印刷",
    "採用モチーフは、表：北里柴三郎／裏：富嶽三十六景",
    "通貨制度と、券面を比較できる。",
    "  発行背景：関連する資料もある。"
  ].join("\n"));
  assert.equal(db.items[0].motifs, "表：北里柴三郎／裏：富嶽三十六景");
  for (const key of ["series", "catalogNo", "catalogNumber", "condition"]) {
    assert.equal(Object.hasOwn(db.items[0], key), false);
  }
  assert.doesNotMatch(JSON.stringify(db), /private|acquisition|54321/);
});

test("新しい登録は移行前の公開台帳へ書き込まない", () => {
  const db = {...database(), schemaVersion: 5};
  assert.throws(() => applyChange(db, {kind: "register", draft}), /形式が変わりました/);
  assert.equal(db.items.length, 0);
});

test("空欄の解説を含む旧下書きは補完してから共有登録する", () => {
  const db = database();
  const change = {kind: "register", draft: {...draft, portrait: "  ", motifsBack: undefined}};
  assert.throws(() => applyChange(db, change), /肖像・人物/);
  change.draft.portrait = "未確認";
  assert.throws(() => applyChange(db, change), /裏面のモチーフ/);
  assert.equal(db.items.length, 0);
  change.draft.motifsBack = "未確認";
  assert.equal(applyChange(db, change), true);
  assert.match(db.items[0].story, /^肖像・人物：未確認/);
  assert.match(db.items[0].motifs, /裏：未確認$/);
});

test("所蔵登録は旧展示の履歴を保持し、手動展示の書き込みは受け付けない", () => {
  const db = database();
  const saved = [{id: "boj-f", title: "旧展示", noteIds: ["public-item"]}];
  db.achievementExhibits = structuredClone(saved);
  assert.equal(applyChange(db, {kind: "register", draft}), true);
  assert.deepEqual(db.achievementExhibits, saved);
  assert.throws(() => applyChange(db, {kind: "exhibit", id: "boj-f", show: false}), /未対応/);
  assert.deepEqual(db.achievementExhibits, saved);
});

test("参照券種の指定は第1シリーズの5ユーロ券として台帳に保存する", () => {
  const db = database();
  const euro = { ...draft, country: "ドイツ", currency: "ユーロ", denomination: "5", year: "2002",
    japanIssueId: "", referenceId: "euro-first-five" };
  assert.throws(() => applyChange(db, {kind: "register", draft: {...euro, denomination: "10"}}), /ユーロ/);
  assert.equal(applyChange(db, {kind: "register", draft: euro}), true);
  assert.equal(db.items[0].referenceId, "euro-first-five");
});
