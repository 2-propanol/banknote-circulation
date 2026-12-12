import { japanBanknotes } from "./japan-banknotes.mjs";
import { saveSharedChange, publicItem, publicDescription, publicDescriptionFields } from "./shared-collection.mjs";

const PUBLIC_SITE="https://rune-markar.github.io/folio-7c4e19a2/";
const PUBLIC_DATA_URL=new URL("data/collection.json",PUBLIC_SITE).href;
const PUBLIC_MUSEUM_URL=new URL("data/museum.json",PUBLIC_SITE).href;
const ACHIEVEMENT_RULES_URL=new URL("achievements.mjs",PUBLIC_SITE).href;
// Keep the original storage keys so existing ledgers and offline caches stay accessible.
const PRIVATE_KEY="banknote-circulation-ledger-v1";
const PRIVATE_MARKET_KEY="banknote-circulation-market-v1";
const PUBLIC_CACHE_KEY="folio-public-collection-cache-v2";
let publicDatabase={schemaVersion:null,updatedAt:"",items:[]};
let publicImageRecords = {};
let privateNotes=loadPrivateNotes();
let privateMarket=marketData(readStorage(PRIVATE_MARKET_KEY));
let packageCandidates=[];
const yen=new Intl.NumberFormat("ja-JP",{style:"currency",currency:"JPY",maximumFractionDigits:0});
const $=id=>document.getElementById(id);
const palette=[["#235f62","#318f82"],["#5f3d78","#9672bc"],["#6b4b2b","#b7813c"],["#25496b","#3e81ab"],["#5c3440","#a45c67"]];

function readStorage(key){
  try{return JSON.parse(localStorage.getItem(key))}
  catch{return null}
}
function ledgerNotes(value){
  if(!Array.isArray(value))throw new Error("private ledger missing");
  return value.filter(note=>!String(note.id).startsWith("demo-"));
}
function loadPrivateNotes(){
  try{return ledgerNotes(readStorage(PRIVATE_KEY))}
  catch{return []}
}
function marketData(value){
  return {
    observations:Array.isArray(value?.observations) ? value.observations : [],
    costs:value?.costs && typeof value.costs==="object" ? value.costs : {},
    decisions:value?.decisions && typeof value.decisions==="object" ? value.decisions : {}
  };
}
function savePrivate(){
  localStorage.setItem(PRIVATE_KEY,JSON.stringify(privateNotes));
  renderPrivateLedger();
}
function saveMarket(){
  localStorage.setItem(PRIVATE_MARKET_KEY,JSON.stringify(privateMarket));
  if ($("surplus").classList.contains("active")) renderPackageStudio();
  else requestViewRender("surplus", renderSurplus);
}
function esc(value){return String(value??"").replace(/[&<>'"]/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[char]))}
function noteName(note){return `${note.country} ${note.denomination} ${note.currency}`}

const countryCodes = new Map(Object.entries({
  アメリカ: "US", アメリカ合衆国: "US", アルゼンチン: "AR", アンゴラ: "AO", イギリス: "GB", イタリア: "IT",
  ウクライナ: "UA", ウズベキスタン: "UZ", エジプト: "EG", エリトリア: "ER", オランダ: "NL", オーストラリア: "AU",
  オーストリア: "AT", オーストリア共和国: "AT", カザフスタン: "KZ", カナダ: "CA", ガイアナ: "GY", キルギス: "KG",
  ギニア: "GN", ギニアビサウ: "GW", クロアチア: "HR", ケニア: "KE", シリア: "SY", スウェーデン: "SE",
  スペイン: "ES", ソマリア: "SO", タジキスタン: "TJ", チリ: "CL", デンマーク: "DK", トルクメニスタン: "TM",
  トルコ: "TR", トルコ共和国: "TR", ドイツ: "DE", ハンガリー: "HU", バーレーン: "BH", フィリピン: "PH",
  フィンランド: "FI", フィンランド共和国: "FI", フランス: "FR", フランス共和国: "FR", ブラジル: "BR",
  ブルガリア: "BG", ブルンジ: "BI", ベネズエラ: "VE", ベラルーシ: "BY", ペルー: "PE", ホンジュラス: "HN",
  ポーランド: "PL", マラウイ: "MW", マレーシア: "MY", ミャンマー: "MM", メキシコ: "MX", モルドバ: "MD",
  モンゴル: "MN", ルーマニア: "RO", レバノン: "LB", ロシア: "RU", ロシア連邦: "RU", 台湾: "TW", 中華民国: "TW",
  北マケドニア: "MK", 南アフリカ: "ZA", 南アフリカ共和国: "ZA", 南スーダン: "SS", 日本: "JP", 北朝鮮: "KP",
  朝鮮民主主義人民共和国: "KP", 香港: "HK", 欧州連合: "EU", ユーロ圏: "EU"
}));

function countryFlag(country) {
  const code = countryCodes.get(country.trim());
  if (!code) return "";
  // ISO region codes become flag emoji as pairs of Unicode regional indicators.
  const base = 0x1f1e6 - "A".charCodeAt(0);
  return String.fromCodePoint(base + code.charCodeAt(0), base + code.charCodeAt(1));
}
function colors(note){return palette[Math.abs([...note.id].reduce((sum,char)=>sum+char.charCodeAt(0),0))%palette.length]}
function imageUrl(path){if(!path)return "";try{return new URL(path,PUBLIC_SITE).href}catch{return ""}}
function visual(note){
  if (Number(note.quantity) <= 0) return "";
  const [a,b] = colors(note);
  let path = note.imageFront;
  let side = "front";
  let screenOnly = false;
  if (note.source === "world-banknote-archive") {
    const records = publicImageRecords[note.id];
    if (!records?.front?.display || records.front.file !== path) {
      side = "back";
      path = records?.back?.display && records.back.file === note.imageBack ? note.imageBack : "";
    }
    screenOnly = !records?.[side]?.print;
  }
  const url = imageUrl(path);
  const image = url ? `<img src="${esc(url)}" alt="${esc(noteName(note))}の${side === "front" ? "表面" : "裏面"}" loading="lazy"${screenOnly ? ' data-screen-only' : ""}>` : "";
  return `<div class="note-visual${url ? " has-image" : ""}" style="--note-a:${a};--note-b:${b}">${image}<small>画像なし</small><b>${esc(note.denomination)}</b></div>`;
}

document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.matches(".note-visual > img")) return;
  const visual = image.parentElement;
  visual.classList.remove("has-image");
  visual.querySelector("small").textContent = "画像を読み込めません";
  image.remove();
}, true);

async function loadPublicImageRecords() {
  try {
    const response = await fetch(PUBLIC_MUSEUM_URL, {cache:"no-cache"});
    if (response.ok) return (await response.json()).imageRecords || {};
  } catch {}
  return {};
}
function normalizePublic(item){
  const duplicateQty=Number(item.duplicateQty||0),collectionQty=Number(item.collectionQty||0);
  return {id:item.id,source:"world-banknote-archive",country:item.country||"",region:item.region||"",currency:item.currency||"",denomination:item.denomination||"",year:item.year||"",quantity:collectionQty+duplicateQty,collectionQty,duplicateQty,status:duplicateQty>0?"Sale Candidate":"Collection",acquisitionCost:0,acquisitionPurpose:"公開所蔵データ",imageFront:item.images?.front||"",imageBack:item.images?.back||"",story:item.story||""};
}
function setText(value,...ids){
  for(const id of ids)$(id).textContent=value;
}
function evidenceWeight(level){return level==="exact"?3:level==="close"?1.5:.5}
function candidateFor(id){return packageCandidates.find(candidate=>candidate.id===id)}
function candidatePayload(candidate){
  return {purpose:"紙幣パッケージの成約相場調査",packageType:candidate.type,packageTitle:candidate.title,items:candidate.items.map(note=>({sourceItemId:note.id,country:note.country,currency:note.currency,denomination:note.denomination,issueYear:note.year}))};
}
function renderPackageStudio(){
  const grid=$("package-grid");
  if(!packageCandidates.length){grid.innerHTML='<p class="empty-state">パッケージを構成できる余剰はありません。</p>';return}
  const byCandidate = new Map();
  for (const row of privateMarket.observations) {
    if (!byCandidate.has(row.candidateId)) byCandidate.set(row.candidateId, []);
    byCandidate.get(row.candidateId).push({...row, weight:evidenceWeight(row.matchLevel)});
  }
  grid.innerHTML=packageCandidates.map(candidate=>{
    const observations = byCandidate.get(candidate.id) || [];
    const costs=privateMarket.costs[candidate.id]||{};
    const prices=BLLPricing.calculatePriceBands(observations,costs);
    const accepted=privateMarket.decisions[candidate.id]==="accepted";
    const itemNames=candidate.items.map(noteName).join(" / ");
    const priceBlock=observations.length?`<div class="price-bands"><div><span>早期</span><b>${yen.format(prices.quick)}</b></div><div class="recommended"><span>推奨</span><b>${yen.format(prices.recommended)}</b></div><div><span>長期</span><b>${yen.format(prices.patient)}</b></div></div><p class="price-evidence">成約証拠 ${observations.length}件 · 確信度 ${prices.confidence.level} · 最低線 ${yen.format(prices.floor)}</p>`:`<div class="unpriced"><b>価格は未算定</b><span>成約事例を入力すると価格帯を計算します</span></div>`;
    return `<article class="package-card${accepted?" accepted":""}"><div class="package-top"><span class="proposal-tag">${accepted?"採用済み":"未確認の提案"}</span><small>${candidate.pieceCount}枚</small></div><h3>${esc(candidate.title)}</h3><div class="package-items">${esc(itemNames)}</div>${priceBlock}<div class="package-actions"><button class="secondary-action" data-open-market="${esc(candidate.id)}">＋ 成約事例</button><button class="secondary-action" data-research="${esc(candidate.id)}">調査データ</button><button class="${accepted?"secondary-action":"primary-action"}" data-approve-package="${esc(candidate.id)}">${accepted?"採用を取消":"候補を採用"}</button>${observations.length?`<button class="text-action" data-clear-market="${esc(candidate.id)}">証拠を消去</button>`:""}</div></article>`;
  }).join("");
}
function readPublicCollection(data){
  if(!Array.isArray(data?.items))throw new Error("items missing");
  return {
    schemaVersion:data.schemaVersion,
    updatedAt:data.updatedAt,
    items:data.items.map(normalizePublic)
  };
}
let sharedDatabase;
function acceptCollection(data) {
  const collection = readPublicCollection(data);
  if (sharedDatabase && Date.parse(sharedDatabase.updatedAt) > Date.parse(data.updatedAt)) return;
  publicDatabase = collection;
  sharedDatabase = data;
}
async function syncPublicCollection(){
  const refreshButton = $("sync-now");
  if (refreshButton.disabled) return;
  refreshButton.disabled = true;
  const previousSnapshot = publishedSnapshot;
  const rules = import(ACHIEVEMENT_RULES_URL).catch(() => null);
  const state=$("sync-state");state.className="";state.innerHTML="<i></i> 同期中";setText("公開サイトを確認しています","sync-updated");
  try{
    const [response, imageRecords] = await Promise.all([
      fetch(PUBLIC_DATA_URL, {cache:"no-store"}), loadPublicImageRecords()
    ]);
    publicImageRecords = imageRecords;
    if(!response.ok)throw new Error(`HTTP ${response.status}`);
    const data=await response.json();
    acceptCollection(data);
    publishedSnapshot = data;
    snapshotFromCache = false;
    try { localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(data)); } catch {}
    const pending = Date.parse(sharedDatabase.updatedAt) > Date.parse(data.updatedAt);
    state.innerHTML = pending ? "<i></i> 公開待ち" : "<i></i> 同期済み";
    setText(pending ? "収集実績と展示は公開データ更新後に反映されます。"
      : `schema v${data.schemaVersion} · 更新 ${data.updatedAt||"不明"}`, "sync-updated");
  }catch(error){
    snapshotFromCache = Boolean(publishedSnapshot);
    achievementLoadFailed = !publishedSnapshot;
    state.className="error";state.innerHTML="<i></i> 同期エラー";
    setText(publicDatabase.items.length?"前回取得データを表示中":"公開データを取得できません","sync-updated");
  }
  renderPublicCollection();
  try {
    if (!publishedSnapshot) return;
    const { summarizeThemes } = await rules;
    const previous = analysis || (!snapshotFromCache && previousSnapshot && summarizeThemes(previousSnapshot));
    analysis = indexAchievements(summarizeThemes(publishedSnapshot), publishedSnapshot.items);
    if ($("theme-category").options.length === 1) {
      for (const [key, label] of Object.entries(analysis.themeCategories)) $("theme-category").add(new Option(label, key));
    }
    if (previous && !snapshotFromCache) {
      const incomplete = new Set(previous.themes.filter(theme => theme.status !== "complete").map(theme => theme.id));
      announceAchievements(analysis.themes.filter(theme => theme.status === "complete" && incomplete.has(theme.id)));
    }
  } catch {
    analysis = undefined;
    achievementLoadFailed = true;
  } finally {
    refreshButton.disabled = false;
    requestViewRender("achievements", renderAchievements);
  }
}

// Keep summary counts and notifications live, but build lists only when visible.
const pendingViews = new Map();
function requestViewRender(view, render) {
  if ($(view).classList.contains("active")) render();
  else pendingViews.set(view, render);
}

function renderPublicCollection(){
  const publicItems=publicDatabase.items;
  let totalPieces = 0, duplicatePieces = 0, duplicateTypes = 0;
  for (const note of publicItems) {
    totalPieces += note.quantity;
    duplicatePieces += note.duplicateQty;
    if (note.duplicateQty > 0) duplicateTypes++;
  }
  setText(publicItems.length,"metric-types","nav-collection-count");
  setText(totalPieces,"metric-quantity");
  setText(duplicatePieces,"metric-surplus","nav-surplus-count","pipeline-candidate");
  setText(duplicateTypes,"surplus-count");
  requestViewRender("surplus", renderSurplus);
  renderPrivateLedger();
}
function renderSurplus(){
  const duplicateItems = publicDatabase.items.filter(note => note.duplicateQty > 0);
  $("surplus-list").innerHTML=duplicateItems.length?duplicateItems.map(note=>`<article class="surplus-item">${visual(note)}<div><b>${esc(noteName(note))}</b><small>本蔵${note.collectionQty}枚 + 重複${note.duplicateQty}枚</small></div></article>`).join(""):'<p class="empty-state">公開データ上の重複はありません。</p>';
  packageCandidates=BLLPricing.buildPackageCandidates(duplicateItems);
  renderPackageStudio();
}
function renderPrivateLedger(){
  const year=String(new Date().getFullYear());
  let sales=0,cost=0,listed=0,sold=0;
  for(const note of privateNotes){
    if(note.status==="Listed")listed++;
    if(note.status!=="Sold")continue;
    sold++;
    if(String(note.soldAt||"").startsWith(year)){
      sales+=Number(note.salePrice)||0;
      cost+=Number(note.feesShipping)||0;
    }
  }
  setText(year,"current-year","records-year");
  setText(yen.format(sales-cost),"metric-recovery","hero-net-total","hero-recovery-total","net-total");
  setText(yen.format(sales),"hero-sales-total","sales-total");
  setText(yen.format(cost),"hero-cost-total","cost-total");
  setText(listed,"pipeline-listed");
  setText(sold,"pipeline-sold");
  const recent=publicDatabase.items.length?publicDatabase.items:privateNotes;
  $("recent-grid").innerHTML=recent.slice(0,3).map(note=>`<article class="recent-card">${visual(note)}<div class="recent-info"><b>${esc(noteName(note))}</b><span>${esc(note.year || "年不明")}</span></div></article>`).join("");
  // Public records, image permissions and local drafts can all change a card.
  collectionRows = null;
  $("collection-grid").replaceChildren();
  requestViewRender("collection", renderCollection);
}

let collectionRows;
function buildCollectionRows() {
  const ids = new Set(publicDatabase.items.map(note => note.id));
  const localOnly = privateNotes.filter(note => !ids.has(String(note.id).replace(/^local-/, "folio-")));
  return [...publicDatabase.items, ...localOnly].map(note => ({
    note,
    search: [note.country, note.region, note.currency, note.denomination, note.year].join(" ").toLowerCase(),
    card: null
  }));
}

function renderCollection(){
  const query=$("search").value.trim().toLowerCase();
  const status=$("status-filter").value;
  const grid = $("collection-grid");
  collectionRows ??= buildCollectionRows();
  const shown = [];
  for (const row of collectionRows) {
    if ((status && row.note.status !== status) || !row.search.includes(query)) {
      row.card?.remove();
      continue;
    }
    shown.push(row);
  }
  const missing = shown.filter(row => !row.card);
  if (missing.length) {
    const template = document.createElement("template");
    template.innerHTML = missing.map(row => collectionCard(row.note)).join("");
    const cards = template.content.querySelectorAll(".note-card");
    missing.forEach((row, index) => { row.card = cards[index]; });
  }
  let previous = null;
  for (const row of shown) {
    if (!row.card.parentElement) {
      grid.insertBefore(row.card, previous ? previous.nextElementSibling : grid.firstElementChild);
    }
    previous = row.card;
  }
  $("empty-state").hidden = shown.length > 0;
}
function collectionCard(note) {
  const title = [note.denomination, note.currency].filter(Boolean).join(" ");
  const country = String(note.country || "");
  const flag = countryFlag(country);
  const fromArchive = note.source === "world-banknote-archive";
  const actions = fromArchive
    ? `<a class="delete" href="${PUBLIC_SITE}?note=${encodeURIComponent(note.id)}">参照 ↗</a>`
    : `<button class="delete" data-edit-draft="${esc(note.id)}">編集</button><button class="delete" data-share="${esc(note.id)}">共有台帳に登録</button><button class="delete" data-delete="${esc(note.id)}">削除</button>`;

  return `<article class="note-card">
    ${visual(note)}
    <div class="note-info">
      <h3>${esc(title || "額面不明")}</h3>
      ${country ? `<p class="note-country">${flag ? `<span class="note-flag" aria-hidden="true">${flag}</span>` : ""}${esc(country)}</p>` : ""}
      <p>${esc(note.year || "年不明")}</p>
      <div class="note-meta">
        <div><span>総枚数</span><b>${esc(note.quantity)}枚</b></div>
        <div><span>重複</span><b>${esc(note.duplicateQty || 0)}枚</b></div>
      </div>
      <div class="note-actions"><span class="status">${fromArchive ? "WBA · " : ""}${esc(note.status)}</span>${actions}</div>
    </div>
  </article>`;
}

function showView(view){
  const safe=["dashboard","collection","surplus","records","achievements"].includes(view)?view:"dashboard";
  document.querySelectorAll("[data-view]").forEach(element=>element.classList.toggle("active",element.dataset.view===safe));
  document.querySelectorAll("[data-view-link]").forEach(element=>element.classList.toggle("active",element.dataset.viewLink===safe));
  const render = pendingViews.get(safe);
  pendingViews.delete(safe);
  render?.();
  if(location.hash!==`#${safe}`)history.replaceState(null,"",`#${safe}`);
  scrollTo({top:0,behavior:"smooth"});
}
function toast(message){$("toast").textContent=message;$("toast").classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>$("toast").classList.remove("show"),2000)}

document.addEventListener("click",event=>{
  const link=event.target.closest("[data-view-link]");if(link){event.preventDefault();showView(link.dataset.viewLink)}
  const button=event.target.closest("[data-delete]");if(button){const note=privateNotes.find(item=>item.id===button.dataset.delete);if(note&&confirm(`${noteName(note)} を削除しますか？`)){privateNotes=privateNotes.filter(item=>item.id!==note.id);savePrivate();toast("ローカル登録を削除しました")}}
  const marketButton=event.target.closest("[data-open-market]");if(marketButton){
    const candidate=candidateFor(marketButton.dataset.openMarket);if(!candidate)return;
    const form=$("market-form"),costs=privateMarket.costs[candidate.id]||{};form.reset();form.elements.candidateId.value=candidate.id;
    ["allocatedCost","packagingCost","sellerShipping","feeRate","targetRecovery"].forEach(name=>{if(costs[name]!==undefined)form.elements[name].value=costs[name]});
    $("market-candidate-summary").innerHTML=`<b>${esc(candidate.title)}</b><span>${candidate.pieceCount}枚 · ${candidate.items.length}種類</span>`;$("market-dialog").showModal();
  }
  const researchButton=event.target.closest("[data-research]");if(researchButton){const candidate=candidateFor(researchButton.dataset.research);if(candidate){$("research-payload").textContent=JSON.stringify(candidatePayload(candidate),null,2);$("research-dialog").showModal()}}
  const approveButton=event.target.closest("[data-approve-package]");if(approveButton){const id=approveButton.dataset.approvePackage;privateMarket.decisions[id]=privateMarket.decisions[id]==="accepted"?"proposed":"accepted";saveMarket();toast(privateMarket.decisions[id]==="accepted"?"パッケージ候補を採用しました":"採用を取り消しました")}
  const clearButton=event.target.closest("[data-clear-market]");if(clearButton&&confirm("この候補の成約証拠をすべて消去しますか？")){privateMarket.observations=privateMarket.observations.filter(row=>row.candidateId!==clearButton.dataset.clearMarket);saveMarket();toast("成約証拠を消去しました")}
});
const registerForm = $("register-form");
const registerStatus = $("register-status");
let editingDraft;
function openRegister(draft) {
  editingDraft = draft;
  registerForm.reset();
  registerStatus.hidden = true;
  if (draft) {
    for (const field of registerForm.elements) {
      if (field.name && draft[field.name] != null) field.value = draft[field.name];
    }
    registerForm.elements.issue.value = draft.japanIssueId || draft.referenceId || "";
  }
  const dialog = $("register-dialog");
  dialog.showModal();
  dialog.scrollTop = 0;
}
document.querySelectorAll("[data-open-register]").forEach(button=>button.addEventListener("click",()=>openRegister()));
document.querySelectorAll("[data-close-register]").forEach(button=>button.addEventListener("click",()=>$("register-dialog").close()));
registerForm.addEventListener("submit",event=>{
  event.preventDefault();
  const form = new FormData(registerForm);
  const issue = form.get("issue");
  const quantity = Number(form.get("quantity"));
  const duplicateQty = Number(form.get("duplicateQty"));
  const draft = {
    ...(editingDraft || {id: `local-${crypto.randomUUID()}`, source: "local", status: "Local Draft", salePrice: 0, feesShipping: 0, soldAt: ""}),
    japanIssueId: issue === "euro-first-five" ? "" : issue,
    referenceId: issue === "euro-first-five" ? issue : "",
    country: form.get("country"),
    currency: form.get("currency"),
    denomination: form.get("denomination"),
    year: form.get("year"),
    quantity, collectionQty: quantity - duplicateQty, duplicateQty,
    acquisitionCost: Number(form.get("acquisitionCost")),
    acquisitionPurpose: form.get("acquisitionPurpose"),
    ...Object.fromEntries(publicDescriptionFields.map(([name]) => [name, form.get(name)]))
  };
  try {
    publicItem(draft, sharedDatabase || {collectionIndex: []});
  } catch (error) {
    registerStatus.textContent = error.message;
    registerStatus.hidden = false;
    return;
  }
  privateNotes = editingDraft ? privateNotes.map(note => note.id === draft.id ? draft : note) : [draft, ...privateNotes];
  savePrivate();
  $("register-dialog").close();
  showView("collection");
  preparePublish(draft);
});
document.querySelector("[data-close-market]").addEventListener("click",()=>$("market-dialog").close());
$("market-form").addEventListener("submit",event=>{
  event.preventDefault();const form=new FormData(event.currentTarget),candidateId=form.get("candidateId");
  privateMarket.observations.push({id:crypto.randomUUID(),candidateId,marketplace:form.get("marketplace"),matchLevel:form.get("matchLevel"),soldPrice:Number(form.get("soldPrice")),shippingPrice:Number(form.get("shippingPrice")),soldAt:form.get("soldAt"),listingUrl:form.get("listingUrl"),recordedAt:new Date().toISOString()});
  privateMarket.costs[candidateId]={allocatedCost:Number(form.get("allocatedCost")),packagingCost:Number(form.get("packagingCost")),sellerShipping:Number(form.get("sellerShipping")),feeRate:Number(form.get("feeRate")),targetRecovery:Number(form.get("targetRecovery"))};
  saveMarket();$("market-dialog").close();toast("成約証拠を保存し、価格を再計算しました");
});
$("copy-research").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("research-payload").textContent);toast("調査用JSONをコピーしました")}catch{toast("コピーできませんでした")}});
["search","status-filter"].forEach(id=>$(id).addEventListener("input",renderCollection));
$("sync-now").addEventListener("click",syncPublicCollection);
$("export-data").addEventListener("click",()=>{
  const payload={schemaVersion:2,exportedAt:new Date().toISOString(),publicSource:{url:PUBLIC_DATA_URL,schemaVersion:publicDatabase.schemaVersion,updatedAt:publicDatabase.updatedAt},privateLedger:privateNotes,privateMarket};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),anchor=document.createElement("a");anchor.href=url;anchor.download=`banknote-lifecycle-ledger-${new Date().toISOString().slice(0,10)}.json`;anchor.click();URL.revokeObjectURL(url);toast("連携情報と私有台帳を書き出しました");
});
$("import-data").addEventListener("change",async event=>{
  const input=event.currentTarget;
  try{
    const data=JSON.parse(await input.files[0].text());
    const list=Array.isArray(data) ? data : data.privateLedger||data.banknotes;
    privateNotes=ledgerNotes(list);
    if(data.privateMarket){
      privateMarket=marketData(data.privateMarket);
      saveMarket();
    }
    savePrivate();
    toast("私有台帳と市場証拠を読み込みました");
  }catch{
    alert("Banknote Lifecycle Ledgerのバックアップを読み込めません。台帳のJSONファイルを選んでください。");
  }
  input.value="";
});
$("reset-demo").textContent="ローカル下書きを消去";
$("reset-demo").addEventListener("click",()=>{
  if(!confirm("ローカル下書き、私有台帳、市場証拠を消去しますか？"))return;
  privateNotes=[];
  privateMarket=marketData();
  localStorage.removeItem(PRIVATE_MARKET_KEY);
  requestViewRender("surplus", renderSurplus);
  savePrivate();
  toast("ローカルデータを消去しました");
});
const issueSelect = $("register-form").elements.issue;
for (const issue of japanBanknotes) issueSelect.add(new Option(issue.title + " · " + issue.year, issue.id));
issueSelect.add(new Option("第1シリーズ 5ユーロ券", "euro-first-five"));
let analysis;
let publishedSnapshot;
let snapshotFromCache = false;
let achievementLoadFailed = false;
let themePage = 0;
const themesPerPage = 24;
let pendingDraft;
function announceAchievements(themes) {
  if (!themes.length) return;
  const title = `「${themes[0].title}」`;
  const subject = themes.length === 1 ? title : `${title}など${themes.length}件`;
  showAchievementNotice(`${subject}の収集実績を達成しました。`);
}
function showAchievementNotice(message) {
  $("achievement-notice-title").textContent = message;
  $("achievement-notice-message").textContent = "達成した実績は世界紙幣アーカイブの展示室に自動で掲載されます。";
  $("achievement-notice-actions").hidden = false;
  const notice = $("achievement-notice");
  notice.classList.add("is-visible");
  notice.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  notice.animate([
    { opacity: 0, transform: "translateY(16px) scale(.975)" },
    { opacity: 1, transform: "translateY(-2px) scale(1.005)", offset: .7, easing: "ease-in-out" },
    { opacity: 1, transform: "translateY(0) scale(1)" }
  ], { duration: 620, easing: "ease-out" });
  $("achievement-notice-shine").animate([
    { opacity: 0, transform: "translateX(-135%) skewX(-16deg)" },
    { opacity: 1, offset: .27 },
    { opacity: 0, transform: "translateX(360%) skewX(-16deg)" }
  ], { delay: 120, duration: 720, easing: "ease-out" });
}
$("preview-achievement").onclick = () => showAchievementNotice("【仮達成】「サンプルテーマ」の収集実績を達成しました。");
$("achievement-notice-close").onclick = () => {
  $("achievement-notice").classList.remove("is-visible");
  $("achievement-notice-actions").hidden = true;
  $("achievement-notice-title").textContent = "";
  $("achievement-notice-message").textContent = "";
};
function indexAchievements(summary, items) {
  const { themes, exhibits, themeCategories, recommendedThemeId } = summary;
  const byId = new Map(themes.map(theme => [theme.id, theme]));
  const children = new Map();
  const search = new Map();
  for (const theme of themes) {
    search.set(theme, (theme.title + theme.scope).normalize("NFKC").toLowerCase());
    if (!children.has(theme.parentId)) children.set(theme.parentId, []);
    children.get(theme.parentId).push(theme);
  }
  return {
    ...summary, search, children,
    roots: themes.filter(theme => !theme.parentId),
    complete: themes.filter(theme => theme.status === "complete").length,
    recommendation: byId.get(recommendedThemeId),
    categoryOrder: Object.keys(themeCategories),
    published: new Map(exhibits.map(exhibit => [exhibit.id, exhibit])),
    former: exhibits.filter(exhibit => !byId.has(exhibit.id)),
    noteTitles: new Map(items.map(({ id, title }) => [id, title]))
  };
}

function renderAchievements() {
  if (!analysis) {
    $("theme-pages").hidden = true;
    $("theme-list").innerHTML = "";
    $("achievement-summary").textContent = achievementLoadFailed
      ? "収集実績を読み込めませんでした。ページを再読み込みしてください。"
      : "共有台帳を読み込むと実績を確認できます。";
    return;
  }
  const { exhibits, themeCategories, noteTitles, roots, complete, recommendation,
    search, children, categoryOrder, published, former } = analysis;
  $("achievement-summary").textContent = (snapshotFromCache ? "前回の公開データ · " : "") +
    analysis.themes.length + "テーマ中 " + complete + "件達成 · 実績展 " + exhibits.length + "件" +
    (recommendation ? " · 次の候補「" + recommendation.title + "」まで残り" + recommendation.remaining + "券種" : "") +
    (analysis.unlinked.length ? " · 券種未照合の日本紙幣 " + analysis.unlinked.length + "件" : "");
  const status = $("theme-status").value, category = $("theme-category").value;
  const query = $("theme-search").value.trim().normalize("NFKC").toLowerCase();
  const matches = theme => (!status || theme.status === status) &&
    (!query || search.get(theme).includes(query));
  const childrenOf = theme => children.get(theme.id) || [];
  const visible = roots.filter(theme => (!category || theme.category === category) &&
    (matches(theme) || childrenOf(theme).some(matches)));
  if ($("theme-sort").value === "progress") {
    visible.sort((left, right) => right.progress - left.progress);
  }
  visible.sort((left, right) => categoryOrder.indexOf(left.category) - categoryOrder.indexOf(right.category));
  themePage = Math.max(0, Math.min(themePage, Math.ceil(visible.length / themesPerPage) - 1));
  const start = themePage * themesPerPage;
  const page = visible.slice(start, start + themesPerPage);
  $("theme-pages").hidden = visible.length <= themesPerPage;
  $("theme-prev").disabled = themePage === 0;
  $("theme-next").disabled = start + page.length >= visible.length;
  $("theme-count").textContent = visible.length + "件中 " + (start + 1) + "～" + (start + page.length) + "件";
  const labels = {complete: "達成", "in-progress": "収集中", unstarted: "未着手"};
  const opened = new Set([...$("theme-list").querySelectorAll("details[open]")].map(row => row.dataset.theme));
  const issueFilter = $("issue-status").value;
  function renderExhibit(exhibit) {
    const url = `${PUBLIC_SITE}?view=exhibits&exhibit=achievement-${encodeURIComponent(exhibit.id)}`;
    return `<div data-achievement-exhibit="${esc(exhibit.id)}">
      <p><a href="${url}">アーカイブの展示を見る ↗</a> · 代表資料 ${exhibit.noteIds.length}件</p>
      <ul>${exhibit.noteIds.map(id =>
        `<li><a href="${PUBLIC_SITE}?note=${encodeURIComponent(id)}">${esc(noteTitles.get(id) || "収蔵資料")}</a></li>`).join("")}</ul>
    </div>`;
  }
  function renderTheme(theme, children = []) {
    const exhibit = published.get(theme.id);
    const overseas = theme.method === "holdings";
    const issues = theme.issues.filter(issue => !issueFilter || (issueFilter === "owned") === Boolean(issue.ownedItems.length))
      .map(issue => `<li>${esc(issue.title || "名称未確認")}${issue.year ? "（" + esc(issue.year) + "）" : ""} ·
        ${issue.ownedItems.length ? `<a href="${PUBLIC_SITE}?note=${encodeURIComponent(issue.ownedItems[0].id)}">確認済み · 収蔵品を見る</a>` : "未確認"}</li>`).join("");
    const open = opened.has(theme.id) || Boolean((query || status) && children.length);
    const count = overseas ? `${theme.ownedCount}券種所蔵 · 目標${theme.total}券種` : `${theme.ownedCount}/${theme.total}券種`;
    const detail = overseas && issueFilter === "missing" ? "<p>海外実績は、所蔵券種数を目標にします。</p>"
      : `<ul>${issues || "<li>該当する券種はありません。</li>"}</ul>`;
    return `<details class="theme-row" data-theme="${esc(theme.id)}" ${open ? "open" : ""}><summary>${esc(theme.title)} · ${labels[theme.status]} ${count}${theme.id === analysis.recommendedThemeId ? " · おすすめ" : ""}${exhibit ? " · 展示中" : ""}</summary>
      <p>${esc(theme.scope)}${overseas ? "" : ` <a href="${esc(analysis.source)}">券種の出典</a>`}</p>
      <progress value="${Math.min(theme.ownedCount, theme.total)}" max="${theme.total}" aria-label="収集進捗"></progress>
      ${exhibit ? renderExhibit(exhibit) : ""}
      ${children.length ? `<div class="theme-children">${children.map(child => renderTheme(child)).join("")}</div>`
        : theme.id === "boj" ? "" : detail}</details>`;
  }
  const groups = Object.entries(themeCategories).map(([id, label]) => {
    const rows = page.filter(theme => theme.category === id);
    return rows.length ? `<section class="theme-group"><h2>${label}</h2>${rows.map(theme =>
      renderTheme(theme, childrenOf(theme).filter(child => matches(child) || (!status && matches(theme))))).join("")}</section>` : "";
  }).join("");
  $("theme-list").innerHTML = (groups || "<p>条件に合う実績はありません。</p>") +
    (former.length ? `<details class="theme-row"><summary>以前の実績から公開中の展示</summary>${former.map(exhibit =>
      `<h3>${esc(exhibit.title)}</h3>${renderExhibit(exhibit)}`).join("")}</details>` : "");

}
for (const id of ["theme-status", "theme-search", "theme-category", "theme-sort", "issue-status"]) $(id).addEventListener("input", () => { themePage = 0; renderAchievements(); });
$("theme-prev").onclick = () => { themePage--; renderAchievements(); };
$("theme-next").onclick = () => { themePage++; renderAchievements(); };

function preparePublish(draft) {
  let preview;
  try {
    const item = publicItem(draft, sharedDatabase || {collectionIndex: []});
    preview = [item.country, item.region, item.title, item.currency, item.denomination, item.year,
      "本蔵" + item.collectionQty + "枚・重複" + item.duplicateQty + "枚"].filter(Boolean).join(" · ") + "\n取得原価・取得目的は端末内に保存します。";
  } catch (error) { toast(error.message); return; }
  pendingDraft = draft;
  $("publish-title").textContent = "所蔵情報を公開する";
  $("publish-preview").textContent = preview;
  const description = publicDescription(draft);
  $("publish-description").innerHTML = publicDescriptionFields.map(([name, label]) =>
    `<dt>${esc(label)}</dt><dd>${esc(description[name])}</dd>`).join("");
  $("publish-status").textContent = "";
  const dialog = $("publish-dialog");
  dialog.showModal();
  dialog.scrollTop = 0;
}
$("collection-grid").addEventListener("click", event => {
  const button = event.target.closest("[data-share]");
  if (button) preparePublish(privateNotes.find(row => row.id === button.dataset.share));
  const edit = event.target.closest("[data-edit-draft]");
  if (edit) openRegister(privateNotes.find(row => row.id === edit.dataset.editDraft));
});
const publishForm = $("publish-form");
let saving = false;
for (const button of publishForm.querySelectorAll("[data-close-publish]")) button.onclick = () => $("publish-dialog").close();
$("publish-dialog").addEventListener("cancel", event => { if (saving) event.preventDefault(); });
$("publish-dialog").addEventListener("close", () => { publishForm.reset(); pendingDraft = null; });
publishForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (saving || !pendingDraft) return;
  saving = true;
  const token = $("publish-token").value.trim();
  $("publish-token").value = "";
  for (const button of publishForm.querySelectorAll("button")) button.disabled = true;
  $("publish-status").textContent = "共有台帳を更新中…";
  try {
    const database = await saveSharedChange(token, {kind: "register", draft: pendingDraft});
    acceptCollection(database);
    renderPublicCollection();
    $("sync-updated").textContent = "共有台帳を保存しました。収集実績と展示は公開データ更新後に反映されます。";
    $("sync-state").textContent = "保存済み";
    $("publish-dialog").close();
    toast("共有台帳を更新しました");
  } catch (error) {
    $("publish-status").textContent = error.message;
  } finally {
    saving = false;
    for (const button of publishForm.querySelectorAll("button")) button.disabled = false;
  }
});

try {
  const cache = readStorage(PUBLIC_CACHE_KEY);
  if (cache) {
    acceptCollection(cache);
    publishedSnapshot = cache;
    snapshotFromCache = true;
  } else {
    const previousCache = readStorage("folio-public-collection-cache-v1");
    if (previousCache) acceptCollection(previousCache);
  }
} catch {}
addEventListener("hashchange",()=>showView(location.hash.slice(1)));
requestViewRender("achievements", renderAchievements);
showView(location.hash.slice(1));
renderPublicCollection();
syncPublicCollection();
