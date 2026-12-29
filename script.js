// Spendez V7 — plain JavaScript, no external dependencies.
const $ = id => document.getElementById(id);
const money = amount => hiddenAmounts ? "₹••••" : Number(amount).toLocaleString("en-IN",{style:"currency",currency:"INR"});
const cents = n => Math.round(Number(n)*100);
const round = n => cents(n)/100;
const sum = items => items.reduce((n,t)=>n+cents(t.amount),0)/100;
const esc = s => String(s ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now()+"-"+Math.random().toString(36).slice(2,10);
const localDate = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const today = () => localDate(new Date());
const currentMonth = () => today().slice(0,7);
const parseDate = s => new Date(s+"T00:00:00");
const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s||"") && Number.isFinite(parseDate(s).getTime()) && localDate(parseDate(s))===s;
const formatDate = s => validDate(s)?parseDate(s).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"No date";
const monthText = m => parseDate(m+"-01").toLocaleDateString("en-IN",{month:"long",year:"numeric"});
const shiftMonth = (m,offset) => {const d=parseDate(m+"-01");d.setMonth(d.getMonth()+offset);return localDate(d).slice(0,7);};
const isAmount = n => Number.isFinite(n) && n>=.01 && n<=999999999;
// Demo mode keeps a separate, temporary copy in memory.
const demo = new URLSearchParams(location.search).get("demo")==="1";
const memory = {};
if(demo){
  $("demo-banner").hidden=false;
  $("demo-link").hidden=true;
  const rows=[];
  [2100,-720,1720,540,1960,1240].forEach((net,i)=>{
    const month=shiftMonth(currentMonth(),i-5);
    const expense=[700,980,1100,1300,1400,2680][i];
    rows.push({id:uid(),description:"Allowance",category:"Pocket Money",amount:net+expense,type:"income",date:month+"-01"});
    ["Food","Travel","Shopping","Other"].forEach((category,k)=>rows.push({id:uid(),description:["Lunch","Bus pass","Stationery","Mobile recharge"][k],category,amount:round(expense*[.4,.3,.2,.1][k]),type:"expense",date:month+"-01"}));
  });
  rows[rows.length-1].category="Investment";
  rows[rows.length-1].description="Index fund SIP";
  rows[rows.length-1].valuation={amount:312,date:today()};
  memory.transactions=rows;
  memory["spendly.budgets"]={[currentMonth()]:4000};
  memory["spendly.goals"]=[{id:uid(),name:"Laptop",saved:18000,target:30000}];
  memory["spendly.subscriptions"]=[{id:uid(),name:"Gym membership",price:600,cycle:"monthly",date:today()}];
}
function load(key,fallback){if(demo && key!=="spendly.theme")return memory[key]??fallback;try {const s=localStorage.getItem(key);return s===null?fallback:JSON.parse(s);}catch(e){console.warn("Unable to read "+key,e);return fallback;}}
function save(key,value){if(demo && key!=="spendly.theme"){memory[key]=value;return true;}try{localStorage.setItem(key,JSON.stringify(value));return true;}catch(e){alert("Could not save changes. Check browser storage.");return false;}}
const saved=load("transactions",[]);
let transactions=Array.isArray(saved)?saved.filter(t=>t&&["income","expense"].includes(t.type)&&Number.isFinite(Number(t.amount))&&Number(t.amount)>0).map(t=>({...t,amount:round(t.amount),id:String(t.id??uid())})):[];
let budgetData=load("spendly.budgets",{});
if(!budgetData||typeof budgetData!=="object"||Array.isArray(budgetData)) budgetData={};
let goals=load("spendly.goals",[]);
if(!Array.isArray(goals)) goals=[];
let subscriptions=load("spendly.subscriptions",[]);
if(!Array.isArray(subscriptions)) subscriptions=[];
let hiddenAmounts = load("spendly.hidden", false) === true;
const savedName = String(load("spendly.name", "") || "").trim();
let userName = savedName || (demo ? "Demo" : "Guest");
let confirmed = new Set(load("spendly.days", []));
let calendarMonth = currentMonth();
let balanceFrame, lastBalance = 0;
const systemDark=matchMedia("(prefers-color-scheme: dark)");
const accents={Neutral:null,Indigo:"#5346bf",Teal:"#086d61",Rose:"#a5365d",Amber:"#965109",Blue:"#215ab8"};
const defaultLook={theme:load("spendly.theme","light"),accent:"Neutral",glass:50};
let look=load("spendez.look",null)||{...defaultLook};
let draft={...look};
let theme;
let photo=load("spendez.photo","");
let categories=load("spendez.categories",[]);
const defaultCategories=Array.from($("category").options,o=>o.value);
let alerts=load("spendez.alerts",[]);
let idleMinutes=Number(load("spendez.idle",0));
let lastActive=Date.now();
let timer;
function notify(text){$("toast").textContent=text;$("toast").classList.add("show");clearTimeout(timer);timer=setTimeout(()=>$("toast").classList.remove("show"),3000);}
function applyTheme(){
  theme=draft.theme==="system"?(systemDark.matches?"dark":"light"):draft.theme;
  const root=document.documentElement;
  root.dataset.theme=theme;
  const next=theme==="dark"?"light":"dark";
  $("theme-toggle").title="Switch to "+next+" mode";
  $("theme-toggle").textContent=theme==="dark"?"☀":"☾";
  $("theme-toggle").setAttribute("aria-label",$("theme-toggle").title);
  $("appearance").value=draft.theme;
  $("glass").value=draft.glass;
  $("glass-output").textContent=draft.glass+"%";
  const color=accents[draft.accent];
  root.style.setProperty("--accent",color||"");
  root.style.setProperty("--accent-ink",color?"white":"");
  root.style.setProperty("--frost","rgb("+(theme==="dark"?"32 33 32":"255 255 255")+" / "+(100-draft.glass)+"%)");
  document.querySelectorAll("[data-swatch]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.swatch===draft.accent)));
}
function commitLook(){
  if(!save("spendez.look",draft))return;
  look={...draft};
  if(!demo)save("spendly.theme",look.theme);
  applyTheme();
}
systemDark.addEventListener("change",applyTheme);
on("theme-toggle","click",()=>{draft={...look,theme:theme==="dark"?"light":"dark"};commitLook();});
applyTheme();
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-link").forEach(n=>n.classList.remove("active"));a.classList.add("active");}));
function open(id){$(id).showModal();}
function close(id){$(id).close();}
function on(id,event,fn){$(id).addEventListener(event,fn);}
function handleForm(id,fn){on(id,"submit",e=>{e.preventDefault();fn();});}
function storeTransactions(next){if(!save("transactions",next))return false;transactions=next;clearConflicts();render();return true;}
function byType(items,type){return items.filter(t=>t.type===type);}
function monthItems(m){return transactions.filter(t=>String(t.date||"").slice(0,7)===m);}
function categoryTotals(items){const map=new Map();byType(items,"expense").forEach(t=>{const key=t.category||"Other";map.set(key,(map.get(key)||0)+cents(t.amount));});return [...map.entries()].map(([name,n])=>[name,n/100]).sort((a,b)=>b[1]-a[1]);}
function sorted(items){return [...items].reverse().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));}

// Add, edit, delete; same Local Storage key as V4.
let editingTransaction=null;
function showTransaction(item=null){
    editingTransaction=item?.id??null;
    $("transaction-form").reset();
    $("transaction-title").textContent=item?"Edit transaction":"Add transaction";
    $("description").value=item?.description||"";
    $("amount").value=item?.amount??"";
    $("type").value=item?.type||"expense";
    refreshOptions();
    const category=item?.category||"Food";
    if(![...$("category").options].some(o=>o.value===category)) $("category").add(new Option(category,category));
    $("category").value=category;
    $("date").value=validDate(item?.date)?item.date:today();
    open("transaction-dialog");
}
on("open-form","click",()=>showTransaction());
handleForm("transaction-form",()=>{
    const description=$("description").value.trim(), amount=Number($("amount").value), date=$("date").value;
    if(!description||!isAmount(amount)||!validDate(date)){alert("Please enter a valid description, amount and date.");return;}
    const t={id:editingTransaction??uid(),description,amount:round(amount),type:$("type").value,category:$("category").value,date};
    const existing=transactions.find(old=>old.id===editingTransaction);
    if(existing?.valuation && isInvestment(t) && existing.amount===t.amount) t.valuation=existing.valuation;
    else if(existing?.valuation && !confirm("This edit will remove the manual valuation. Continue?"))return;
    const next=editingTransaction===null?[...transactions,t]:transactions.map(old=>old.id===editingTransaction?t:old);
    if(storeTransactions(next)){close("transaction-dialog");notify(editingTransaction===null?"Transaction added.":"Transaction updated.");}
});
on("transaction-list","click",e=>{
    const b=e.target.closest("button[data-action]");if(!b)return;
    const item=transactions.find(t=>t.id===b.dataset.id);if(!item)return;
    if(b.dataset.action==="edit")showTransaction(item);
    if(b.dataset.action==="delete"&&confirm("Delete this transaction?")&&storeTransactions(transactions.filter(t=>t.id!==item.id))) notify("Transaction deleted.");
});
function signed(t){return (t.type==="income"?"+ ":"− ")+money(t.amount);}
function filtered(){
    const search=$("search").value.trim().toLowerCase(),type=$("filter").value,start=$("start-date").value,end=$("end-date").value;
    return sorted(transactions.filter(t=>
        (String(t.description||"")+" "+String(t.category||"Other")).toLowerCase().includes(search)&&
        (type==="all"||type===t.type)&&(!start||validDate(t.date)&&t.date>=start)&&(!end||validDate(t.date)&&t.date<=end)));
}
function renderTransactions(){
    const list=filtered(),invalid=$("start-date").value&&$("end-date").value&&$("start-date").value>$("end-date").value;
    $("result-count").textContent=(invalid?0:list.length)+" of "+transactions.length+" transactions";
    $("transaction-list").innerHTML=invalid?'<tr><td colspan="6" class="empty">From date must be on or before To date.</td></tr>':list.length?list.map(t=>`<tr><td><strong>${esc(t.description)}</strong></td><td><span class="tag">${categoryIcon(t.category)}${esc(t.category||"Other")}</span></td><td>${esc(formatDate(t.date))}</td><td>${t.type==="income"?"Income":"Expense"}</td><td class="right money ${t.type==="income"?"positive":"negative"}">${signed(t)}</td><td><div class="row-actions"><button class="secondary" data-action="edit" data-id="${esc(t.id)}">Edit</button><button class="danger" data-action="delete" data-id="${esc(t.id)}">Delete</button></div></td></tr>`).join(""):'<tr><td colspan="6" class="empty">No transactions found.</td></tr>';
    $("recent-list").innerHTML=transactions.length?sorted(transactions).slice(0,3).map(t=>`<div class="recent"><span class="recent-icon">${categoryIcon(t.category)}</span><div class="recent-info"><strong class="recent-name">${esc(t.description)}</strong><small>${esc(t.category||"Other")} · ${esc(formatDate(t.date))}</small></div><span class="money ${t.type==="income"?"positive":"negative"}">${signed(t)}</span></div>`).join(""):'<p class="empty">Your recent transactions will appear here.</p>';
}
on("search","input",renderTransactions);
["filter","start-date","end-date"].forEach(id=>on(id,"change",renderTransactions));
on("clear-dates","click",()=>{$("start-date").value="";$("end-date").value="";renderTransactions();});

// Monthly budget (a different limit can be stored for each month).
on("budget-edit","click",()=>{$("budget-input").value=budgetData[currentMonth()]||0;open("budget-dialog");});
handleForm("budget-form",()=>{
    const n=Number($("budget-input").value);if(!Number.isFinite(n)||n<0||n>999999999)return;
    const next={...budgetData,[currentMonth()]:round(n)};
    if(save("spendly.budgets",next)){budgetData=next;renderBudget();renderExtras();close("budget-dialog");notify("Budget saved.");}
});
function renderBudget(){
    const limit=Number(budgetData[currentMonth()]||0),spent=sum(byType(monthItems(currentMonth()),"expense")),pct=limit?spent/limit*100:0;
    $("budget-month").textContent=monthText(currentMonth());$("budget-spent").textContent=money(spent);
    $("budget-limit").textContent=limit?"/ "+money(limit):"No limit";
    $("budget-fill").style.width=Math.min(100,pct)+"%";
    $("budget-progress").setAttribute("aria-valuenow",String(Math.min(100,Math.round(pct))));
    $("budget-progress").className="progress-track"+(pct>=100?" over":pct>=80?" warn":"");
    $("budget-percent").textContent=limit?Math.round(pct)+"% used":"Set a spending limit.";
    $("budget-status").className="pill "+(!limit?"":pct>=100?"over":pct>=80?"warn":"good");
    $("budget-status").textContent=!limit?"Not set":pct>100?"Over budget":pct===100?"Limit reached":pct>=80?"Near limit":"Within limit";
    $("budget-remaining-label").textContent=limit&&spent>limit?"Over budget by":"Remaining budget";
    $("budget-remaining").textContent=limit?money(Math.abs(limit-spent)):"—";
}

// Savings goals: manual progress, separate from transactions.
let editingGoal=null,depositId=null;
function storeGoals(next){if(!save("spendly.goals",next))return false;goals=next;renderGoals();renderExtras();return true;}
function showGoal(g=null){editingGoal=g?.id??null;$("goal-form").reset();$("goal-title").textContent=g?"Edit savings goal":"New savings goal";$("goal-name").value=g?.name||"";$("goal-target").value=g?.target??"";$("goal-saved").value=g?.saved??0;open("goal-dialog");}
on("add-goal","click",()=>showGoal());
handleForm("goal-form",()=>{
    const name=$("goal-name").value.trim(),target=Number($("goal-target").value),saved=Number($("goal-saved").value);
    if(!name||!isAmount(target)||!Number.isFinite(saved)||saved<0||saved>999999999){alert("Enter valid goal details.");return;}
    const g={id:editingGoal??uid(),name,target:round(target),saved:round(saved)};
    if(storeGoals(editingGoal===null?[...goals,g]:goals.map(old=>old.id===editingGoal?g:old))){close("goal-dialog");notify("Goal saved.");}
});
on("goals-list","click",e=>{
    const b=e.target.closest("button[data-action]");if(!b)return;const g=goals.find(x=>x.id===b.dataset.id);if(!g)return;
    if(b.dataset.action==="edit")showGoal(g);
    if(b.dataset.action==="delete"&&confirm("Delete this savings goal?")&&storeGoals(goals.filter(x=>x.id!==g.id)))notify("Goal deleted.");
    if(b.dataset.action==="deposit"){depositId=g.id;$("deposit-form").reset();$("deposit-name").textContent=g.name;open("deposit-dialog");}
});
handleForm("deposit-form",()=>{
    const g=goals.find(x=>x.id===depositId),amount=Number($("deposit-amount").value);
    if(!g||!isAmount(amount))return;
    if(storeGoals(goals.map(x=>x.id===g.id?{...x,saved:round(Number(x.saved)+amount)}:x))){close("deposit-dialog");notify("Savings added.");}
});
function renderGoals(){
    $("goal-total").textContent=money(goals.reduce((n,g)=>n+cents(g.saved),0)/100);
    $("goals-list").innerHTML=goals.length?goals.map(g=>{const p=Number(g.saved)/Number(g.target)*100;return `<article class="item"><div class="item-top"><h3>${esc(g.name)}</h3><span class="pill ${p>=100?"good":""}">${p>=100?"Completed":Math.round(p)+"%"}</span></div><div class="progress-track"><div style="width:${Math.min(100,p)}%"></div></div><p class="muted">${money(g.saved)} of ${money(g.target)}</p><div class="actions"><button class="primary small" data-action="deposit" data-id="${esc(g.id)}">＋ Save</button><button class="secondary small" data-action="edit" data-id="${esc(g.id)}">Edit</button><button class="danger small" data-action="delete" data-id="${esc(g.id)}">Delete</button></div></article>`;}).join(""):'<p class="empty">Create a goal to start tracking savings.</p>';
}

// Subscriptions: manual payment records an expense and moves the due date.
let editingSub=null;
function storeSubs(next){if(!save("spendly.subscriptions",next))return false;subscriptions=next;renderSubs();reminders();return true;}
function showSub(s=null){editingSub=s?.id??null;$("sub-form").reset();$("sub-title").textContent=s?"Edit subscription":"New subscription";$("sub-name").value=s?.name||"";$("sub-price").value=s?.price??"";$("sub-cycle").value=s?.cycle||"monthly";$("sub-date").value=s?.date||today();open("sub-dialog");}
on("add-sub","click",()=>showSub());
handleForm("sub-form",()=>{
    const name=$("sub-name").value.trim(),price=Number($("sub-price").value),cycle=$("sub-cycle").value,date=$("sub-date").value;
    if(!name||!isAmount(price)||!validDate(date)||!["monthly","yearly","weekly"].includes(cycle)){alert("Enter valid subscription details.");return;}
    const old=subscriptions.find(s=>s.id===editingSub);
    const anchor=old&&old.date===date&&old.cycle===cycle?old.anchor||parseDate(date).getDate():parseDate(date).getDate();
    const s={id:editingSub??uid(),name,price:round(price),cycle,date,anchor};
    if(storeSubs(editingSub===null?[...subscriptions,s]:subscriptions.map(x=>x.id===editingSub?s:x))){close("sub-dialog");notify("Subscription saved.");}
});
function nextDue(s){
    const d=parseDate(s.date);
    if(s.cycle==="weekly"){d.setDate(d.getDate()+7);return localDate(d);}
    const anchor=s.anchor||d.getDate();
    d.setDate(1);d.setMonth(d.getMonth()+(s.cycle==="yearly"?12:1));
    const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(anchor,last));return localDate(d);
}
on("subs-list","click",e=>{
    const b=e.target.closest("button[data-action]");if(!b)return;
    const s=subscriptions.find(x=>x.id===b.dataset.id);if(!s)return;
    if(b.dataset.action==="edit")showSub(s);
    if(b.dataset.action==="delete"&&confirm("Remove subscription? Recorded payments will remain.")&&storeSubs(subscriptions.filter(x=>x.id!==s.id)))notify("Subscription removed.");
    if(b.dataset.action==="pay"&&confirm("Record "+money(s.price)+" as an expense today and advance the renewal date from "+formatDate(s.date)+"?")){
        const nextSubs=subscriptions.map(x=>x.id===s.id?{...x,date:nextDue(s)}:x);
        const nextTransactions=[...transactions,{id:uid(),description:s.name,amount:s.price,type:"expense",category:"Subscriptions",date:today()}];
        // Save both records before changing the screen; roll back first write if second fails.
        if(!save("transactions",nextTransactions))return;
        if(!save("spendly.subscriptions",nextSubs)){if(!save("transactions",transactions)){alert("Payment record may have been saved. Reload and check before retrying.");}return;}
        transactions=nextTransactions;subscriptions=nextSubs;clearConflicts();render();notify("Payment recorded.");
    }
});
function renderSubs(){
    const end=new Date();end.setDate(end.getDate()+7);const soon=localDate(end);
    $("sub-total").textContent=money(subscriptions.reduce((n,s)=>n+Number(s.price)*(s.cycle==="yearly"?1/12:s.cycle==="weekly"?52/12:1),0));
    $("sub-due").textContent=subscriptions.filter(s=>s.date<=soon).length;
    $("subs-list").innerHTML=subscriptions.length?[...subscriptions].sort((a,b)=>a.date.localeCompare(b.date)).map(s=>`<article class="item"><div class="item-top"><div><h3>${esc(s.name)}</h3><p class="muted">${money(s.price)} / ${esc(s.cycle)} · Next: ${formatDate(s.date)}</p></div><span class="pill ${s.date<today()?"over":s.date<=soon?"warn":"good"}">${s.date<today()?"Overdue":s.date<=soon?"Due soon":"Upcoming"}</span></div><div class="actions"><button class="primary small" data-action="pay" data-id="${esc(s.id)}">Record payment</button><button class="secondary small" data-action="edit" data-id="${esc(s.id)}">Edit</button><button class="danger small" data-action="delete" data-id="${esc(s.id)}">Remove</button></div></article>`).join(""):'<p class="empty">No subscriptions yet.</p>';
}

// Native animated charts; no CDN or internet connection required.
const palette=["#555654","#939491","#c6c8c4","#777977","#aeb0ae","#424341","#828480","#bfc0be","#686966"];
function renderCharts(){
    const entries=categoryTotals(transactions),expenses=sum(byType(transactions,"expense"));let pos=0;
    const segments=entries.map(([name,val],i)=>{const start=pos;pos+=val/expenses*100;return palette[i%palette.length]+" "+start+"% "+pos+"%";});
    $("categoryChart").style.background=expenses?"conic-gradient("+segments.join(",")+")":"var(--line)";
    $("categoryChart").setAttribute("aria-label",entries.length?entries.map(([name,val])=>name+" "+money(val)).join(", "):"No expenses");
    $("donut-total").textContent=money(expenses);
    $("category-legend").innerHTML=entries.length?entries.map(([name,val],i)=>`<div class="category-row"><i class="dot" style="background:${palette[i%palette.length]}"></i><span>${esc(name)} · ${Math.round(val/expenses*100)}%</span><strong>${money(val)}</strong></div>`).join(""):'<p class="empty">Add expenses to see the breakdown.</p>';
    const count=Number($("chart-range").value)||6;
    const months=Array.from({length:count},(_,i)=>{const key=shiftMonth(currentMonth(),i-count+1),items=monthItems(key);return {key,label:parseDate(key+"-01").toLocaleDateString("en-IN",{month:"short"}),income:sum(byType(items,"income")),expense:sum(byType(items,"expense"))};});
    renderCurve(months,entries,expenses);
    const max=Math.max(4,...months.flatMap(m=>[m.income,m.expense]));
    const step=10**Math.floor(Math.log10(max));const ceiling=Math.ceil(max/(step/2))*(step/2);
    $("chart-axis").innerHTML=hiddenAmounts?"":[1,.75,.5,.25,0].map(v=>"<span>"+(v*ceiling).toLocaleString("en-IN",{notation:"compact",maximumFractionDigits:1})+"</span>").join("");
    $("monthlyChart").style.setProperty("--months",count);
    $("monthlyChart").dataset.long = count === 12 ? "true" : "false";
    $("monthlyChart").innerHTML=months.map(m=>`<div class="bar-group"><div class="bar-pair">${["income","expense"].map(type=>{const label=monthText(m.key)+" · "+(type==="income"?"Income":"Expenses")+": "+money(m[type]);return `<button type="button" class="bar ${type}-dot" style="height:${m[type]/ceiling*100}%" title="${esc(label)}" aria-label="${esc(label)}" data-detail="${esc(label)}"></button>`;}).join("")}</div><span class="bar-label" title="${monthText(m.key)}">${m.label}</span></div>`).join("");
    $("chart-detail").textContent="Hover or select a bar to see its amount.";
}
on("chart-range","change",renderCharts);
["pointerover","focusin","click"].forEach(event=>on("monthlyChart",event,e=>{const b=e.target.closest("button[data-detail]");if(b)$("chart-detail").textContent=b.dataset.detail;}));

// Monthly report and CSV exports.
function reportMonth(){return $("report-month").value||currentMonth();}
function reportData(m){const items=monthItems(m),income=sum(byType(items,"income")),expense=sum(byType(items,"expense")),previous=sum(byType(monthItems(shiftMonth(m,-1)),"expense")),categories=categoryTotals(items);return {items,income,expense,previous,categories,net:round(income-expense)};}
function renderReport(){
    const m=reportMonth(),r=reportData(m);
    $("report-stats").innerHTML=[["Income",r.income,"positive"],["Expenses",r.expense,"negative"],["Net balance",r.net,r.net>=0?"positive":"negative"]].map(([name,n,cls])=>`<div><p class="muted">${name}</p><strong class="${cls}">${money(n)}</strong></div>`).join("");
    $("report-top").textContent=r.categories.length?r.categories[0][0]+" · "+money(r.categories[0][1]):"No expenses";
    $("report-change").textContent=r.previous?((r.expense-r.previous)/r.previous*100).toFixed(1)+"% vs previous month":r.expense?"No prior expenses to compare":"No expenses in either month";
    $("report-rate").textContent=r.income?(r.net/r.income*100).toFixed(1)+"%":"No income";
    $("report-categories").innerHTML=r.categories.length?r.categories.map(([name,val])=>`<div class="category-row"><span>${esc(name)}</span><strong>${money(val)}</strong></div>`).join(""):'<p class="empty">No dated expenses for this month.</p>';
}
on("report-month","change",renderReport);
function csvEscape(value){let s=String(value??"");if(/^[\s]*[=+@-]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
function downloadCSV(rows,name){const blob=new Blob(["\uFEFF",rows.map(row=>row.map(csvEscape).join(",")).join("\r\n")],{type:"text/csv;charset=utf-8;"});const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);notify("CSV exported.");}
const header=["Description","Amount","Type","Category","Date"];
const txRows=items=>items.map(t=>[t.description,t.amount,t.type,t.category||"Other",t.date||""]);
on("export-btn","click",()=>{if(!transactions.length){notify("No transactions to export.");return;}downloadCSV([header,...txRows(transactions)],"spendez-transactions.csv");});
on("report-export","click",()=>{const m=reportMonth(),r=reportData(m);downloadCSV([["Monthly financial report",m],["Income",r.income],["Expenses",r.expense],["Net balance",r.net],["Previous month expenses",r.previous],[],["Category","Expense"],...r.categories,[],header,...txRows(r.items)],"spendez-report-"+m+".csv");});

// Use dated records for the historical series, including the opening balance.
function renderCurve(months,entries,expenses){
  const net=reportData(currentMonth()).net;
  $("change").style.color=net<0?"var(--danger)":"var(--income)";
  $("change").textContent=(net>0?"+":"")+money(net)+" this month";
  $("wallet-value").textContent=$("balance").textContent;
  $("ranked").innerHTML=entries.slice(0,4).map(([category,value])=>{
    const percent=Math.round(value/expenses*1000)/10;
    return '<div><div class="split"><span>'+esc(category)+'</span><b>'+percent+'%</b></div><div class="progress-track"><div style="width:'+percent+'%"></div></div></div>';
  }).join("")||'<p class="empty">Categories appear when you log an expense.</p>';
  const dated=transactions.filter(t=>validDate(t.date));
  const values=months.map(m=>dated.reduce((n,t)=>t.date.slice(0,7)<=m.key?n+(t.type==="income"?1:-1)*cents(t.amount):n,0)/100);
  const min=Math.min(...values),max=Math.max(...values);
  const pts=values.map((v,i)=>[10+980*i/(values.length-1),max===min?92:154-133*(v-min)/(max-min)]);
  let d="M"+pts[0];
  pts.slice(1).forEach(([x,y],i)=>{const [u,v]=pts[i],mid=(u+x)/2;d+=" C"+mid+" "+v+" "+mid+" "+y+" "+x+" "+y;});
  $("curve").innerHTML='<svg viewBox="0 0 1000 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="mist"><stop stop-color="currentColor"/><stop offset=".54" stop-color="currentColor"/><stop offset="1" stop-color="currentColor"/></linearGradient><linearGradient id="wash" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".32"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="'+d+' V180 H10 Z" fill="url(#wash)"/><path class="trace" pathLength="1" d="'+d+'" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="3.2"/></svg>';
  $("ticks").innerHTML=months.map((m,i)=>'<span>'+m.label+'</span>').join("");
  if(!dated.length){
    $("point").textContent="";
    $("curve").innerHTML+='<div class="invitation">Add a dated transaction to start your chart.<a href="?demo=1">View sample dashboard</a></div>';
    return;
  }
  const showPoint=i=>{
    $("point").textContent=monthText(months[i].key)+" · "+money(values[i]);
    $("curve").querySelectorAll("button").forEach((button,j)=>button.classList.toggle("lit",j===i));
  };
  pts.forEach(([x,y],i)=>{
    const btn=document.createElement("button");
    btn.className="point";btn.style.left=x/10+"%";btn.style.top=y/1.8+"%";
    btn.setAttribute("aria-label",monthText(months[i].key)+" "+money(values[i]));
    ["focus","pointerenter","click"].forEach(evt=>btn.addEventListener(evt,()=>showPoint(i)));
    $("curve").appendChild(btn);
  });
  showPoint(pts.length-1);
}
on("profile","click",()=>{$("display-name").value=userName;open("account");});
let currentView="overview";
let focusSearch=false;
function selectNav(){
  cancelPreview();
  const requested=location.hash.slice(1);
  const target=requested==="goals"?"planning":requested;
  const views=[...document.querySelectorAll("[data-view]")];
  currentView=views.some(v=>v.id===target)?target:"overview";
  for(const view of views) view.hidden=view.id!==currentView;
  for(const link of document.querySelectorAll("#sidebar a")){
    const active=link.hash==="#"+currentView;
    link.classList.toggle("selected",active);
    if(active){
      link.setAttribute("aria-current","page");
      document.title=link.title+" · Spendez";
      $("greeting").textContent=link.title;
    }else link.removeAttribute("aria-current");
  }
  greet();
  if(!document.body.classList.contains("pin-locked")){
    if(focusSearch && currentView==="transactions")$("search").focus({preventScroll:true});
    else $("greeting").focus({preventScroll:true});
    window.scrollTo({top:0,behavior:"instant"});
  }
  focusSearch=false;
}
on("find","click",()=>{
  focusSearch=true;
  if(location.hash==="#transactions")selectNav();
  else location.hash="transactions";
});
window.addEventListener("hashchange",selectNav);
function render(){
    const income=sum(byType(transactions,"income")),expenses=sum(byType(transactions,"expense"));
    $("balance").textContent=money(round(income-expenses));$("income").textContent=money(income);$("expense").textContent=money(expenses);$("monthly-expense").textContent=money(sum(byType(monthItems(currentMonth()),"expense")));$("transaction-count").textContent=transactions.length;
    renderTransactions();renderCharts();renderBudget();renderGoals();renderSubs();renderReport();renderExtras();renderInvestments();syncSettings();animateBalance(round(income-expenses));
}
$("today-label").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
$("date").value=today();$("report-month").value=currentMonth();

// On small screens the same links open in a dismissible left drawer.
const sidebar = document.getElementById("sidebar");
const compactScreen = window.matchMedia("(max-width: 880px)");
function resizeMenu() {
  if (compactScreen.matches) sidebar.setAttribute("popover", "auto");
  else sidebar.removeAttribute("popover");
}
compactScreen.addEventListener("change", resizeMenu);
resizeMenu();
sidebar.addEventListener("click", event => {
  if (event.target.closest("a") && sidebar.matches(":popover-open")) sidebar.hidePopover();
});

// V6: personal settings. The sample dashboard uses separate in-memory data.
function greet() {
  const hour = new Date().getHours();
  const period = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";
  const parts = userName.trim().split(/\s+/);
  if(currentView==="overview") $("greeting").textContent = "Good " + period + ", " + parts[0];
  $("settings-name").textContent=userName;
  $("profile").textContent = parts.slice(0,2).map(p => p[0]).join("").toUpperCase();
  $("wallet-name").textContent = userName;
  drawPhoto();
}
handleForm("name-form", () => {
  const name = $("display-name").value.trim();
  if (!name) return alert("Enter a display name.");
  if (save("spendly.name",name)) {
    userName = name;
    greet();
    close("account");
  }
});
function setSidebar(compact) {
  $("layout").value=compact?"small":"full";
  document.body.classList.toggle("compact",compact);
  $("collapse").setAttribute("aria-expanded",String(!compact));
  $("collapse").title = compact ? "Expand sidebar" : "Collapse sidebar";
  $("collapse").setAttribute("aria-label",$("collapse").title);
}
setSidebar(load("spendly.compact",false));
on("collapse","click",()=>{
  const compact = !document.body.classList.contains("compact");
  if (save("spendly.compact",compact)) setSidebar(compact);
});
on("privacy","click",()=>{
  if (hiddenAmounts && privacyOn()) return showPin("reveal");
  hiddenAmounts = !hiddenAmounts;
  if(hiddenAmounts) forgetRefresh();
  save("spendly.hidden",hiddenAmounts);
  if (hiddenAmounts && privacyOn()) save("spendez.hideSignal",Date.now());
  render();
  if (hiddenAmounts) notify(privacyOn() ? "Amounts hidden. Use the eye to reveal them." : "Amounts hidden. Enable Privacy Mode to require a PIN.");
});
function animateBalance(value) {
  cancelAnimationFrame(balanceFrame);
  const start = lastBalance;
  lastBalance = value;
  const button = $("privacy");
  button.title = hiddenAmounts ? "Show amounts" : "Hide amounts";
  button.setAttribute("aria-label",button.title);
  $("slash").style.display = hiddenAmounts ? "" : "none";
  if (hiddenAmounts || start === value || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const when = performance.now();
  function tick(time) {
    const progress = Math.max(0,Math.min(1,(time-when)/550));
    $("balance").textContent = money(progress===1 ? value : start+(value-start)*(1-(1-progress)**3));
    if (progress < 1) balanceFrame = requestAnimationFrame(tick);
  }
  tick(when);
}

// Split the remaining budget across the remaining days, including today.
function insights() {
  const m = currentMonth();
  const day = new Date().getDate();
  const remaining = new Date(new Date().getFullYear(),new Date().getMonth()+1,0).getDate()-day+1;
  const limit = Number(budgetData[m]||0);
  const {expense,income,net,categories} = reportData(m);
  const available = Math.max(0,cents(limit)-cents(expense));
  $("daily").textContent = limit ? money(Math.floor(available/remaining)/100) : "—";
  $("daily-note").textContent = limit ? (expense>limit ? "Budget exceeded." : remaining+" days including today.") : "Set this month’s budget first.";
  const savings = income ? Math.max(0,net/income) : 0;
  const budgetRatio = expense ? Math.min(1,limit/expense) : 1;
  const score = Math.round(50*Math.min(1,savings/0.2)+50*budgetRatio);
  $("score").textContent = limit && income ? score+" / 100" : "—";
  $("formula").textContent = "This month’s tracker score needs income and a budget. Saving 20% of income earns 50 points, scaled down proportionally to zero. Staying within budget earns 50 more. Above budget, that part equals 50 × budget ÷ spending. This is a personal tracking metric.";
  const top = categories[0];
  $("tip").textContent = top ? top[0]+" leads at "+money(top[1])+" ("+Math.round(top[1]/expense*100)+"% of this month’s expenses)." : "Log an expense to see your largest spending category.";
  const throughToday = month => sum(byType(monthItems(month),"expense").filter(t=>validDate(t.date)&&parseDate(t.date).getDate()<=day));
  const previous = throughToday(shiftMonth(m,-1));
  const now = throughToday(m);
  const delta = previous ? (now/previous-1)*100 : 0;
  $("comparison").textContent = !previous ? "No expenses for the same period last month." :
    now===previous ? "Spending matches last month through this day." :
    "Spending is "+Math.abs(delta).toFixed(1)+"% "+(delta>0?"higher":"lower")+" than last month through this day.";
}

// No-spend days must be explicitly marked. A logged expense takes priority.
function expenseDates() {
  return new Set(byType(transactions,"expense").map(t=>t.date));
}
function clearConflicts() {
  const spent = expenseDates();
  const clean = [...confirmed].filter(d=>validDate(d)&&!spent.has(d)&&d<=today());
  if (clean.length !== confirmed.size) {
    confirmed = new Set(clean);
    save("spendly.days",clean);
  }
}
function drawCalendar() {
  const first = parseDate(calendarMonth+"-01");
  const days = new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const spent = expenseDates();
  $("calendar-title").textContent = monthText(calendarMonth);
  $("next-month").disabled = calendarMonth>=currentMonth();
  $("prev-month").disabled = calendarMonth<="1000-01";
  const grid = $("calendar");
  grid.innerHTML = ["M","T","W","T","F","S","S"].map(d=>"<span>"+d+"</span>").join("");
  let count = 0;
  for (let i=1;i<=days;i++) {
    const date = calendarMonth+"-"+String(i).padStart(2,"0");
    const b = document.createElement("button");
    if (i===1) b.style.gridColumnStart = (first.getDay()+6)%7+1;
    b.textContent = i;
    b.dataset.day = date;
    b.disabled = spent.has(date)||date>today();
    b.classList.toggle("spent",spent.has(date));
    if (confirmed.has(date)) count++;
    b.setAttribute("aria-pressed",String(confirmed.has(date)));
    if (date===today()) b.setAttribute("aria-current","date");
    const state = spent.has(date)?"Expense recorded":date>today()?"Future":confirmed.has(date)?"Undo no-spend day":"Mark no-spend day";
    b.title = formatDate(date)+" · "+state;
    b.setAttribute("aria-label",b.title);
    grid.append(b);
  }
  $("count-days").textContent = count+" confirmed";
}
on("calendar","click",e=>{
  const date = e.target.dataset.day;
  if (!validDate(date)||date>today()||expenseDates().has(date)) return;
  const next = new Set(confirmed);
  if (next.has(date)) next.delete(date); else next.add(date);
  if (!save("spendly.days",[...next])) return;
  confirmed = next;
  drawCalendar();
  achievements();
  $("calendar").querySelector('[data-day="'+date+'"]').focus({preventScroll:true});
});
for (const [id,step] of [["prev-month",-1],["next-month",1]]) {
  on(id,"click",()=>{calendarMonth=shiftMonth(calendarMonth,step);drawCalendar();});
}

// Group dated entries once. A month without records cannot earn a streak.
function achievements() {
  reminders();
  const totals = new Map();
  for (const t of transactions) {
    if (!validDate(t.date)) continue;
    const m = t.date.slice(0,7);
    totals.set(m,(totals.get(m)||0)+(t.type==="income"?1:-1)*cents(t.amount));
  }
  let streak = 0;
  while (totals.get(shiftMonth(currentMonth(),-streak-1))>0) streak++;
  $("streak").textContent = streak+(streak===1?" month":" months");
  const badges = [
    ["First step","Log a transaction",transactions.length>0],
    ["Planner","Set a monthly budget",Object.values(budgetData).some(n=>n>0)],
    ["Quiet week","Confirm 7 no-spend days",confirmed.size>=7],
    ["On a roll","Save 3 months in a row",streak>=3],
    ["Goal getter","Complete a savings goal",goals.some(g=>Number(g.saved)>=Number(g.target))],
    ["Regular","Log 25 transactions",transactions.length>=25]
  ];
  $("badge-count").textContent = badges.filter(b=>b[2]).length+" / "+badges.length;
  $("badges").innerHTML = badges.map(([title,rule,won])=>
    '<div class="badge '+(won?"won":"")+'"><b><span aria-label="'+(won?"Earned":"Locked")+'">'+(won?"✓":"○")+'</span> '+title+'</b><small>'+rule+'</small></div>').join("");
}

function renderExtras() {
  reminders();
  greet();
  insights();
  drawCalendar();
  achievements();
  const previous = $("wrap-year").value;
  const years = new Set([today().slice(0,4)]);
  for (const t of transactions) if(validDate(t.date)&&t.date<=today()) years.add(t.date.slice(0,4));
  $("wrap-year").replaceChildren(...[...years].sort().reverse().map(y=>new Option(y,y)));
  if(years.has(previous)) $("wrap-year").value = previous;
}

// Wrapped uses dated transactions up to today. Text content keeps custom labels safe.
let slides = [], page = 0;
on("wrap-open","click",()=>{
  const year = $("wrap-year").value;
  const items = transactions.filter(t=>validDate(t.date)&&t.date<=today()&&t.date.startsWith(year+"-"));
  const income = sum(byType(items,"income")), expense = sum(byType(items,"expense"));
  const top = categoryTotals(items)[0];
  const active = [...new Set(items.map(t=>t.date.slice(0,7)))].sort();
  const best = active.map(m=>{
    const rows = items.filter(t=>t.date.startsWith(m));
    return {m,net:round(sum(byType(rows,"income"))-sum(byType(rows,"expense")))};
  }).sort((a,b)=>b.net-a.net)[0];
  $("wrap-title").textContent = "Spendez Wrapped · "+year;
  slides = items.length ? [
    ["Your year in entries",String(items.length),"Transactions across "+active.length+" active "+(active.length===1?"month":"months")+". Only dated entries through today count."],
    ["Your net balance",money(round(income-expense)),money(income)+" income and "+money(expense)+" expenses."],
    ["Biggest expense category",top?top[0]:"No expenses",top?money(top[1])+" · "+Math.round(top[1]/expense*100)+"% of your spending.":"Only income was logged."],
    ["Highest net month",monthText(best.m),"Net balance of "+money(best.net)+" among months with entries."],
    ["Your savings rate",income?((income-expense)/income*100).toFixed(1)+"%":"—",income?"The share of recorded income left after expenses.":"Record income to calculate your savings rate."]
  ] : [["Your year in entries","No entries yet","Add a dated transaction for "+year+" to start your recap."]];
  page = 0;
  drawSlide();
  open("wrapped");
});
function drawSlide(){
  const [label,value,note] = slides[page];
  const area = $("wrap-story");
  area.replaceChildren();
  for(const [tag,text] of [["p",label],["strong",value],["p",note]]) {
    const el = document.createElement(tag);
    el.textContent = text;
    area.append(el);
  }
  $("back-story").disabled = page===0;
  $("page-story").textContent = (page+1)+" / "+slides.length;
  $("next-story").textContent = page===slides.length-1?"Done":"Next";
}
on("back-story","click",()=>{if(page>0){page--;drawSlide();}});
on("next-story","click",()=>{if(page===slides.length-1)close("wrapped");else{page++;drawSlide();}});
const pinKey = "spendez.privacy.v1";
let pinRecord = load(pinKey,null);
let pinMode, busy = false;
const pinDialog = $("pin-box");
const pinFields = [$("pin-current"),$("pin-new"),$("pin-repeat")];

// Use a salted PIN verifier. This protects the interface only.
async function makeVerifier(pin, salt) {
  const key = await crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name:"PBKDF2", salt:new Uint8Array(salt), iterations:600000, hash:"SHA-256"
  },key,256);
  return Array.from(new Uint8Array(bits)).join("-");
}
// A previous single-lock PIN is treated as App Lock until its owner changes it.
function privacyOn() { return pinRecord?.privacy === true; }
function appOn() { return !!pinRecord && pinRecord.app !== false; }

// Remember only an expiry time and the current lock state, never the PIN.
const refreshKey = "spendez.refresh.v1";
function lockVersion() {
  return JSON.stringify([pinRecord?.salt, pinRecord?.app, pinRecord?.privacy,
    load("spendez.lockSignal",0),load("spendez.hideSignal",0)]);
}
function forgetRefresh() {
  if(demo)return;
  try { sessionStorage.removeItem(refreshKey); } catch {}
}
function rememberRefresh() {
  try {
    sessionStorage.setItem(refreshKey, JSON.stringify({
      until:Date.now()+15*60*1000, version:lockVersion()
    }));
  } catch { notify("This browser cannot remember refreshes."); }
}
function trustedRefresh() {
  if(!pinRecord || demo || (appOn()&&idleMinutes))return false;
  try {
    const ticket=JSON.parse(sessionStorage.getItem(refreshKey));
    return performance.getEntriesByType("navigation")[0]?.type==="reload" &&
      ticket?.until>Date.now() && ticket.version===lockVersion();
  } catch { return false; }
}
function pinLabels() {
  const label = appOn() ? "Lock dashboard" : "Privacy & app lock";
  $("lock-settings").title = label;
  $("lock-settings").setAttribute("aria-label",label);
  $("shackle").setAttribute("d",pinRecord?"M8 10V7a4 4 0 0 1 8 0v3":"M8 10V7a4 4 0 0 1 8 0");
}
function showFields() {
  const edit = pinMode==="settings";
  const setup = edit && !pinRecord;
  const newPin = setup || (edit && $("replace-pin").checked);
  $("modes").hidden = !edit;
  $("replace-row").hidden = !edit || setup;
  $("pin-remove").hidden = !edit || setup;
  pinFields.forEach((field,i)=>{
    field.disabled = i===0 ? setup : !newPin;
    field.parentElement.hidden = field.disabled;
    if(field.disabled)field.value="";
  });
}
function showPin(mode) {
  pinMode=mode;
  $("pin-form").reset();
  $("pin-message").textContent="";
  $("privacy-mode").checked=privacyOn();
  $("app-mode").checked=appOn();
  $("remember-row").hidden=(appOn()&&idleMinutes>0)||mode!=="unlock" && mode!=="reveal";
  $("remember-refresh").checked=false;
  $("pin-cancel").hidden=mode==="unlock";
  pinDialog.classList.toggle("full-lock",mode==="unlock");
  const copy={
    settings:["Privacy & app lock","Use one unique 6-digit PIN for either or both modes. No PIN recovery. Browser data stays unencrypted.",pinRecord?"Save settings":"Enable protection"],
    unlock:["Spendez locked","Enter your PIN to open the dashboard."+(privacyOn()?" This also shows your amounts.":""),"Unlock"],
    reveal:["Show amounts?","Enter your PIN to reveal amounts across the dashboard.","Show amounts"],
    remove:["Remove PIN?","Enter your PIN to turn off both modes and show your amounts.","Remove PIN"]
  }[mode];
  $("pin-title").textContent=copy[0];
  $("pin-info").textContent=copy[1];
  $("pin-submit").textContent=copy[2];
  showFields();
  if(!pinDialog.open) pinDialog.showModal();
  (mode==="settings"?$("privacy-mode"):$("pin-current")).focus();
}
function lockScreen() {
  forgetRefresh();
  document.body.classList.add("pin-locked");
  document.querySelectorAll("dialog[open]").forEach(d=>d.close());
  if(sidebar.matches(":popover-open"))sidebar.hidePopover();
  hiddenAmounts=true;
  render();
  showPin("unlock");
}
function managePin() {
  if(demo)return notify("Exit the sample dashboard to set up a PIN.");
  if(!window.crypto?.subtle)return alert("Use Live Server on localhost or HTTPS for PIN setup.");
  if($("account").open)close("account");
  showPin("settings");
}
on("lock-settings","click",()=>{
  if(!appOn())return managePin();
  save("spendez.lockSignal",Date.now());
  lockScreen();
});
on("wallet-pin","click",managePin);
on("replace-pin","change",showFields);
on("pin-remove","click",()=>{if(!busy)showPin("remove");});
on("pin-cancel","click",()=>{if(!busy && pinMode!=="unlock")pinDialog.close();});
on("pin-box","cancel",e=>{if(busy||pinMode==="unlock")e.preventDefault();});
on("pin-box","close",()=>{if(!pinDialog.open)$("pin-form").reset();});

// Prevent an edit form or unmasked export from bypassing the eye button.
// After revealing amounts the user can repeat the action intentionally.
document.addEventListener("click",event=>{
  if(!hiddenAmounts || !privacyOn())return;
  const protectedAction = event.target.closest("#backup,#import,#valuation,#holdings button,#settings-export,#budget-edit,#report-export,#export-btn,[data-action],#wrap-open");
  if(!protectedAction)return;
  event.preventDefault();
  event.stopImmediatePropagation();
  showPin("reveal");
  $("pin-info").textContent="Reveal amounts first. Then select the action again.";
},true);

on("pin-form","submit",async event=>{
  event.preventDefault();
  if(busy)return;
  const mode=pinMode;
  const remember=(mode==="unlock" || mode==="reveal") && $("remember-refresh").checked;
  const [current,next,repeat]=pinFields.map(f=>f.value);
  const privacy=$("privacy-mode").checked, app=$("app-mode").checked;
  const changing=mode==="settings" && (!pinRecord || $("replace-pin").checked);
  const message=$("pin-message");
  if(mode==="settings" && !privacy && !app) {
    message.textContent=pinRecord?"Select a mode or use Remove PIN to turn both off.":"Choose at least one mode.";
    return;
  }
  if(changing && (!/^\d{6}$/.test(next)||next!==repeat)) {
    message.textContent="Enter the same six digits twice.";
    return;
  }
  busy=true;
  $("pin-submit").disabled=true;
  $("pin-form").inert=true;
  message.textContent="";
  try {
    const record=pinRecord;
    if(record && await makeVerifier(current,record.salt)!==record.hash) {
      message.textContent="Incorrect PIN. Try again.";
      pinFields[0].value="";
      return;
    }
    if(mode==="settings" || mode==="remove") {
      let updated=null;
      if(mode==="settings") {
        const salt=changing?Array.from(crypto.getRandomValues(new Uint8Array(16))):record.salt;
        const hash=changing?await makeVerifier(next,salt):record.hash;
        updated={salt,hash,privacy,app};
      }
      if(!save(pinKey,updated))return;
      pinRecord=updated;
      pinLabels();
    }
    pinDialog.close();
    lastActive=Date.now();
    document.body.classList.remove("pin-locked");
    forgetRefresh();
    if(remember)rememberRefresh();
    hiddenAmounts=false;
    save("spendly.hidden",hiddenAmounts);

    render();
    if(mode==="settings")notify("Settings saved. Use the eye to hide amounts.");
    if(mode==="remove")notify("PIN removed. Both modes are off.");
  } catch(error) {
    message.textContent="PIN unavailable. Use Live Server on localhost or HTTPS.";
  } finally {
    busy=false;
    $("pin-form").inert=false;
    $("pin-submit").disabled=false;
    if(pinDialog.open)pinFields.find(f=>!f.disabled).focus();
  }
});
window.addEventListener("storage",event=>{
  if(demo)return;
  if(event.key==="spendez.idle" || event.key==="spendez.restored" || event.key===pinKey || (appOn() && event.key==="spendez.lockSignal") ||
    (privacyOn() && event.key==="spendez.hideSignal" && !hiddenAmounts))location.reload();
});
window.addEventListener("pageshow",event=>{
  if(event.persisted && pinRecord){forgetRefresh();location.reload();}
});
// Preferences reuse the existing wallet, theme, PIN and export actions.
function syncSettings(){
  syncIdle();
  reminders();
  $("protection").textContent=[privacyOn()?"Privacy Mode":"",appOn()?"App Lock":""].filter(Boolean).join(" + ")||"Off";
  $("visibility").textContent=hiddenAmounts?"Hidden":"Visible";
  $("settings-eye").textContent=hiddenAmounts?"Show":"Hide";
}
on("edit-profile","click",()=>$("profile").click());

on("layout","change",()=>{if(($("layout").value==="small")!==document.body.classList.contains("compact"))$("collapse").click();});
on("settings-pin","click",managePin);
on("settings-eye","click",()=>$("privacy").click());
on("settings-export","click",()=>$("export-btn").click());

// Icons are inline SVG, so the dashboard also works without an icon service.
function categoryIcon(category){
  const paths={
    food:"M3 3v6q0 3 4 3t4-3V3M7 3v18M20 21V3q-5 2-5 11h5",
    travel:"M4 17V6q0-3 8-3t8 3v11H4zM4 11h16M7 17l-2 4m12-4 2 4M8 14h1m6 0h1",
    shopping:"M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4",
    education:"M2 8l10-5 10 5-10 5zM6 10v7q6 4 12 0v-7M22 8v8",
    salary:"M3 7h18v13H3zM8 7V4h8v3M3 12q9 3 18 0M12 12v3",
    "pocket money":"M3 7h17v13H3zM3 7l13-4v4M21 12h-7v4h7z",
    subscriptions:"M20 10A8 8 0 0 0 5 7L3 10m0-6v6h6M4 14a8 8 0 0 0 15 3l2-3m0 6v-6h-6",
    health:"M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6zM8 12h8m-4-4v8",
    investment:"M3 18l7-7 4 4 7-9M15 6h6v6"
  };
  const key=String(category).trim().toLowerCase();
  const path=Object.hasOwn(paths,key)?paths[key]:"M3 4h9l9 9-8 8-10-10zM8 8h.1";
  return '<svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
}

// A valuation belongs to one existing expense. Updating it never adds a transaction.
function isInvestment(t){
  return t.type==="expense" && String(t.category).trim().toLowerCase()==="investment";
}
function markedValue(t){
  return Number.isFinite(t.valuation?.amount) ? t.valuation.amount : t.amount;
}
function renderInvestments(){
  const rows=sorted(transactions.filter(isInvestment));
  const cost=sum(rows);
  const value=rows.reduce((total,t)=>total+cents(markedValue(t)),0)/100;
  const change=round(value-cost);
  const count=rows.filter(t=>t.valuation).length;
  const rate=cost && !hiddenAmounts ? " ("+(100*change/cost).toFixed(1)+"%)":"";
  $("portfolio-totals").innerHTML=[
    ["Invested",money(cost)],["Current value",money(value)],["Gain / loss",money(change)+rate]
  ].map(([label,total])=>'<div><p class="muted">'+label+'</p><strong>'+total+'</strong></div>').join("");
  $("valuation-note").textContent=rows.length ? count+" of "+rows.length+" valued manually. Other entries use original cost. No live prices." : "Add your first investment to start tracking its value.";
  $("holdings").innerHTML=rows.map(t=>`
    <div class="holding">
      <div><b>${esc(t.description)}</b><p class="muted">${formatDate(t.date)}</p></div>
      <div><small>Cost</small><b>${money(t.amount)}</b></div>
      <div><small>${t.valuation?"Updated "+formatDate(t.valuation.date):"At cost"}</small><b>${money(markedValue(t))}</b></div>
      <button class="secondary small" data-value-id="${esc(t.id)}">Update value</button>
    </div>`).join("");
}
let selectedHolding=null;
on("invest-add","click",()=>{
  showTransaction();
  $("transaction-title").textContent="Add investment";
  $("category").value="Investment";
});
on("holdings","click",event=>{
  const button=event.target.closest("[data-value-id]");
  if(!button)return;
  const item=transactions.find(t=>t.id===button.dataset.valueId && isInvestment(t));
  if(!item)return;
  selectedHolding=item.id;
  $("value-name").textContent=item.description+" · "+formatDate(item.date);
  $("valuation").value=markedValue(item);
  $("value-reset").hidden=!item.valuation;
  open("value-box");
});
function setValue(amount){
  const updated=transactions.map(item=>{
    if(item.id!==selectedHolding)return item;
    const copy={...item};
    if(amount===null)delete copy.valuation;
    else copy.valuation={amount:round(amount),date:today()};
    return copy;
  });
  if(storeTransactions(updated)){close("value-box");notify("Portfolio updated.");}
}
handleForm("value-form",()=>setValue(Number($("valuation").value)));
on("value-reset","click",()=>setValue(null));

// V7.1 — local settings and live appearance preview
function cancelPreview(){
  draft={...look};
  applyTheme();
}
function settingsPage(index){
  cancelPreview();
  document.querySelectorAll("[data-pref]").forEach(b=>{
    const selected=b.dataset.pref===String(index);
    $(b.getAttribute("aria-controls")).hidden=!selected;
    b.setAttribute("aria-pressed",String(selected));
  });
}
document.querySelectorAll("[data-pref]").forEach(b=>b.onclick=()=>settingsPage(b.dataset.pref));
for(const [name,color] of Object.entries(accents)){
  const swatch=document.createElement("button");
  swatch.dataset.swatch=name;
  swatch.title=name;
  swatch.setAttribute("aria-label",name);
  swatch.style.background=color||"var(--text)";
  swatch.onclick=()=>{draft.accent=name;applyTheme();};
  $("swatches").append(swatch);
}
on("appearance","change",()=>{draft.theme=$("appearance").value;applyTheme();});
on("glass","input",()=>{draft.glass=Number($("glass").value);applyTheme();});
on("reset-look","click",()=>{draft={theme:"system",accent:"Neutral",glass:50};applyTheme();});
on("cancel-look","click",cancelPreview);
on("apply-look","click",()=>{commitLook();if(JSON.stringify(look)===JSON.stringify(draft))notify("Appearance saved.");});
settingsPage(0);

// Keep only a compact square JPEG. The original photo stays on the device.
function drawPhoto(){
  const initials=userName.trim().split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase();
  for(const host of [$("profile"),$("picture")]){
    host.textContent=initials;
    if(photo){
      const img=new Image();
      img.alt="";
      img.src=photo;
      host.replaceChildren(img);
    }
  }
  $("delete-photo").hidden=!photo;
}
function setPhoto(value){
  if(save("spendez.photo",value)){photo=value;drawPhoto();}
}
on("upload","click",()=>$("photo-file").click());
on("delete-photo","click",()=>setPhoto(""));
on("photo-file","change",async event=>{
  const file=event.target.files[0];
  event.target.value="";
  if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5242880)return notify("Choose a JPG, PNG or WebP up to 5 MB.");
  try{
    const image=await createImageBitmap(file);
    const edge=Math.min(image.width,image.height);
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=224;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#ededeb";ctx.fillRect(0,0,224,224);
    ctx.drawImage(image,(image.width-edge)/2,(image.height-edge)/2,edge,edge,0,0,224,224);
    image.close();
    setPhoto(canvas.toDataURL("image/jpeg",0.86));
  }catch{notify("Could not read this picture.");}
});

// Categories are labels. Historical records keep their original labels.
function refreshOptions(){
  $("category").replaceChildren(...[...defaultCategories,...categories].map(c=>new Option(c,c)));
}
function drawCategories(){
  refreshOptions();
  $("included").innerHTML=defaultCategories.map(c=>'<span class="tag">'+esc(c)+'</span>').join("");
  $("custom-list").innerHTML=categories.map((c,i)=>'<div class="pref"><b>'+esc(c)+'</b><button class="secondary small" data-remove="'+i+'">Remove</button></div>').join("")||'<p class="muted">No custom categories yet.</p>';
}
function changeCategories(list){
  if(!save("spendez.categories",list))return;
  categories=list;
  drawCategories();
  $("custom-name").value="";
}
handleForm("category-form",()=>{
  const label=$("custom-name").value.trim().replace(/\s+/g," ");
  if(!label)return notify("Enter a category name.");
  if([...defaultCategories,...categories].some(c=>c.toLowerCase()===label.toLowerCase()))return notify("That category already exists.");
  changeCategories([...categories,label]);
});
on("custom-list","click",event=>{
  const button=event.target.closest("[data-remove]");
  if(button)changeCategories(categories.filter((_,i)=>i!==Number(button.dataset.remove)));
});
drawCategories();

// An inactivity deadline also applies when a background tab becomes visible.
function syncIdle(){
  $("idle").disabled=!appOn();
  $("idle").value=appOn()?String(idleMinutes):"0";
  $("lock-now").hidden=!appOn();
  $("idle-note").textContent=appOn()?"Requires your PIN when the timer expires.":"Enable App Lock in Manage first.";
}
on("idle","change",()=>{
  const minutes=Number($("idle").value);
  if(appOn()&&save("spendez.idle",minutes)){
    idleMinutes=minutes;
    lastActive=Date.now();
    forgetRefresh();
  }
  syncIdle();
});
on("lock-now","click",()=>$("lock-settings").click());
function checkIdle(){
  if(!appOn()||!idleMinutes||busy||document.body.classList.contains("pin-locked"))return;
  if(Date.now()-lastActive>=idleMinutes*60000)lockScreen();
}
function activity71(){
  checkIdle();
  lastActive=Date.now();
}
for(const event of ["pointerdown","keydown","wheel","touchstart","pointermove"]){
  document.addEventListener(event,activity71,{passive:true,capture:true});
}
document.addEventListener("visibilitychange",checkIdle);
window.addEventListener("focus",checkIdle);
setInterval(checkIdle,1000);

// These reminders are local, with no push service or external permission.
const alertTypes={
  budget:["Budget alert","When spending reaches 80% of your monthly limit"],
  subs:["Upcoming subscriptions","Due in the next 7 days or overdue"],
  goal:["Savings goals","While a savings goal is unfinished"],
  daily:["Daily check-in","When no entry or no-spend mark is logged today"],
  report:["Monthly report","During the first 7 days of each month"]
};
function reminders(){
  const notes=[];
  const m=currentMonth(),limit=Number(budgetData[m]||0);
  const end=parseDate(today());end.setDate(end.getDate()+7);
  const due=subscriptions.filter(sub=>sub.date<=localDate(end)).length;
  const pending=goals.filter(g=>Number(g.saved)<Number(g.target)).length;
  if(alerts.includes("budget")&&limit>0&&sum(byType(monthItems(m),"expense"))>=limit*.8)notes.push(["planning","You’ve used at least 80% of your budget."]);
  if(alerts.includes("subs")&&due)notes.push(["subscriptions",due+" subscription"+(due===1?" is":"s are")+" due soon or overdue."]);
  if(alerts.includes("goal")&&pending)notes.push(["planning","Check progress on your savings goals."]);
  if(alerts.includes("daily")&&!confirmed.has(today())&&!transactions.some(t=>t.date===today()))notes.push(["habits","Log today’s spending or confirm a no-spend day."]);
  if(alerts.includes("report")&&new Date().getDate()<=7&&monthItems(shiftMonth(m,-1)).length)notes.push(["reports","Last month’s report is ready."]);
  const links=notes.map(([hash,label])=>'<a href="#'+hash+'">'+label+' ↗</a>').join("");
  $("reminders").hidden=!notes.length;
  $("reminders").innerHTML='<b>Reminders</b>'+links;
  $("notice-preview").innerHTML=links||'<p class="muted">No reminders right now.</p>';
}
for(const [id,[title,info]] of Object.entries(alertTypes)){
  const row=document.createElement("label");
  row.className="pref";
  row.innerHTML='<span><b>'+title+'</b><small>'+info+'</small></span>';
  const box=document.createElement("input");
  box.type="checkbox";box.checked=alerts.includes(id);
  box.onchange=()=>{
    const next=box.checked?[...alerts,id]:alerts.filter(key=>key!==id);
    if(save("spendez.alerts",next)){alerts=next;reminders();}
    else box.checked=!box.checked;
  };
  row.append(box);$("switches").append(row);
}
let lastDay=today();
setInterval(()=>{
  if(today()!==lastDay){
    lastDay=today();calendarMonth=currentMonth();render();
  }else{greet();reminders();}
},60000);

// Backups use a fixed allowlist. The PIN, session and device lock are never imported.
function backupData(){
  return {transactions,budgets:budgetData,goals,subscriptions,days:[...confirmed],name:userName,
    compact:document.body.classList.contains("compact"),look,photo,categories,alerts};
}
function validateData(d){
  function check(ok){if(!ok)throw new Error("Invalid Spendez backup");}
  const text=(v,n)=>typeof v==="string"&&v.trim().length>0&&v.length<=n;
  const nonnegative=v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER/100;
  const unique=items=>new Set(items).size===items.length;
  check(d && typeof d==="object" && text(d.name,40)&&typeof d.compact==="boolean");
  check(["light","dark","system"].includes(d.look?.theme)&&typeof d.look.accent==="string"&&Object.hasOwn(accents,d.look.accent));
  check(Number.isInteger(d.look.glass)&&d.look.glass>=0&&d.look.glass<=75);
  check(typeof d.photo==="string"&&d.photo.length<300000&&(!d.photo||/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+=*$/.test(d.photo)));
  for(const list of [d.transactions,d.goals,d.subscriptions,d.days,d.alerts,d.categories])check(Array.isArray(list));
  check(d.days.every(day=>validDate(day)&&day<=today())&&unique(d.days));
  check(d.categories.every(c=>text(c,32))&&unique([...defaultCategories,...d.categories].map(c=>c.toLowerCase())));
  check(d.alerts.every(k=>typeof k==="string"&&Object.hasOwn(alertTypes,k))&&unique(d.alerts));
  check(d.budgets&&typeof d.budgets==="object"&&!Array.isArray(d.budgets));
  for(const [m,n] of Object.entries(d.budgets))check(validDate(m+"-01")&&nonnegative(n));
  for(const list of [d.transactions,d.goals,d.subscriptions]){
    check(list.every(item=>item&&text(item.id,150))&&unique(list.map(item=>item.id)));
  }
  for(const t of d.transactions){
    check(text(t.description,150)&&isAmount(t.amount)&&["income","expense"].includes(t.type));
    check(t.category==null||text(t.category,100));
    check(t.date==null||t.date===""||validDate(t.date));
    if(t.valuation!=null)check(isInvestment(t)&&nonnegative(t.valuation.amount)&&validDate(t.valuation.date));
  }
  for(const g of d.goals)check(text(g.name,100)&&isAmount(g.target)&&nonnegative(g.saved));
  for(const s of d.subscriptions){
    check(text(s.name,100)&&isAmount(s.price)&&validDate(s.date)&&["weekly","monthly","yearly"].includes(s.cycle));
    if(s.anchor!=null)check(Number.isInteger(s.anchor)&&s.anchor>=1&&s.anchor<=31);
  }
  return d;
}
function backupKeys(d){
  return {transactions:d.transactions,"spendly.budgets":d.budgets,"spendly.goals":d.goals,
    "spendly.subscriptions":d.subscriptions,"spendly.days":d.days,"spendly.name":d.name,
    "spendly.compact":d.compact,"spendly.theme":d.look.theme,"spendez.look":d.look,
    "spendez.photo":d.photo,"spendez.categories":d.categories,"spendez.alerts":d.alerts};
}
function writeBackup(d,storage){
  const entries=Object.entries(backupKeys(validateData(d))).map(([k,v])=>[k,JSON.stringify(v)]);
  const original=entries.map(([key])=>[key,storage.getItem(key)]);
  try{
    for(const [key,value] of entries)storage.setItem(key,value);
  }catch(error){
    // Free space before restoring the previous values after a quota error.
    for(const [key] of original)storage.removeItem(key);
    for(const [key,value] of original)if(value!==null)storage.setItem(key,value);
    throw error;
  }
}
let pendingRestore=null;
on("backup","click",()=>{
  if(demo)return notify("Exit demo to back up your own records.");
  const payload={app:"Spendez",schema:1,created:new Date().toISOString(),data:backupData()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload)],{type:"application/json"}));
  const link=document.createElement("a");
  link.href=url;link.download="Spendez-"+today()+".json";link.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
});
on("import","click",()=>{
  if(demo)return notify("Exit demo to restore a backup.");
  $("restore-file").click();
});
on("restore-file","change",async event=>{
  const file=event.target.files[0];
  event.target.value="";
  if(!file)return;
  pendingRestore=null;
  try{
    if(file.size>12*1024*1024)throw new Error();
    const payload=JSON.parse(await file.text());
    if(payload.app!=="Spendez"||payload.schema!==1)throw new Error();
    const d=validateData(payload.data);
    if(document.body.classList.contains("pin-locked"))return;
    pendingRestore=d;
    $("data-message").textContent="";
    $("restore-summary").textContent=d.name+" · "+d.transactions.length+" transactions · "+d.goals.length+" goals · "+d.subscriptions.length+" subscriptions";
    open("restore-dialog");
  }catch{
    $("data-message").textContent="Choose a valid Spendez JSON backup up to 12 MB. No records were changed.";
  }
});
on("restore-dialog","close",()=>{pendingRestore=null;});
on("restore-confirm","click",()=>{
  if(!pendingRestore||demo)return;
  try{writeBackup(pendingRestore,localStorage);}
  catch{
    close("restore-dialog");
    $("data-message").textContent="Restore failed. Check available browser storage.";
    return;
  }
  forgetRefresh();
  save("spendez.restored",Date.now());
  location.reload();
});

selectNav();
pinLabels();
clearConflicts();
if(trustedRefresh()){
  hiddenAmounts=false;
  render();
}else{
  forgetRefresh();
  if(privacyOn())hiddenAmounts=true;
  if(appOn())lockScreen();
  else render();
}

// First visit is optional. Returning visitors keep their saved local profile.
handleForm("intro-form",()=>{
  const chosen=$("intro-name").value.trim() || "Guest";
  if(!save("spendly.name",chosen))return;
  userName=chosen;
  greet();
  close("first-visit");
});
if(!demo && !savedName && !pinRecord && !transactions.length && !goals.length && !subscriptions.length){
  open("first-visit");
}
