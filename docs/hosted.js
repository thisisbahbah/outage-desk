/* Only on the web copy: every sample report can be saved as a PDF or an Excel file, and each tool links to its download. */
(function(){
const need=(u,g)=>window[g]?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement("script");s.src=u;s.onload=ok;s.onerror=()=>no(new Error("The file maker did not load. Check your network and press again."));document.head.appendChild(s)});
function model(){const a=document.querySelector(".a4"),q=s=>{const e=a.querySelector(s);return e?e.textContent.replace(/\s+/g," ").trim():""},m=Out.fromPage(a),per=q("header h1+div")||"";return{co:"Sample Power",title:q("h1"),to:(q("header .sm")||"").replace(/^To:\s*/i,""),period:per.split("·")[0].trim(),lead:m.lead,k:m.k,b:m.b,act:m.act.length?m.act:["Nothing to follow up."],foot:"",made:"Sample page. Every name and figure is made up",note:"",now:Date.now()}}
async function file(k){const m=model(),n=("Sample Power "+m.title).replace(/[^\w .()-]+/g," ").replace(/ +/g," ").trim();
 if(k==="pdf"){await need("live/vendor/jspdf.umd.min.js","jspdf");await need("live/vendor/font.js","PDFFONT");return[new Blob([Out.pdf(m,window.jspdf.jsPDF,window.PDFFONT).output("arraybuffer")],{type:"application/pdf"}),n+".pdf"]}
 await need("live/vendor/exceljs.min.js","ExcelJS");return[new Blob([await Out.xlsx(m,window.ExcelJS).xlsx.writeBuffer()],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}),n+".xlsx"]}
async function save(k){toast("Making the file…");try{const[b,n]=await file(k),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);toast("Saved: "+n)}catch(e){toast(e.message)}}
ACT.hpdf=()=>save("pdf");ACT.hxls=()=>save("xls");
/* a page drawn again under a finger would lose the press, so drawing waits until the finger is up */
let press=0,held=false;const free=()=>{press=0;if(held){held=false;render()}};document.addEventListener("pointerdown",()=>{press=Date.now()},true);document.addEventListener("click",()=>{press=0},true);document.addEventListener("pointerup",()=>setTimeout(free,80),true);document.addEventListener("pointercancel",free,true);
const draw=render;render=function(){if(press&&Date.now()-press<1500){held=true;return}draw();
 const a=document.querySelector(".a4"),r=route.split("-")[0];
 if(a){let w=document.querySelector('[data-a="print"]');w=w&&w.parentElement;if(!w){w=document.createElement("div");w.className="row noprint";w.style.cssText="justify-content:center;margin-bottom:12px";a.before(w)}w.insertAdjacentHTML("afterbegin",'<button class="btn pri sm" data-a="hpdf">Save as PDF</button><button class="btn pri sm" data-a="hxls">Save as Excel</button>')}
 const t=document.querySelector(".thead .row");if(t&&TOOL[r])t.insertAdjacentHTML("beforeend",`<a class="btn pri" href="tools/#${r}">Get this tool</a>`);
 const n=document.querySelector("section.band.dgr");if(n&&route==="home")n.insertAdjacentHTML("afterend",'<section class="band lv"><p><span><b>This site is a walk-through, with a made-up clock.</b> The live desk uses the real time: report a fault, record it in the control room, and save the reports as PDF or Excel.</span><a class="btn lit" href="live/">Open the live desk</a></p></section>')};
render()})();
