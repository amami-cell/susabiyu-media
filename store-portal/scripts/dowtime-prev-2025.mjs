// 2025年1〜11月の 曜日×時刻（fn27 × weekCd）を店別に収集。稼働ヒートマップ/曜日×時間帯の前年比用。
// 2026(Jan-Nov)と窓を揃えるため 2025 も 1〜11月。lib/dowtimePrev2025.json を新規出力。
import { writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID/FWPW required"); process.exit(1); }
const OUT = resolve(__dirname, "../lib/dowtimePrev2025.json");
const LOG = process.env.LOG || "/tmp/dowtime-prev.log";
const log = (m) => { const s = `[${new Date().toISOString().slice(11,19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s+"\n"); } catch {} };
const STORES = [
  ["0001006","大衆寿司酒場すさび湯"],["0001015","すさび湯 歌舞伎町"],["0001069","ひよこ飯店"],["0001097","ARATA"],
  ["0001111","ちゃーちゃん"],["0001131","CRAFTMAN UMAMI"],["0001137","料理と酒 たいだい"],["0001151","NagaGutsu"],
  ["0001154","熊の鳥焼"],["0001160","ルクアLargo"],["0001162","味のたぬきや"],["0001163","フレンチ酒場GOLD"],
  ["0001168","GOLD京都ポルタ店"],["0001169","すさび湯三宮店"],["0001712","すさび湯京都烏丸"],["0001713","門真Largo"],
  ["0001728","すさび湯 天満橋店"],["0001729","フレンチ酒場GOLDお初"],["0001739","ぎふや 天満橋店"],["0001742","すさび湯 京都三条店"],
  ["0001743","すさび湯 新宿東口店"],["0001770","フレンチ酒場GOLD 横浜ジョイナス店"],["0002004","んだんだ"],
];
const FROM="2025/01/01", TO="2025/11/30", WEEKS=["1","2","3","4","5","6","7"];
async function login(p){for(let a=0;a<5;a++){await p.goto("https://www2.pros-asp.net/corp/hassin/index",{waitUntil:"networkidle",timeout:40000}).catch(()=>{});await p.waitForTimeout(3500);try{await p.locator('input.validation-field[type="text"]').first().focus();await p.keyboard.type(FWID,{delay:110});await p.locator('input.validation-field[type="password"]').first().focus();await p.keyboard.type(FWPW,{delay:110});await p.keyboard.press("Tab");await p.waitForTimeout(500);await p.locator('button:has-text("ログイン")').first().click({force:true,timeout:6000});await p.waitForTimeout(6000);if(/app\/top/.test(p.url()))return true;}catch(e){}}return false;}
(async()=>{
  const b=await chromium.launch({args:["--no-sandbox"]});const p=await(await b.newContext({viewport:{width:1440,height:900}})).newPage();
  if(!(await login(p))){log("LOGIN FAILED");await b.close();process.exit(1);}
  log("ログイン成功 / 2025 曜日×時刻 収集開始");
  const fetchWk=(cd,wk)=>p.evaluate(async({cd,wk,FROM,TO})=>{
    const URL="https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
    const ac=new AbortController();const t=setTimeout(()=>ac.abort(),22000);
    try{const j=await fetch(URL,{method:"POST",headers:{"content-type":"application/json"},credentials:"include",signal:ac.signal,body:JSON.stringify({tenpoCd:cd,fromDate:FROM,toDate:TO,weekCdCsv:wk,functionId:27,phpCallClassName:"SalesHourly",category:"sales",requestMethod:"POST"})}).then(r=>r.json());
    return (j&&j.data?j.data:[]).map(x=>({h:+x.jikan,kyaku:+x.kyaku_su||0,kumi:+x.kumi_su||0,net:+x.uriage||0,gross:+x.pretax||0}));}finally{clearTimeout(t);}
  },{cd,wk,FROM,TO});
  const data={}; let done=0, fail=0; const total=STORES.length*WEEKS.length;
  for(const [cd,name] of STORES){
    data[cd]={name,byWk:{}};
    for(const wk of WEEKS){
      let rows=null;
      for(let a=1;a<=3&&rows===null;a++){try{rows=await fetchWk(cd,wk);}catch(e){await new Promise(z=>setTimeout(z,1200*a));}}
      if(rows){data[cd].byWk[wk]=rows;done++;}else{fail++;data[cd].byWk[wk]=[];}
      await new Promise(z=>setTimeout(z,110));
    }
    let tot=0;for(const wk of WEEKS)for(const r of data[cd].byWk[wk])tot+=r.net;
    log(`[${done}/${total}] ${cd} ${name}: 2025税抜¥${Math.round(tot).toLocaleString()}`);
    writeFileSync(OUT,JSON.stringify({period:"2025/01/01〜2025/11/30",collectedAt:new Date().toISOString(),stores:data},null,0));
  }
  await b.close();
  log(`完了 収集${done} 失敗${fail} → ${OUT}`);
})().catch(e=>{log("FATAL "+String(e).slice(0,200));process.exit(1);});
