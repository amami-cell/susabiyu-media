// 2025年1〜11月の「品目数（売上のあったメニュー種類数）」と税抜売上を店別に収集。
// SkuBench の前年比(品目数・1品目あたり売上)用。lib/skuPrev2025.json を新規出力。
import { readFileSync, writeFileSync, appendFileSync } from "fs";
import { dirname, resolve } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
const _require = createRequire(import.meta.url);
const { chromium } = _require(process.env.PW_MODULE || "playwright");
const __dirname = dirname(fileURLToPath(import.meta.url));
const FWID = process.env.FWID, FWPW = process.env.FWPW;
const OUT = resolve(__dirname, "../lib/skuPrev2025.json");
const LOG = process.env.LOG || "/tmp/sku-prev.log";
const log = (m) => { const s = `[${new Date().toISOString().slice(11,19)}] ${m}`; console.log(s); try { appendFileSync(LOG, s+"\n"); } catch {} };
const abcSrc = readFileSync(resolve(__dirname, "../lib/abcReal.ts"), "utf8");
const ABC_STORES = JSON.parse(abcSrc.match(/ABC_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const FW_STORES = JSON.parse(readFileSync(resolve(__dirname, "../lib/fwStores.ts"), "utf8").match(/FW_STORES[^=]*=\s*(\[[\s\S]*?\]);/)[1]);
const norm = (s) => s.replace(/[\s　]/g, "");
const cdByNorm = Object.fromEntries(FW_STORES.map((s) => [norm(s.name), s.cd]));
async function login(p){for(let a=0;a<4;a++){await p.goto("https://www2.pros-asp.net/corp/hassin/index",{waitUntil:"networkidle",timeout:40000}).catch(()=>{});await p.waitForTimeout(3500);try{await p.locator('input.validation-field[type="text"]').first().focus();await p.keyboard.type(FWID,{delay:110});await p.locator('input.validation-field[type="password"]').first().focus();await p.keyboard.type(FWPW,{delay:110});await p.keyboard.press("Tab");await p.waitForTimeout(500);await p.locator('button:has-text("ログイン")').first().click({force:true,timeout:6000});await p.waitForTimeout(6000);if(/app\/top/.test(p.url()))return true;}catch(e){}}return false;}
(async()=>{
  const b=await chromium.launch({args:["--no-sandbox"]});const p=await(await b.newContext({viewport:{width:1440,height:900}})).newPage();
  if(!(await login(p))){log("LOGIN FAILED");await b.close();process.exit(1);}
  await p.locator("text=販売管理").first().click({force:true}).catch(()=>{});await p.waitForTimeout(800);
  await p.locator("text=店舗業務").first().click({force:true}).catch(()=>{});await p.waitForTimeout(1000);
  await p.locator("text=ABC分析").first().click({force:true,timeout:5000}).catch(()=>{});await p.waitForTimeout(2000);
  const byCd={}; let done=0;
  for(const name of ABC_STORES){
    const cd=cdByNorm[norm(name)];
    if(!cd){log(`${name}: cd?`);continue;}
    let items=null;
    for(let a=0;a<2&&items===null;a++){
      try{
        items=await p.evaluate(async({cd})=>{
          const URL="https://www2.pros-asp.net/prosfj2/release/index/sales/gateway.php";
          const ac=new AbortController();const t=setTimeout(()=>ac.abort(),20000);
          try{const j=await fetch(URL,{method:"POST",headers:{"content-type":"application/json"},credentials:"include",signal:ac.signal,body:JSON.stringify({tenpoCd:"'"+cd+"'",fromDate:"2025/01/01",toDate:"2025/11/30",weekCdCsv:"",isHoliday:false,displayFlag:0,zeroOut:1,analysisType:1,groupType:0,sortType:0,functionId:28,phpCallClassName:"SearchAbcAnalysis",category:"sales",requestMethod:"POST"})}).then(r=>r.json());
          return ((j.detailData||[])[0]||[]).map(it=>({q:+it.hanbai_su||0,u:+it.uriage_gaku||0}));}finally{clearTimeout(t);}
        },{cd});
      }catch(e){log(`  retry ${name}`);await p.waitForTimeout(1200);}
    }
    if(items===null){log(`${name}: FAIL`);continue;}
    const withSales=items.filter(i=>i.q>0);
    const sales=withSales.reduce((a,i)=>a+i.u,0);
    byCd[cd]={items:withSales.length,salesPretax:Math.round(sales)};
    done++; log(`(${done}/${ABC_STORES.length}) ${name} [${cd}]: 品目=${withSales.length} 税抜¥${Math.round(sales).toLocaleString()}`);
    await p.waitForTimeout(80);
  }
  writeFileSync(OUT,JSON.stringify({collectedAt:new Date().toISOString(),period:"2025年1〜11月（FW実データ・税抜）",byCd},null,0));
  log("DONE wrote "+OUT);
  await b.close();
})().catch(e=>{log("FATAL "+String(e).slice(0,200));process.exit(1);});
