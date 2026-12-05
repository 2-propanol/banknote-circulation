import test from "node:test";
import assert from "node:assert/strict";
import { applyChange } from "../shared-collection.mjs";
import { summarizeThemes } from "../achievements.mjs";

function database() {
  return { schemaVersion: 5, items: [], collectionIndex: [{country: "日本", region: "東アジア"}],
    lots: [], trades: [], runtime: {mediaDirectory: "GitHub Pages（閲覧専用）"} };
}
const draft = { id: "local-11111111-1111-4111-8111-111111111111", country: "日本", currency: "円",
  denomination: "1000", year: "2024", quantity: 2, condition: "UNC", japanIssueId: "f-1000",
  acquisitionCost: 54321, acquisitionPurpose: "private", privateMemo: "private" };

test("共有登録を再送しても1件だけ保存し、私有データを送らない", () => {
  const db = database();
  const change = {kind: "register", draft};
  assert.ok(applyChange(db, change));
  assert.equal(applyChange(db, change), false);
  assert.throws(() => applyChange(db, {...change, draft: {...draft, quantity: 3}}), /同じID/);
  assert.equal(db.items.length, 1);
  assert.equal(db.items[0].collectionQty, 2);
  assert.equal(db.items[0].region, "東アジア");
  assert.doesNotMatch(JSON.stringify(db), /private|acquisition|54321/);
});

test("最新所蔵で再判定し、枚数や未保有券を達成数に含めない", () => {
  const db = database();
  applyChange(db, {kind: "register", draft});
  db.items.push({id: "five", type: "banknote", country: "日本", japanIssueId: "f-5000", duplicateQty: 1},
    {id: "ten", type: "banknote", country: "日本", title: "F一万円券", year: 2024, collectionQty: 0});
  const exhibit = {kind: "exhibit", id: "boj-f", show: true};
  assert.throws(() => applyChange(db, exhibit), /条件/);
  const theme = summarizeThemes(db).themes.find(({id}) => id === "boj-f");
  assert.equal(theme.ownedCount, 2);
  db.items[2].collectionQty = 1;
  assert.ok(applyChange(db, exhibit));
  assert.equal(applyChange(db, exhibit), false);
  assert.deepEqual(db.achievementExhibits[0].noteIds, ["ten", "five", db.items[0].id]);
  assert.ok(applyChange(db, {...exhibit, show: false}));
  assert.deepEqual(db.achievementExhibits, []);
});

test("代表資料の参照を明示した5ユーロ券だけを数える", () => {
  const db = database();
  const euro = { ...draft, country: "ドイツ", currency: "ユーロ", denomination: "5", year: "2002", japanIssueId: "" };
  applyChange(db, {kind: "register", draft: euro});
  const action = {kind: "exhibit", id: "de-euro-example", show: true};
  assert.throws(() => applyChange(db, action));
  euro.id = "local-22222222-2222-4222-8222-222222222222";
  euro.referenceId = "euro-first-five";
  applyChange(db, {kind: "register", draft: euro});
  assert.ok(applyChange(db, action));
  assert.deepEqual(db.achievementExhibits[0].noteIds, [db.items[0].id]);
});

test("海外の展示は識別できる5券種で解放し、旧展示も終了できる", () => {
  const db = database();
  const action = {kind: "exhibit", id: "world-de", show: true};
  db.items = ["1", "2", "3", "4"].map(denomination => ({
    id: `de-${denomination}`, title: `${denomination}マルク`, type: "banknote",
    country: "ドイツ（ヴァイマル共和国）", currency: "マルク", denomination,
    year: "1923", collectionQty: 1, catalogNumber: `P#${denomination}`
  }));
  db.items.push({...db.items[0], id: "duplicate", country: "ドイツ", collectionQty: 10},
    {...db.items[1], id: "uncatalogued", catalogNumber: ""},
    {...db.items[2], id: "sold", denomination: "5", catalogNumber: "P#5", collectionQty: 0});
  assert.throws(() => applyChange(db, action), /条件/);
  db.items.at(-1).collectionQty = 1;
  assert.equal(applyChange(db, action), true);
  assert.deepEqual(db.achievementExhibits[0].noteIds, ["de-1", "de-2", "de-3", "de-4", "sold"]);
  assert.equal(applyChange(db, action), false);
  db.achievementExhibits.push({ id: "motif-shotoku", title: "旧展示", noteIds: ["de-1"] });
  assert.equal(applyChange(db, {kind: "exhibit", id: "motif-shotoku", show: false}), true);
  assert.equal(db.achievementExhibits.length, 1);
});
