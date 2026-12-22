// 2025年1〜11月の商品明細（fn28）を店別に収集。メニュー分析・戦略商品比較・週別メニューの前年比用。
// lib/menuPrev2025.json を新規出力（既存スナップショットは変更しない）。
import { readFileSync, writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const FWID = process.env.FWID, FWPW = process.env.FWPW;
if (!FWID || !FWPW) { console.error("FWID/FWPW required"); process.exit(1); }
const OUT = resolve(__dirname, "../lib/menuPrev2025.json");
const LOG = process.env.LOG || "/tmp/menu-prev.log";
const log = (m) => { const s = `[${new Date().toISOString().slice(11,19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s+"\n"); } catch {} };
const STORES = [
  ["0001006","大衆寿司酒場すさび湯"],["0001015","すさび湯 歌舞伎町"],["0001069","ひよこ飯店"],["0001097","ARATA"],
  ["0001111","ちゃーちゃん"],["0001131","CRAFTMAN UMAMI"],["0001137","料理と酒 たいだい"],["0001151","NagaGutsu"],
  ["0001154","熊の鳥焼"],["0001160","ルクアLargo"],["0001162","味のたぬきや"],["0001163","フレンチ酒場GOLD"],
  ["0001168","GOLD京都ポルタ店"],["0001169","すさび湯三宮店"],["0001712","すさび湯京都烏丸"],["0001713","門真Largo"],
  ["0001728","すさび湯 天満橋店"],["0001729","フレンチ酒場GOLDお初"],["0001739","ぎふや 天満橋店"],["0001742","すさび湯 京都三条店"],
  ["0001743","すさび湯 新宿東口店"],["0001770","フレンチ酒場GOLD 横浜ジョイナス店"],["0002004","んだんだ"],
];
async function login(p){for(let a=0;a<5;a++){await p.goto("https://www2.pros-asp.net/corp/hassin/index",{waitUntil:"networkidle",timeout:40000}).catch(()=>{});await p.waitForTimeout(3500);try{await p.locator('input.validation-field[type="text"]').first().focus();await p.keyboard.type(FWID,{delay:110});await p.locator('input.validation-field[type="password"]').first().focus();await p.keyboard.type(FWPW,{delay:110});await p.keyboard.press("Tab");await p.waitForTimeout(500);await p.locator('button:has-text("ログイン")').first().click({force:true,timeout:6000});await p.waitForTimeout(6000);if(/app\/top/.test(p.url()))return true;}catch(e){}}return false;}
(async()=>{
  const b=await chromium.launch({args:["--no-sandbox"]});const p=await(await b.newContext({viewport:{width:1440,height:900}})).newPage();
  if(!(await login(p))){log("LOGIN FAILED");await b.close();process.exit(1);}
  await p.locator("text=販売管理").first().click({force:true}).catch(()=>{});await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({force:true}).catch(()=>{});await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({force:true,timeout:5000}).catch(()=>{});await p.waitForTimeout(2000);
  const stores={}; let done=0;
  for(const [cd,name] of STORES){
    let items=null;
    for(let a=0;a<3&&items===null;a++){
      try{
        items=await p.evaluate(async({cd})=>{
          const URL="https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
          const ac=new AbortController();const t=setTimeout(()=>ac.abort(),25000);
          try{const j=await fetch(URL,{method:"POST",headers:{"content-type":"application/json"},credentials:"include",signal:ac.signal,body:JSON.stringify({tenpoCd:"'"+cd+"'",fromDate:"2025/01/01",toDate:"2025/11/30",weekCdCsv:"",isHoliday:false,displayFlag:0,zeroOut:1,analysisType:1,groupType:0,sortType:0,functionId:28,phpCallClassName:"SearchAbcAnalysis",category:"sales",requestMethod:"POST"})}).then(r=>r.json());
          return ((j.detailData||[])[0]||[]).map(it=>({nm:it.menu_name,q:+it.hanbai_su||0,net:+it.uriage_gaku||0,genka:+it.genka_gaku||0,dept:it.deptname||""}));}finally{clearTimeout(t);}
        },{cd});
      }catch(e){log(`  retry ${name}`);await p.waitForTimeout(1500);}
    }
    if(items===null){log(`${name}: FAIL`);continue;}
    const menus=items.filter(m=>m.q>0||m.net>0);
    stores[cd]={name,menus};
    done++; log(`(${done}/${STORES.length}) ${name} [${cd}]: ${menus.length}品 税抜¥${Math.round(menus.reduce((a,m)=>a+m.net,0)).toLocaleString()}`);
    await p.waitForTimeout(80);
  }
  writeFileSync(OUT,JSON.stringify({period:"2025/01/01〜2025/11/30",collectedAt:new Date().toISOString(),stores},null,0));
  log("DONE wrote "+OUT);await b.close();
})().catch(e=>{log("FATAL "+String(e).slice(0,200));process.exit(1);});
