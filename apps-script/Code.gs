/**
 * ODC Korea – လှူဒါန်းငွေ SS ဖောင် → Google Sheets
 *
 * ၁. setup ကို တစ်ကြိမ်၊ ပြီးလျှင် setupTrip ကို တစ်ကြိမ် Run ပါ (စာရင်းခေါင်းစဉ်နှင့် ပုံသိမ်းမည့် folder ဆောက်ပေးသည်)
 * ၂. Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone
 * ၃. ရလာသော https://script.google.com/macros/s/..../exec လိပ်စာကို website ၏ config.js တွင် ထည့်ပါ
 */
const SHEET_NAME = 'လှူဒါန်းငွေ';
const FOLDER_NAME = 'ODC ငွေလွှဲ SS';
const DAILY_LIMIT = 300;      // တစ်နေ့ အများဆုံး လက်ခံမည့် အရေအတွက် (spam ကာကွယ်ရန်)
const MAX_BASE64 = 6000000;   // ပုံအရွယ် အများဆုံး ၄.၅ MB ခန့်
const HEAD = ['ရက်စွဲ အချိန်', 'အမှတ်စဉ်', 'အမည်', 'ဖုန်းနံပါတ်', 'Email', 'ဂုဏ်ပြုလွှာအမည်', 'ငွေလွှဲ SS', 'ငွေဝင် စစ်ပြီး', 'ဂုဏ်ပြုလွှာ ပို့ပြီး', 'မှတ်ချက်', 'ဘယ်အတွက်'];

function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone('Asia/Seoul');
  const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME, 0);
  sheet.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#fdf23e');
  sheet.setFrozenRows(1);
  [150, 130, 170, 140, 200, 190, 260, 110, 130, 200, 100].forEach((w, i) => sheet.setColumnWidth(i + 1, w));
  folder_();
}

function doGet() {
  return json_({ ok: true, message: 'ODC form is ready' });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.type) return trip_(d); // ခရီးသွား လက်မှတ်
    if (d.website) return json_({ ok: true, ref: '-' }); // spam bot
    const name = clean_(d.name, 100), phone = clean_(d.phone, 30), email = clean_(d.email, 120);
    const cert = clean_(d.cert, 100) || name, id = clean_(d.id, 60);
    const image = String(d.image || '');
    if (!name || phone.replace(/\D/g, '').length < 7 || !id) return json_({ ok: false, error: 'missing' });
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json_({ ok: false, error: 'email' });
    if (image.slice(0, 4) !== '/9j/' || image.length > MAX_BASE64) return json_({ ok: false, error: 'image' });

    lock.waitLock(25000);
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) return json_({ ok: false, error: 'setup' });
    const now = new Date(), day = Utilities.formatDate(now, 'Asia/Seoul', 'yyMMdd');

    // လိုင်းမကောင်း၍ ထပ်ပို့မိလျှင် နှစ်ခါ မထည့်ပါ
    const cache = CacheService.getScriptCache(), before = cache.get('id:' + id);
    if (before) return json_({ ok: true, ref: before });

    const props = PropertiesService.getScriptProperties();
    const last = (props.getProperty('counter') || '').split(':');
    const n = last[0] === day ? Number(last[1]) + 1 : 1;
    if (n > DAILY_LIMIT) return json_({ ok: false, error: 'limit' });
    const ref = day + '-' + ('00' + n).slice(-3);

    const file = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(image), 'image/jpeg', ref + '.jpg'));
    const row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, 7).setValues([[now, text_(ref), text_(name), text_(phone), text_(email), text_(cert), file.getUrl()]]);
    sheet.getRange(row, 1).setNumberFormat('yyyy-mm-dd hh:mm');
    sheet.getRange(row, 8, 1, 2).insertCheckboxes();
    sheet.getRange(row, 11).setValues([[d.purpose === 'PVC' ? 'PVC' : 'ODC']]);
    props.setProperty('counter', day + ':' + n);
    cache.put('id:' + id, ref, 21600);
    return json_({ ok: true, ref: ref });
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'server' });
  } finally {
    lock.releaseLock();
  }
}

// ပုံများကို ဤ Google အကောင့်၏ Drive တွင် သီးသန့် သိမ်းသည်။ အများမြင် မဖွင့်ပါ။
function folder_() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('folder');
  if (id) { try { const f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('folder', f.getId());
  return f;
}
function clean_(v, max) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max); }
// ရှေ့က ' ကြောင့် 010 မပျောက်ဘဲ၊ = နှင့်စသော စာကို formula အဖြစ် မတွက်ပါ
function text_(v) { return v ? "'" + v : ''; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }


/* ===================== ခရီးသွား လက်မှတ် =====================
 * "ခရီးစဉ်" tab     : ခေါင်းစဉ်၊ ရက်၊ ဈေး၊ အကောင့် ပြင်ရန်
 * "ခရီး လက်မှတ်" tab : ဝယ်သူစာရင်း။ "အခြေအနေ" ကို "လက်ခံပြီး" ရွေးလိုက်လျှင် လက်မှတ် အလိုအလျောက် ထွက်သည်
 * "ခုံနှင့် ရောင်းရငွေ" tab : ခုံ အစဉ်လိုက်နှင့် စုစုပေါင်း (အလိုအလျောက် ဖြည့်သည်၊ ပြင်ရန် မလို)
 * "စစ်ဆေးသူ ဖုန်း" tab : QR စစ်ခွင့်ရှိသော ဖုန်းများ (အရေအတွက် အကန့်အသတ်မရှိ)
 */
const TRIP_TAB = 'ခရီးစဉ်', TICKET_TAB = 'ခရီး လက်မှတ်', PHONE_TAB = 'စစ်ဆေးသူ ဖုန်း', SUM_TAB = 'ခုံနှင့် ရောင်းရငွေ';
const TIME = 'yyyy-mm-dd hh:mm';   // ရက်စွဲ၊ နာရီ၊ မိနစ် (ကိုရီးယားအချိန်)
const FULL = 'ငွေလက်ခံ + QR စစ်', SCAN = 'QR စစ်ရန်သာ';   // ဖုန်း ခွင့်ပြုချက် ၂ မျိုး
const MAX_PHONES = 900, MAX_SEATS = 20;
const WAIT = 'စစ်ဆေးဆဲ', PAID = 'လက်ခံပြီး', NO = 'ပယ်ချ';
const T_HEAD = ['ရက်စွဲ အချိန်', 'လက်မှတ်အမှတ်', 'ကား-ခုံ', 'အမည်', 'ဖုန်းနံပါတ်', 'Email', 'ငွေ (₩)', 'ငွေလွှဲ စလစ်', 'အခြေအနေ', 'QR စစ်ဆေးမှု', 'ကားပေါ်တက်ချိန်', 'စစ်ပေးသူ', 'လက်မှတ် ပို့ပြီးချိန်', 'ခရီးစဉ်အမှတ်', 'လျှို့ဝှက်ကုဒ် (မပြရ)'];
const TRIP_ROWS = [['ခရီးစဉ်အမှတ် (ခရီးအသစ်တိုင်း ပြောင်းပါ)', 'T1'], ['ခေါင်းစဉ်', ''], ['ထွက်မည့် ရက်နှင့် အချိန်', ''], ['ထွက်မည့် နေရာ', ''], ['ခုံတစ်ခု ဈေး (₩)', ''], ['ခုံ အရေအတွက်', 45], ['ငွေလွှဲရန် ဘဏ်နှင့် အကောင့်နံပါတ်', ''], ['အကောင့်အမည်', ''], ['ရောင်းမည် (အမှန်ခြစ် = website တွင် ခလုတ်ပေါ်၊ ဖြုတ် = ပျောက်)', false], ['Website လိပ်စာ', 'https://odckorea.org/'], ['ကား အရေအတွက် (၁ မှ ၉)', 5]];
const BUS_ROW = 13;   // ၁၃ = အလိုအလျောက်၊ ၁၄ မှစ၍ ကား ၁၊ ၂၊ ၃ …

function onOpen() {
  SpreadsheetApp.getUi().createMenu('ODC လက်မှတ်').addItem('တာဝန်ခံ ဖုန်းထည့်ရန် ကုဒ်ထုတ်ရန်', 'newPhone').addToUi();
}

// တစ်ကြိမ်သာ Run ရန် (setup ပြီးမှ)
function setupTrip() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let s = book.getSheetByName(TRIP_TAB);
  if (!s) {
    s = book.insertSheet(TRIP_TAB);
    s.getRange(2, 2, TRIP_ROWS.length + 8, 1).setNumberFormat('@');
    s.getRange(1, 1, 1, 2).setValues([['အချက်အလက်', 'ဤနေရာတွင် ပြင်ပါ']]).setFontWeight('bold').setBackground('#fdf23e');
    s.getRange(2, 1, TRIP_ROWS.length, 2).setValues(TRIP_ROWS);
    s.getRange(10, 2).setNumberFormat('General').insertCheckboxes();
    s.setColumnWidth(1, 300); s.setColumnWidth(2, 420);
  }
  const have = Math.max(0, s.getLastRow() - 1);   // နောက်ထပ် အချက်အလက်အသစ်များ ဖြည့်သည်၊ ရှိပြီးသားကို မပြောင်းပါ
  if (have < TRIP_ROWS.length) s.getRange(have + 2, 1, TRIP_ROWS.length - have, 2).setValues(TRIP_ROWS.slice(have));
  s.getRange(2, 1, TRIP_ROWS.length, 1).setValues(TRIP_ROWS.map(r => [r[0]]));
  s.setColumnWidth(1, 400);
  s = book.getSheetByName(TICKET_TAB);
  if (!s) {
    s = book.insertSheet(TICKET_TAB);
    s.getRange(1, 1, 1, T_HEAD.length).setValues([T_HEAD]).setFontWeight('bold').setBackground('#fdf23e');
    s.setFrozenRows(1);
    s.getRange(2, 9, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([WAIT, PAID, NO], true).setAllowInvalid(false).build());
    s.hideColumns(15); s.setColumnWidth(10, 230);
  }
  // ခုံကို ကား*100+ခုံ အဖြစ် သိမ်းသည်။ 205 ကို "2-05" ဟု ပြသည်
  s.getRange(1, 3).setValue(T_HEAD[2]);
  s.getRange(2, 3, 999, 1).setNumberFormat('0"-"00');
  rows_().filter(r => r.seat > 0 && r.seat < 100).forEach(r => s.getRange(r.row, 3).setValue(100 + r.seat));
  [1, 11, 13].forEach(c => { s.getRange(2, c, 999, 1).setNumberFormat(TIME); s.setColumnWidth(c, 150); });
  s = book.getSheetByName(PHONE_TAB);
  if (!s) {
    s = book.insertSheet(PHONE_TAB);
    s.getRange(1, 1, 1, 4).setValues([['စစ်ဆေးသူ', 'ထည့်သည့်ရက်', 'ခွင့်ပြု', 'ဖုန်းကုဒ်']]).setFontWeight('bold').setBackground('#fdf23e');
    s.hideColumns(4);
  }
  if (s.getRange(1, 5).getValues()[0][0] !== 'ခွင့်ပြုချက်') {
    const had = s.getLastRow() - 1;   // အရင်ထည့်ထားသော ဖုန်းများသည် အရင်အတိုင်း အကုန်လုပ်နိုင်သည်
    s.getRange(1, 5).setValues([['ခွင့်ပြုချက်']]).setFontWeight('bold').setBackground('#fdf23e');
    for (let i = 0; i < had; i++) s.getRange(i + 2, 5).setValue(FULL);
    s.setColumnWidth(1, 180); s.setColumnWidth(5, 190); s.setColumnWidth(2, 150);
  }
  s.getRange(2, 5, 999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList([SCAN, FULL], true).setAllowInvalid(false).build());
  s.getRange(2, 2, 999, 1).setNumberFormat(TIME);
  secret_();
  busRows_();
  summary_();
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'onApprove'))
    ScriptApp.newTrigger('onApprove').forSpreadsheet(book).onEdit().create();
}

// ကား/ခုံ အစဉ်လိုက်ဇယား၊ အောက်ဆုံးတွင် စုစုပေါင်း၊ ညာဘက်တွင် ကားတစ်စီးချင်း။ ဖော်မြူလာဖြင့် အမြဲ အလိုအလျောက် တွက်သည်
function summary_() {
  const book = SpreadsheetApp.getActiveSpreadsheet(), t = info_(), n = t.seats * t.buses, T = "'" + TICKET_TAB + "'!";
  const s = book.getSheetByName(SUM_TAB) || book.insertSheet(SUM_TAB, 3), rows = [];
  const B2 = "'" + TRIP_TAB + "'!$B$2", ID = 'IF(' + B2 + '="","T1",' + B2 + ')';   // အမှတ် ဗလာဖြစ်လျှင် T1
  s.clear(); s.clearConditionalFormatRules();
  for (let b = 1; b <= t.buses; b++) for (let i = 1; i <= t.seats; i++) {
    const r = rows.length + 2;
    rows.push([b, i, '=IFERROR(CHOOSECOLS(CHOOSEROWS(FILTER(' + T + '$A$2:$L,' + T + '$C$2:$C=$A' + r + '*100+$B' + r + ',' + T + '$N$2:$N=' + ID + ',' + T + '$I$2:$I<>"' + NO + '"),1),9,4,5,7,10,11,12),"လွတ်")']);
  }
  const head = ['ကား', 'ခုံ', 'အခြေအနေ', 'အမည်', 'ဖုန်းနံပါတ်', 'ငွေ (₩)', 'QR စစ်ဆေးမှု', 'စစ်ဆေးသည့် အချိန်', 'စစ်ဆေးသူ'], end = n + 1, f = n + 3;
  s.getRange(1, 1, 1, 9).setValues([head]).setFontWeight('bold').setBackground('#fdf23e');
  s.getRange(2, 1, n, 3).setValues(rows);
  const A = '$A$2:$A$' + end, C = '$C$2:$C$' + end, W = '$F$2:$F$' + end;
  const line = (name, st) => [name, '', '=COUNTIF(' + C + ',"' + st + '")&" ခုံ"', '', '', st === 'လွတ်' ? '' : '=SUMIF(' + C + ',"' + st + '",' + W + ')'];
  s.getRange(f, 1, 4, 6).setValues([line('ရောင်းရငွေ စုစုပေါင်း', PAID), line('ငွေစစ်ဆေးဆဲ', WAIT), line('ခုံလွတ်', 'လွတ်'), ['ကားပေါ်တက်ပြီး', '', '=COUNTIF($G$2:$G$' + end + ',"?*")&" ခုံ"', '', '', '']]);
  s.getRange(f, 1, 4, 9).setFontWeight('bold').setBackground('#eef3f6');
  s.getRange(f, 1, 1, 9).setFontSize(14).setBackground('#b7e1c5');
  // ကားတစ်စီးချင်း အကျဉ်းချုပ် (K1)
  const side = [['ကား', 'ရောင်းပြီး', 'ငွေစစ်ဆေးဆဲ', 'လွတ်', 'ရောင်းရငွေ (₩)']], k = t.buses + 2;
  for (let b = 1; b <= t.buses; b++) side.push(['ကား ' + b].concat([PAID, WAIT, 'လွတ်'].map(x => '=COUNTIFS(' + A + ',' + b + ',' + C + ',"' + x + '")'), '=SUMIFS(' + W + ',' + A + ',' + b + ',' + C + ',"' + PAID + '")'));
  side.push(['စုစုပေါင်း'].concat(['L', 'M', 'N', 'O'].map(c => '=SUM(' + c + '2:' + c + (k - 1) + ')')));
  s.getRange(1, 11, side.length, 5).setValues(side);
  s.getRange(1, 11, 1, 5).setFontWeight('bold').setBackground('#fdf23e');
  s.getRange(k, 11, 1, 5).setFontWeight('bold').setBackground('#b7e1c5');
  s.getRange(2, 15, k - 1, 1).setNumberFormat('#,##0');
  s.getRange(2, 6, n + 5, 1).setNumberFormat('#,##0');
  s.getRange(2, 8, n, 1).setNumberFormat(TIME).setHorizontalAlignment('left');
  s.getRange(1, 1, n + 6, 3).setHorizontalAlignment('left');
  const rule = (text, color) => SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(text).setBackground(color).setRanges([s.getRange(2, 3, n, 1)]).build();
  s.setConditionalFormatRules([rule(PAID, '#b7e1c5'), rule(WAIT, '#ffe06b')]);
  s.setFrozenRows(1);
  [110, 110, 130, 170, 140, 130, 220, 160, 150, 40, 110, 100, 110, 80, 140].forEach((w, i) => s.setColumnWidth(i + 1, w));
}

// Sheet ထဲ "အခြေအနေ" ပြောင်းလိုက်လျှင် အလိုအလျောက် အလုပ်လုပ်သည်
function onApprove(e) {
  const r = e.range, s = r.getSheet();
  if (s.getName() === TRIP_TAB && [7, 12].some(n => r.getRow() <= n && r.getLastRow() >= n)) { busRows_(); return summary_(); }   // ခုံအရေအတွက် ပြောင်းလျှင်
  if (s.getName() !== TICKET_TAB || r.getColumn() > 9 || r.getLastColumn() < 9) return;
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const all = rows_(), done = {};
    for (let i = Math.max(2, r.getRow()); i <= r.getLastRow(); i++) {
      const row = all.find(x => x.row === i);
      if (!row || done[row.id]) continue;
      done[row.id] = 1;
      if (!setStatus_(row.id, row.status)) SpreadsheetApp.getActiveSpreadsheet().toast('ဤခုံကို အခြားသူ ယူထားပြီးဖြစ်၍ လက်မခံနိုင်ပါ။ "' + NO + '" သို့ ပြန်ပြောင်းထားသည်။');
    }
  } finally { lock.releaseLock(); }
}

// Menu မှ နှိပ်တိုင်း မိနစ် ၃၀ သာ သုံးနိုင်သော တစ်ခါသုံးကုဒ် တစ်ခု ထုတ်ပေးသည် (တစ်ယောက် တစ်ကုဒ်)
// ဖုန်းအသစ်တိုင်း "QR စစ်ရန်သာ" ဖြင့် စသည်။ ငွေလက်ခံခွင့်ကို "စစ်ဆေးသူ ဖုန်း" tab တွင် ရွေးပေးပါ
function newPhone() {
  const ui = SpreadsheetApp.getUi();
  if (phones_().filter(p => p.on).length >= MAX_PHONES) return ui.alert('ဖုန်း ' + MAX_PHONES + ' လုံး ပြည့်နေပါပြီ။ "' + PHONE_TAB + '" တွင် တစ်လုံးကို အမှန်ခြစ် ဖြုတ်ပါ။');
  const code = hash_(Utilities.getUuid() + Utilities.getUuid()).replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 8);
  if (code.length < 8) return newPhone();
  CacheService.getScriptCache().put('enroll:' + code, SCAN, 1800);
  ui.alert('ဖုန်းထည့်ရန် ကုဒ်', code + '\n\nWebsite → ဆက်သွယ်ရန် → ခရီးသွား ရန်ပုံငွေ → တာဝန်ခံများ ဝင်ရန် တွင် ဤကုဒ်ကို ထည့်ပါ။\nမိနစ် ၃၀ အတွင်း ဖုန်းတစ်လုံးသာ သုံးနိုင်သည်။\nနောက်တစ်ယောက်အတွက် menu ကို ထပ်နှိပ်ပြီး ကုဒ်အသစ် ထုတ်ပါ။\n\nဖုန်းဝင်ပြီးလျှင် "' + PHONE_TAB + '" tab ၏ "ခွင့်ပြုချက်" တွင် ရွေးပါ။ မရွေးလျှင် "' + SCAN + '" ဖြစ်သည်။', ui.ButtonSet.OK);
}

// ODC ကျေးဇူးတင်လွှာ: "ဂုဏ်ပြုလွှာ ပို့ပြီး" ကို အမှန်ခြစ်ထားမှ၊ အမှတ်စဉ်နှင့် ဖုန်းနံပါတ် ကိုက်မှ နာမည်ကို ပေးသည်
function thanks_(d) {
  const ref = clean_(d.ref, 20), tail = v => String(v == null ? '' : v).replace(/\D/g, '').replace(/^(00)?82/, '').replace(/^0+/, ''), phone = tail(clean_(d.phone, 30));
  if (!/^\d{6}-\d{3,}$/.test(ref) || phone.length < 6) return { ok: false, error: 'none' };
  const cache = CacheService.getScriptCache(), key = 'thx:' + ref, bad = Number(cache.get(key) || 0);
  if (bad >= 10) return { ok: false, error: 'many' };   // ဖုန်းနံပါတ်ကို ခန့်မှန်း စမ်းခြင်းမှ ကာကွယ်ရန်
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME), n = s.getLastRow() - 1;
  const r = n > 0 && s.getRange(2, 1, n, 11).getValues().find(x => String(x[1]).trim() === ref && tail(x[3]) === phone);
  if (!r) { cache.put(key, String(bad + 1), 3600); return { ok: false, error: 'none' }; }
  if (r[8] !== true) return { ok: true, ready: false };
  return { ok: true, ready: true, name: String(r[5] || r[2]).trim(), purpose: r[10] === 'PVC' ? 'PVC' : 'ODC', date: '20' + ref.slice(0, 2) + '-' + ref.slice(2, 4) + '-' + ref.slice(4, 6) };
}

function trip_(d) {
  const open = { seats: seats_, book: book_, ticket: ticket_, enroll: enroll_, visit: visit_, thanks: thanks_ };
  const scan = { me: () => ({}), list: counts_, check: check_ };   // QR စစ်ရန်သာ: ဝယ်သူစာရင်း၊ ဖုန်း၊ စလစ် မမြင်ရ
  const full = { me: () => ({}), list: list_, approve: approve_, slip: slip_, check: check_, board: board_ };
  try {
    if (Object.prototype.hasOwnProperty.call(open, d.type)) return json_(open[d.type](d));
    if (!Object.prototype.hasOwnProperty.call(full, d.type)) return json_({ ok: false, error: 'type' });
    const h = hash_(String(d.token || '')), p = phones_().find(x => x.on && x.hash === h);
    if (!p) return json_({ ok: false, error: 'phone' });   // ခွင့်ပြုမထားသော ဖုန်း
    const can = p.full ? full : scan;
    if (!can[d.type]) return json_({ ok: false, error: 'role' });
    return json_(Object.assign({ ok: true, who: p.name, full: p.full }, can[d.type](d, p)));
  } catch (err) { console.error(err); return json_({ ok: false, error: 'server' }); }
}

function info_() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TRIP_TAB);
  const all = s.getRange(2, 2, BUS_ROW + 8, 2).getDisplayValues(), v = all.map(r => String(r[0]).trim());
  const o = { id: v[0] || 'T1', title: v[1], when: v[2], place: v[3], price: Number(v[4].replace(/[^\d]/g, '')) || 0, seats: Math.min(60, Number(v[5]) || 45), buses: Math.max(1, Math.min(9, Number(v[10]) || 1)), acc: v[6], holder: v[7], max: MAX_SEATS };
  const yes = x => /^true$/i.test(x);
  o.auto = yes(v[BUS_ROW - 2]); o.on = []; for (let b = 1; b <= o.buses; b++) o.on.push(yes(v[BUS_ROW - 2 + b]));
  o.plates = o.on.map((x, i) => String(all[BUS_ROW - 1 + i][1]).trim().slice(0, 30));
  o.open = yes(v[8]) && o.price > 0 && o.on.some(x => x); o.site = v[9];
  return o;
}
function tab_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TICKET_TAB); }
function rows_() {
  const s = tab_(), n = s.getLastRow() - 1;
  if (n < 1) return [];
  return s.getRange(2, 1, n, T_HEAD.length).getValues().map((r, i) => ({ row: i + 2, at: +new Date(r[0]), id: String(r[1]), seat: Number(r[2]), name: String(r[3]), phone: String(r[4]), email: String(r[5]), won: Number(r[6]), slip: String(r[7]), status: String(r[8]), used: r[10] ? +new Date(r[10]) : 0, by: String(r[11]), sent: r[12], trip: String(r[13]), key: String(r[14]) })).filter(r => r.id);
}
function live_(trip) { return rows_().filter(r => r.trip === trip && r.status !== NO); }
function taken_(trip) { const o = {}; live_(trip).forEach(r => { o[r.seat] = r.status === PAID ? 's' : 'p'; }); return o; }
function plate_(t, seat) { return t.plates[Math.floor(seat / 100) - 1] || ''; }
function lab_(list) { return 'ကား ' + Math.floor(list[0] / 100) + ' ၊ ခုံ ' + list.map(n => n % 100).join(', '); }
// ဖွင့်ထားသော ကားအားလုံး ပြည့်သွားလျှင် နောက်ကား၏ အမှန်ခြစ်ကို အလိုအလျောက် ခြစ်ပေးသည် ("အလိုအလျောက်" ခြစ်ထားမှသာ)
function nextBus_(t) {
  if (!t.auto) return;
  const tk = Object.keys(taken_(t.id)), left = b => t.seats - tk.filter(n => Math.floor(n / 100) === b).length;
  for (let b = 1; b <= t.buses; b++) if (t.on[b - 1] && left(b) > 0) return;
  for (let b = 1; b <= t.buses; b++) if (!t.on[b - 1] && left(b) > 0) { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TRIP_TAB).getRange(BUS_ROW + b, 2).setValue(true); return; }
}
// "ခရီးစဉ်" tab တွင် ကားတစ်စီးချင်း အမှန်ခြစ်အကွက်များ ပြင်ဆင်သည်။ ရှိပြီးသား အမှန်ခြစ်ကို မပြောင်းပါ
function busRows_() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TRIP_TAB), n = info_().buses;
  const want = [['အလိုအလျောက် (ဖွင့်ထားသောကား ပြည့်လျှင် နောက်ကား ဖွင့်ပေးမည်)', true]];
  for (let b = 1; b <= 9; b++) want.push(b <= n ? ['ကား ' + b + ' ဖွင့်မည်', b === 1] : null);
  const have = s.getRange(BUS_ROW, 1, 10, 1).getValues();
  s.getRange(BUS_ROW, 3).setValue('ကားနံပါတ် (ကိုယ်တိုင် ရေးပါ၊ ပြင်နိုင် ဖျက်နိုင်သည်)').setFontWeight('bold').setBackground('#fdf23e');
  s.setColumnWidth(3, 330);
  want.forEach((w, i) => {
    const r = s.getRange(BUS_ROW + i, 1, 1, 2);
    if (!w) { if (have[i][0]) s.getRange(BUS_ROW + i, 1, 1, 3).clear().clearDataValidations(); return; }
    if (have[i][0] === w[0]) return;
    s.getRange(BUS_ROW + i, 2).setNumberFormat('General').insertCheckboxes();
    r.setValues([w]).setBackground('#fff5cc');
    if (i) s.getRange(BUS_ROW + i, 3).setNumberFormat('@').setBackground('#fff5cc');
  });
}
function seats_() { const i = info_(); delete i.site; return { ok: true, trip: i, taken: taken_(i.id), now: Date.now() }; }

function book_(d) {
  const now = new Date();   // ဝယ်သူ ခလုတ်နှိပ်၍ စလစ် ရောက်လာသည့် အချိန်
  if (d.website) return { ok: true };
  const id = String(d.id || ''), key = String(d.key || ''), name = clean_(d.name, 100), phone = clean_(d.phone, 30), email = clean_(d.email, 120), image = String(d.image || '');
  const seats = Array.isArray(d.seats) ? d.seats.map(Number).filter((n, i, a) => a.indexOf(n) === i) : [];
  if (!/^[a-z0-9]{10,24}$/.test(id) || !/^[A-Za-z0-9]{20,40}$/.test(key) || !name || phone.replace(/\D/g, '').length < 7) return { ok: false, error: 'missing' };
  if (email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email)) return { ok: false, error: 'email' };
  if (image.slice(0, 4) !== '/9j/' || image.length > MAX_BASE64) return { ok: false, error: 'image' };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const t = info_(), same = rows_().filter(r => r.id === id);
    if (same.length) return { ok: same[0].key === key, error: 'id' };   // လိုင်းမကောင်း၍ ထပ်ပို့မိခြင်း
    if (!t.open) return { ok: false, error: 'closed' };
    if (!seats.length || seats.length > MAX_SEATS || seats.some(n => !Number.isInteger(n) || n % 100 < 1 || n % 100 > t.seats || Math.floor(n / 100) < 1 || Math.floor(n / 100) > t.buses || Math.floor(n / 100) !== Math.floor(seats[0] / 100))) return { ok: false, error: 'seats' };
    const tk = taken_(t.id);
    if (!t.on[Math.floor(seats[0] / 100) - 1]) return { ok: false, error: 'bus', taken: tk };
    const gone = seats.filter(n => tk[n]);
    if (gone.length) return { ok: false, error: 'taken', gone: gone, taken: tk };
    const f = folder_().createFile(Utilities.newBlob(Utilities.base64Decode(image), 'image/jpeg', 'ticket-' + id + '.jpg'));
    const s = tab_(), first = s.getLastRow() + 1;
    s.getRange(first, 1, seats.length, 1).setNumberFormat(TIME);
    s.getRange(first, 3, seats.length, 1).setNumberFormat('0"-"00');
    s.getRange(first, 1, seats.length, T_HEAD.length).setValues(seats.map(n => [now, text_(id), n, text_(name), text_(phone), text_(email), t.price, f.getUrl(), WAIT, '', '', '', '', text_(t.id), text_(key)]));
    SpreadsheetApp.flush();
    nextBus_(t);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

// ဝယ်သူ၏ လက်မှတ်စာမျက်နှာ။ ငွေလက်ခံပြီးမှသာ QR ထုတ်နိုင်သော သော့ (k) ပေးသည်
function ticket_(d) {
  const mine = rows_().filter(r => r.id === String(d.id) && r.key === String(d.key));
  if (!mine.length) return { ok: false, error: 'none' };
  const i = info_(), st = mine[0].status;
  return { ok: true, now: Date.now(), name: mine[0].name, status: st === PAID ? 's' : st === NO ? 'x' : 'p', trip: i.id === mine[0].trip ? { title: i.title, when: i.when, place: i.place, plate: plate_(i, mine[0].seat) } : { title: mine[0].trip, when: '', place: '', plate: '' }, seats: mine.map(r => ({ n: r.seat, used: r.used, k: r.status === PAID ? seatKey_(r) : '' })) };
}

// status ပြောင်း၊ လက်မှတ်ပို့။ တစ်ခါဝယ်ထားသော ခုံအားလုံးကို တစ်ပြိုင်နက် ပြောင်းသည်
function setStatus_(id, status) {
  const all = rows_(), mine = all.filter(r => r.id === id), s = tab_();
  if (!mine.length || [WAIT, PAID, NO].indexOf(status) < 0) return false;
  const clash = status !== NO && mine.some(m => all.some(r => r.id !== id && r.trip === m.trip && r.seat === m.seat && r.status !== NO));
  mine.forEach(m => s.getRange(m.row, 9).setValue(clash ? NO : status));
  if (clash) return false;
  if (status === PAID && mine[0].email && !mine[0].sent) {
    const i = info_(), link = i.site.split('#')[0] + '#ticket-' + id + '-' + mine[0].key;
    try {
      MailApp.sendEmail({ to: mine[0].email, name: 'ODC Korea', subject: 'ODC Korea ခရီးသွား လက်မှတ် – ' + lab_(mine.map(m => m.seat)),
        body: mine[0].name + ' ခင်ဗျာ၊\n\nငွေလွှဲခြင်းကို လက်ခံရရှိပါပြီ။ ကျေးဇူးတင်ပါသည်။\n\n' + i.title + '\n' + i.when + '\n' + i.place + '\n' + lab_(mine.map(m => m.seat)) + (plate_(i, mine[0].seat) ? '\nကားနံပါတ် - ' + plate_(i, mine[0].seat) : '') + '\n\nသင့်လက်မှတ် (QR) ကို ဤနေရာတွင် ဖွင့်ပါ-\n' + link + '\n\nလက်မှတ်ပုံကို ဖုန်းထဲ သိမ်းထားပြီး ကားပေါ်တက်ချိန်တွင် ပြပါ။ QR တစ်ခုကို တစ်ကြိမ်သာ အသုံးပြုနိုင်ပါသည်။ ပုံနှင့် link ကို အခြားသူအား မပေးပါနှင့်။' });
      mine.forEach(m => s.getRange(m.row, 13).setValue(new Date()));
    } catch (err) { console.error(err); }
  }
  SpreadsheetApp.flush();
  return true;
}

function list_() {
  const i = info_(), o = {}, order = [];
  rows_().filter(r => r.trip === i.id && r.status !== NO).forEach(r => {
    if (!o[r.id]) { order.push(r.id); o[r.id] = { id: r.id, at: r.at, name: r.name, phone: r.phone, status: r.status === PAID ? 's' : 'p', won: 0, seats: [] }; }
    o[r.id].won += r.won; o[r.id].seats.push({ n: r.seat, used: r.used });
  });
  return { list: order.map(k => o[k]), total: i.seats };
}
function counts_() {
  const r = live_(info_().id), paid = r.filter(x => x.status === PAID);
  return { counts: { sold: paid.length, wait: r.length - paid.length, used: paid.filter(x => x.used).length } };
}
function approve_(d) {
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const r = rows_().find(x => x.id === String(d.id));
    if (!r || r.status !== WAIT) return { ok: false, error: 'done' };
    return { ok: setStatus_(r.id, d.yes === true ? PAID : NO) };
  } finally { lock.releaseLock(); }
}
function slip_(d) {
  const r = rows_().find(x => x.id === String(d.id)), m = r && r.slip.match(/[-\w]{25,}/);
  return m ? { image: Utilities.base64Encode(DriveApp.getFileById(m[0]).getBlob().getBytes()) } : { ok: false, error: 'none' };
}

// QR စစ်ခြင်း: ODC2.<လက်မှတ်>.<ခုံ>.<လက်မှတ်ထိုး>။ ပုံအဖြစ် သိမ်းထားနိုင်ပြီး တစ်ကြိမ်သာ ရသည်
function check_(d, p) {
  const m = String(d.text || '').match(/^ODC2\.([a-z0-9]{10,24})\.(\d{3})\.([\w-]{16})$/);
  if (!m) return { result: 'fake' };
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const r = rows_().find(x => x.id === m[1] && x.seat === Number(m[2]));
    if (!r || hmac_('ticket.' + m[1] + '.' + m[2], seatKey_(r)).slice(0, 16) !== m[3]) return { result: 'fake' };
    const now = info_(), out = { seat: r.seat, name: r.name, plate: r.trip === now.id ? plate_(now, r.seat) : '' };
    if (r.status !== PAID) return Object.assign(out, { result: 'unpaid' });
    if (r.trip !== now.id) return Object.assign(out, { result: 'trip' });
    if (r.used) return Object.assign(out, { result: 'used', at: r.used, by: r.by });
    mark_(r, p, 'စစ်ပြီး – မှန်ကန်ပါသည်'); return Object.assign(out, { result: 'ok' });
  } finally { lock.releaseLock(); }
}
function board_(d, p) {   // ဖုန်းအားကုန်သူများအတွက် စာရင်းမှ တိုက်ရိုက် မှတ်ခြင်း
  const lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    const r = rows_().find(x => x.id === String(d.id) && x.seat === Number(d.seat));
    if (!r || r.status !== PAID || r.used) return { ok: false, error: 'done' };
    mark_(r, p, 'စာရင်းမှ စစ်ပြီး (QR မသုံး)'); return {};
  } finally { lock.releaseLock(); }
}
// Sheet ထဲသို့ အလိုအလျောက် ဖြည့်ပေးသည်
function mark_(r, p, text) { tab_().getRange(r.row, 11).setNumberFormat(TIME); tab_().getRange(r.row, 10, 1, 3).setValues([[text, new Date(), text_(p.name)]]).setBackground('#b7e1c5'); SpreadsheetApp.flush(); }

function phones_() {
  const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PHONE_TAB), n = s.getLastRow() - 1;
  return n < 1 ? [] : s.getRange(2, 1, n, 5).getValues().map(r => ({ name: String(r[0]), on: r[2] === true && !!r[3], hash: String(r[3]), full: r[4] === FULL }));
}
function enroll_(d) {
  const c = CacheService.getScriptCache(), lock = LockService.getScriptLock(); lock.waitLock(25000);
  try {
    let role;
    const code = clean_(d.code, 20).toUpperCase(), tries = Number(c.get('tries') || 0), name = clean_(d.name, 40);
    if (!name || tries >= 30 || !/^[A-Z2-9]{8}$/.test(code) || !(role = c.get('enroll:' + code))) { c.put('tries', String(tries + 1), 900); return { ok: false, error: 'code' }; }
    if (phones_().filter(p => p.on).length >= MAX_PHONES) return { ok: false, error: 'full' };
    c.remove('enroll:' + code);
    const token = hash_(Utilities.getUuid() + Utilities.getUuid() + secret_());
    const s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(PHONE_TAB), row = s.getLastRow() + 1;
    s.getRange(row, 3).insertCheckboxes();
    s.getRange(row, 1, 1, 5).setValues([[text_(name), new Date(), true, text_(hash_(token)), role]]);
    return { ok: true, token: token, who: name, full: role === FULL };
  } finally { lock.releaseLock(); }
}

function secret_() {
  const p = PropertiesService.getScriptProperties(); let s = p.getProperty('secret');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('secret', s); }
  return s;
}
function b64_(bytes) { return Utilities.base64EncodeWebSafe(bytes).replace(/=+$/, ''); }
function hmac_(text, key) { return b64_(Utilities.computeHmacSha256Signature(text, key)); }
function hash_(v) { return b64_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v)); }
function seatKey_(r) { return hmac_(r.trip + '|' + r.id + '|' + r.seat, secret_()); }


/* ===================== ဝင်ကြည့်သူ အရေအတွက် (website ထိပ်ရှိ မျက်လုံးပုံ) =====================
 * စုစုပေါင်းနှင့် ယနေ့ အရေအတွက်သာ သိမ်းသည်။ Sheet ထဲ မမှတ်ပါ၊ မည်သူဝင်ကြည့်သည်ကိုလည်း မမှတ်ပါ။
 */
function visit_(d) {
  const p = PropertiesService.getScriptProperties(), day = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), lock = LockService.getScriptLock();
  const read = () => { const v = JSON.parse(p.getProperty('visits') || '{"total":0}'); return { total: v.total, today: v.day === day ? v.today : 0, day: day }; };
  if (d.fresh === true && lock.tryLock(8000)) {
    try { const v = read(); v.total++; v.today++; p.setProperty('visits', JSON.stringify(v)); } finally { lock.releaseLock(); }
  }
  const v = read(); return { ok: true, total: v.total, today: v.today };
}
