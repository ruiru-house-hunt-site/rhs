import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,getDoc,addDoc,updateDoc,deleteDoc,query,where,onSnapshot,serverTimestamp,arrayUnion,arrayRemove} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getStorage,ref,uploadBytes,getDownloadURL} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import {firebaseConfig,supportWhatsApp} from "./firebase-config.js";
const app=initializeApp(firebaseConfig),A=getAuth(app),D=getFirestore(app),S=getStorage(app);
const AREAS=["Ruiru","Mwihoko","Mumbi","Githurai 45","Kahawa Sukari","Ruai"];
const TYPES={bedsitter:"Bedsitter / single room",one_bedroom:"One bedroom",two_bedroom:"Two bedrooms",three_bedroom:"Three bedrooms",shop:"Rental shop"};
let user=null,prof=null,view="browse",sub="",mode="login",pub=[],mine=[],enqs=[],users=[],reps=[],un=[],F={a:"",t:"",m:""};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"KSh "+Number(n||0).toLocaleString("en-KE");
const toast=t=>{const e=$("#toast");e.textContent=t;e.className="glass show";setTimeout(()=>e.className="glass",3500)};
const opt=(o,all)=>(all?`<option value="">${all}</option>`:"")+Object.entries(o).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join("");
const aopt=all=>(all?`<option value="">${all}</option>`:"")+AREAS.map(a=>`<option>${a}</option>`).join("");
const btn=(a,id,t,c="")=>`<button class="btn ${c}" data-act="${a}" data-id="${esc(id)}">${t}</button>`;
const wa=(p,t)=>`https://wa.me/${String(p||"").replace(/\D/g,"").replace(/^0/,"254")}?text=${encodeURIComponent(t)}`;
const val=id=>$("#"+id)?.value.trim();

onAuthStateChanged(A,async u=>{
  user=u;
  if(!u){prof=null;un.forEach(f=>f());un=[];mine=[];enqs=[];users=[];reps=[];if(view==="panel")view="browse";return render()}
  const s=await getDoc(doc(D,"users",u.uid));
  if(s.exists())prof={id:u.uid,...s.data()};
  if(prof?.active===false){toast("This account is suspended. Contact support.");return signOut(A)}
  if(prof){listen();if(view==="auth"){view="panel";sub=""}}
  render();
});
onSnapshot(query(collection(D,"listings"),where("status","==","approved")),s=>{pub=s.docs.map(d=>({id:d.id,...d.data()}));if(view==="browse")results()},e=>toast("Could not load listings: "+e.code));

function listen(){
  un.forEach(f=>f());un=[];
  const L=(q,f)=>un.push(onSnapshot(q,s=>{f(s.docs.map(d=>({id:d.id,...d.data()})));if(view==="panel"&&sub!=="add")render()},e=>console.error(e)));
  const C=n=>collection(D,n),r=prof.role,me=user.uid;
  if(r==="admin"){L(C("listings"),x=>mine=x);L(C("enquiries"),x=>enqs=x);L(C("users"),x=>users=x);L(C("reports"),x=>reps=x)}
  else if(r==="tenant")L(query(C("enquiries"),where("tenantId","==",me)),x=>enqs=x);
  else{L(query(C("listings"),where("landlordId","==",me)),x=>mine=x);L(query(C("enquiries"),where("landlordId","==",me)),x=>enqs=x)}
}
function nav(){
  const b=(a,id,t)=>`<button class="pill ${view===id?"on":""}" data-act="go" data-id="${id}">${t}</button>`;
  $("#nav").innerHTML=b("go","browse","Find a house")+b("go","safe","Safety tips")+(user&&prof?b("go","panel",{admin:"Admin panel",tenant:"My account"}[prof.role]||"Landlord panel")+btn("out","","Log out"):b("go","auth","Log in / Sign up"));
}
const card=(p,extra)=>`<article class="card glass">${p.images?.[0]?`<img loading="lazy" src="${esc(p.images[0])}" alt="${esc(p.title)}">`:`<div class="ph">🏠</div>`}<div class="cb"><h3>${esc(p.title)}</h3><div class="rent">${money(p.rent)}<small>/month</small></div>
<div><span class="tag">${esc(p.area)}</span><span class="tag">${esc(TYPES[p.type]||p.type)}</span>${p.verified?'<span class="tag ok">Verified</span>':""}${p.featured?'<span class="tag ft">Featured</span>':""}${p.water?'<span class="tag">Water</span>':""}${p.parking?'<span class="tag">Parking</span>':""}${p.availability==="occupied"?'<span class="tag">Occupied</span>':""}</div>
<p>${esc(p.desc)}</p>${extra||""}</div></article>`;
const extra=()=>`<section class="band steps"><h2>How it works</h2><div class="sg"><div class="glass"><b>1. Search</b><span>Pick your area, house type and budget across Ruiru, Mwihoko, Mumbi, Githurai 45, Kahawa Sukari and Ruai.</span></div><div class="glass"><b>2. Connect</b><span>WhatsApp the landlord or request a viewing straight from the listing.</span></div><div class="glass"><b>3. View, then pay</b><span>Visit the house in person and pay only when you are satisfied. We never collect rent or deposits.</span></div></div></section>
<section class="band cta"><h2>Own a house or shop to let?</h2><p>List it free and reach tenants searching across Ruiru, Mwihoko, Mumbi, Githurai 45, Kahawa Sukari and Ruai.</p>${btn("go",user&&prof?"panel":"auth","List your property","d")}</section>
`;
const MAS=`<svg class="mas" viewBox="0 0 230 262" width="230" role="img" aria-label="Friendly house mascot holding a phone"><ellipse cx="110" cy="252" rx="72" ry="9" fill="#000" opacity=".25"/><rect x="62" y="215" width="30" height="28" rx="8" fill="#0b2a6f"/><rect x="128" y="215" width="30" height="28" rx="8" fill="#0b2a6f"/><ellipse cx="77" cy="245" rx="20" ry="8" fill="#ffb400"/><ellipse cx="143" cy="245" rx="20" ry="8" fill="#ffb400"/><rect x="48" y="96" width="124" height="126" rx="30" fill="#fff4de" stroke="#0b2a6f" stroke-width="5"/><path d="M30 104 110 28l80 76z" fill="#0b2a6f"/><rect x="146" y="36" width="16" height="36" rx="4" fill="#0b2a6f"/><rect x="98" y="62" width="24" height="24" rx="4" fill="#ffb400"/><path d="M110 62v24M98 74h24" stroke="#0b2a6f" stroke-width="3"/><circle cx="86" cy="140" r="17" fill="#fff" stroke="#0b2a6f" stroke-width="5"/><circle cx="134" cy="140" r="17" fill="#fff" stroke="#0b2a6f" stroke-width="5"/><circle cx="89" cy="142" r="8" fill="#0b2a6f"/><circle cx="131" cy="142" r="8" fill="#0b2a6f"/><circle cx="92" cy="139" r="2.5" fill="#fff"/><circle cx="134" cy="139" r="2.5" fill="#fff"/><ellipse cx="66" cy="166" rx="10" ry="6" fill="#ffb3a7" opacity=".7"/><ellipse cx="154" cy="166" rx="10" ry="6" fill="#ffb3a7" opacity=".7"/><path d="M94 170q16 16 32 0z" fill="#0b2a6f"/><path d="M92 222v-28q0-18 18-18t18 18v28z" fill="#ffb400"/><circle cx="121" cy="204" r="3" fill="#0b2a6f"/><path d="M48 160q-26 10-22 38" stroke="#0b2a6f" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="26" cy="200" r="9" fill="#fff" stroke="#0b2a6f" stroke-width="4"/><g class="wave"><path d="M172 150q30-14 30-50" stroke="#0b2a6f" stroke-width="9" fill="none" stroke-linecap="round"/><g transform="rotate(14 198 78)"><rect x="180" y="26" width="40" height="70" rx="9" fill="#0b2a6f"/><rect x="185" y="33" width="30" height="54" rx="5" fill="#22c55e"/><path d="M192 60l7 8 12-16" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></g></svg>`;
const CH=[["","🏘️","All"],["bedsitter","🛏️","Bedsitter"],["one_bedroom","🚪","1 bedroom"],["two_bedroom","🏠","2 bedrooms"],["three_bedroom","🏡","3 bedrooms"],["shop","🏪","Shops"]];
const AE={"Ruiru":"🌆","Mwihoko":"🏘️","Mumbi":"🌳","Githurai 45":"🚌","Kahawa Sukari":"🏙️","Ruai":"🌾"};
const count=(k,to)=>{const e=document.querySelector(`[data-cn="${k}"]`);if(!e)return;const from=+e.textContent||0,t0=performance.now();const step=t=>{const x=Math.min(1,(t-t0)/900);e.textContent=Math.round(from+(to-from)*x);if(x<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
function sync(){
  document.querySelectorAll(".chip").forEach(c=>c.classList.toggle("on",c.dataset.id===F.t));
  document.querySelectorAll("[data-ac]").forEach(e=>{const n=pub.filter(p=>p.area===e.dataset.ac&&p.availability!=="occupied").length;e.textContent=n+(n===1?" home":" homes")});
  count("live",pub.filter(p=>p.availability!=="occupied").length);count("ver",pub.filter(p=>p.verified).length);
}
function browse(){
  $("#app").innerHTML=`<section class="hero2"><div><span class="badge">📍 Ruiru · Mwihoko · Mumbi · Githurai 45 · Kahawa Sukari · Ruai</span><h1>Find your next home in Ruiru and nearby.</h1><p>Bedsitters, 1–3 bedroom houses and shops from landlords you can WhatsApp today. No more walking door to door.</p>
  <div class="sbar"><select id="fa">${aopt("All areas")}</select><select id="ft">${opt(TYPES,"All property types")}</select><input id="fm" type="number" min="0" placeholder="Max rent (KSh)"><button class="go" data-act="scroll">Search homes</button></div>
  <div class="trust"><span>✔ Verified listings</span><span>✔ Free to list</span><span>✔ Pay only after viewing</span></div></div>${MAS}</section>
  <div class="chips">${CH.map(c=>`<button class="chip" data-act="cat" data-id="${c[0]}">${c[1]} ${c[2]}</button>`).join("")}</div>
  <h2 class="sec">Latest homes</h2><div id="res" class="grid"></div>
  <h2 class="sec">Explore by area</h2><div class="areas">${AREAS.map(a=>`<button class="tile" data-act="area" data-id="${a}"><b>${a}</b><span data-ac="${a}">0 homes</span><i>${AE[a]}</i></button>`).join("")}</div>
  <div class="sst"><div><b data-cn="live">0</b>live homes</div><div><b>6</b>areas covered</div><div><b data-cn="ver">0</b>verified listings</div><div><b>Free</b>to list and browse</div></div>${extra()}`;
  $("#fa").value=F.a;$("#ft").value=F.t;$("#fm").value=F.m;
  ["fa","ft","fm"].forEach(i=>$("#"+i).oninput=()=>{F={a:$("#fa").value,t:$("#ft").value,m:$("#fm").value};results()});results();
}
function results(){
  const r=$("#res");if(!r)return;sync();
  const l=pub.filter(p=>p.availability!=="occupied"&&(!F.a||p.area===F.a)&&(!F.t||p.type===F.t)&&(!F.m||p.rent<=+F.m)).sort((a,b)=>!!b.featured-!!a.featured);
  r.innerHTML=l.length?l.map(p=>card(p,`<div class="ac">${p.phone?`<a class="btn w" target="_blank" rel="noopener" href="${wa(p.phone,`Hello, I am interested in "${p.title}" (${p.ref}) on Ruiru House Hunt.`)}">WhatsApp</a>`:""}${btn("enq",p.id,"Request viewing","p")}${btn("save",p.id,prof?.saved?.includes(p.id)?"Saved ✓":"Save")}${btn("report",p.id,"🚩 Report")}</div>`)).join(""):`<p class="mut">No houses match yet. Try another area or budget.</p>`;
}
function auth(){
  const reg=mode==="register";
  $("#app").innerHTML=`<section class="form glass"><h2>${reg?"Create your account":"Welcome back"}</h2>
  ${reg?`<input id="fn" placeholder="Full name"><input id="ph" placeholder="Phone (07XX XXX XXX)"><select id="rl"><option value="tenant">I am looking for a house or shop</option><option value="landlord">I am a landlord</option><option value="agent">I am a property agent</option></select>`:""}
  <input id="em" type="email" placeholder="Email"><input id="pw" type="password" placeholder="Password (6+ characters)">
  ${btn(reg?"reg":"login","",reg?"Create account":"Log in","p")}${btn("mode","",reg?"I already have an account":"Create a new account")}${reg?"":btn("reset","","Forgot password")}</section>`;
}
function safe(){$("#app").innerHTML=`<section class="form wide glass"><h2>Rental safety tips</h2><ul><li>Never pay a deposit or rent before you have seen the house and met the landlord or caretaker.</li><li>Confirm that the person showing the house owns it or has written authority.</li><li>Ruiru House Hunt never collects rent or deposits. Report anyone who claims otherwise.</li><li>Compare listing photos with the real house, and ask for a written tenancy agreement and receipts.</li><li>Verified means we phoned the landlord or agent and checked the property.</li></ul></section>`}
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],PAL=["#1d4ed8","#ff9f1c","#16a34a","#8b5cf6","#0ea5e9"];
const when=e=>e.createdAt?.toDate?.()||new Date();
const ago=d=>{const m=(Date.now()-d)/6e4;return m<60?Math.max(1,Math.round(m))+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
const bars=a=>{const mx=Math.max(1,...a.map(x=>x.v));return `<div class="bars">${a.map(x=>`<div class="bar"><small>${esc(x.t??x.v)}</small><i class="${x.v===mx&&mx>0?"hi":""}" style="height:${Math.max(6,Math.round(x.v/mx*140))}px"></i><span>${esc(x.l)}</span></div>`).join("")}</div>`};
const donut=a=>{const t=a.reduce((s,x)=>s+x.v,0);if(!t)return '<p class="mut">No data yet.</p>';let c=0;const g=a.map((x,i)=>{const s=c;c+=x.v/t*100;return `${PAL[i%5]} ${s}% ${c}%`}).join(",");return `<div class="dn"><div class="ring" style="background:conic-gradient(${g})"><b>${t}</b></div><ul>${a.map((x,i)=>`<li><i style="background:${PAL[i%5]}"></i>${esc(x.l)} <b>${x.v}</b></li>`).join("")}</ul></div>`};
const last6=()=>{const n=new Date();return [...Array(6)].map((_,i)=>{const d=new Date(n.getFullYear(),n.getMonth()-5+i,1);return {l:MON[d.getMonth()],v:enqs.filter(e=>{const w=when(e);return w.getMonth()===d.getMonth()&&w.getFullYear()===d.getFullYear()}).length}})};
const avgRent=p=>{const l=pub.filter(x=>x.area===p.area&&x.type===p.type&&x.rent);return l.length>1?Math.round(l.reduce((s,x)=>s+x.rent,0)/l.length):0};
function panel(){
  const r=prof.role,ad=r==="admin",te=r==="tenant";
  const T={tenant:[["home","Dashboard","🏠"],["saved","Saved houses","💜"],["enq","My enquiries","💬"]],landlord:[["home","Dashboard","📊"],["mine","My listings","🏘️"],["add","Add listing","➕"],["enq","Messages","💬"]],admin:[["home","Dashboard","📊"],["pending","Approvals","✅"],["all","Listings","🏘️"],["users","Users","👥"],["enq","Enquiries","💬"],["rep","Reports","🚩"]]};T.agent=T.landlord;
  if(!T[r].some(t=>t[0]===sub))sub="home";
  const newE=enqs.filter(e=>e.status==="new").length,pend=mine.filter(p=>p.status==="pending").length,live=mine.filter(p=>p.status==="approved").length,openR=reps.filter(x=>x.status==="open").length;
  const sc=(c,t,v,n,i)=>`<div class="pst ${c}"><span>${i}</span><small>${t}</small><b>${v}</b><em>${n}</em></div>`;
  const stats=ad?sc("c1","Pending approvals",pend,"need review","📝")+sc("c2","Live listings",live,"visible to tenants","🏘️")+sc("c3","Users",users.length,"registered","👥")+sc("c4","Open reports",openR,"to resolve","🚩")
    :te?sc("c1","Enquiries sent",enqs.length,"viewing requests","💬")+sc("c3","Saved houses",prof.saved?.length||0,"in your wishlist","💜")
    :sc("c1","Active listings",live,"live now","🏘️")+sc("c2","Pending approvals",pend,"awaiting admin","⏳")+sc("c3","New enquiries",newE,"to answer","💬")+sc("c4","Total enquiries",enqs.length,"all time","📈");
  const rw=(l,a)=>`<div class="rw glass"><div>${l}</div><div class="ac">${a}</div></div>`,grid=a=>`<div class="grid">${a||'<p class="mut">Nothing here yet.</p>'}</div>`;
  const own=p=>card(p,`<div class="mut">${esc(p.status)} · ${esc(p.availability)} · ${esc(p.ref)}</div><div class="ac">${btn("occ",p.id,p.availability==="occupied"?"Mark available":"Mark occupied")}${btn("del",p.id,"Delete","d")}</div>`);
  const adm=p=>card(p,`<div class="mut">${esc(p.landlordName)} · ${esc(p.phone)} · ${esc(p.status)}</div><div class="ac">${p.status!=="approved"?btn("apr",p.id,"Approve + verify","p"):btn("ft",p.id,p.featured?"Unfeature":"Feature")}${p.status==="pending"?btn("rej",p.id,"Reject"):""}${btn("del",p.id,"Delete","d")}</div>`);
  const enq=e=>rw(`<b>${esc(e.propertyTitle)}</b><br>${esc(te?"Status: "+e.status:e.tenantName+" · "+e.tenantPhone)}<br><span class="mut">${esc(e.message)}</span>`,te?"":(e.status==="new"?btn("seen",e.id,"Mark contacted","p"):'<span class="tag ok">Contacted</span>'));
  const usr=u=>rw(`<b>${esc(u.fullName)}</b> · ${esc(u.role)}<br><span class="mut">${esc(u.email)} · ${esc(u.phone)}</span>`,u.role==="admin"?"":(u.verified?'<span class="tag ok">Verified</span>':btn("ver",u.id,"Verify","p"))+btn("sus",u.id,u.active===false?"Reactivate":"Suspend","d"));
  const rep=x=>rw(`<b>${esc(x.propertyTitle)}</b><br><span class="mut">${esc(x.reason)}</span>`,x.status==="open"?btn("hide",x.propertyId,"Suspend listing","d")+btn("res",x.id,"Resolve","p"):'<span class="tag ok">Resolved</span>');
  const recent=[...enqs].sort((a,b)=>when(b)-when(a)).slice(0,4).map(e=>`<div class="msg"><span class="av">${esc((e.tenantName||"?")[0])}</span><div><b>${esc(e.tenantName)}</b> · ${esc(e.propertyTitle)}<br><span class="mut">${esc(e.message)}</span></div><small>${ago(when(e))}</small></div>`).join("")||'<p class="mut">No messages yet.</p>';
  const top=mine.filter(p=>p.status==="approved").map(p=>({p,n:enqs.filter(e=>e.propertyId===p.id).length})).sort((a,b)=>b.n-a.n).slice(0,3).map(({p,n})=>{const av=avgRent(p);return card(p,`<div class="mut">💬 ${n} enquiries${av?` · area average ${money(av)}`:""}</div>`)}).join("");
  const side2=ad?`<div class="glass box2"><h3>Needs attention</h3><p>${pend} listings awaiting approval</p><p>${openR} open reports</p>${btn("sub","pending","Review approvals","p")}</div>`:`<div class="promo"><b>Boost your listing</b><p>Featured listings appear first in search results.</p>${btn("boost","","Ask for featured placement")}</div>`;
  const home=()=>te?`<div class="glass box2" style="margin-top:14px"><h3>Find your next home</h3><p class="mut">Browse houses, save favourites and request viewings. Track replies under My enquiries.</p>${btn("go","browse","Browse houses","p")}</div>`
    :`<div class="two"><div class="glass box2"><h3>${ad?"Average rent by area (KSh thousands)":"Enquiries, last 6 months"}</h3>${bars(ad?AREAS.map(a=>{const l=mine.filter(p=>p.status==="approved"&&p.area===a),k=l.length?Math.round(l.reduce((s,p)=>s+p.rent,0)/l.length/1000):0;return {l:a.split(" ")[0],v:k,t:k+"k"}}):last6())}</div><div class="glass box2"><h3>Listings by type</h3>${donut(Object.entries(TYPES).map(([k,v])=>({l:v,v:mine.filter(p=>p.type===k).length})).filter(x=>x.v))}</div></div><div class="two"><div class="glass box2"><h3>Recent messages</h3>${recent}</div>${side2}</div><h3 class="sh">Top performing properties</h3>${grid(top)}`;
  const body={home,saved:()=>grid(pub.filter(p=>prof.saved?.includes(p.id)).map(p=>card(p,`<div class="ac">${p.phone?`<a class="btn w" target="_blank" rel="noopener" href="${wa(p.phone,"Hello, I am interested in "+p.title)}">WhatsApp</a>`:""}${btn("save",p.id,"Remove")}</div>`)).join("")),
    enq:()=>enqs.map(enq).join("")||'<p class="mut">No enquiries yet.</p>',mine:()=>grid(mine.map(own).join("")),pending:()=>grid(mine.filter(p=>p.status==="pending").map(adm).join("")),all:()=>grid(mine.map(adm).join("")),users:()=>users.map(usr).join(""),rep:()=>reps.map(rep).join("")||'<p class="mut">No reports.</p>',
    add:()=>`<section class="form wide glass"><h2>Add a listing</h2><p class="mut">An administrator verifies every listing before it goes live.</p><input id="t" placeholder="Title, e.g. Modern bedsitter near stage"><select id="a">${aopt()}</select><select id="ty">${opt(TYPES)}</select><input id="r" type="number" min="1" placeholder="Monthly rent (KSh)"><input id="p" value="${esc(prof.phone)}" placeholder="WhatsApp number"><textarea id="d" rows="3" placeholder="Water, electricity, security, nearest landmark, availability date"></textarea><label><input id="w" type="checkbox" style="width:auto"> Water available</label><label><input id="k" type="checkbox" style="width:auto"> Parking available</label><label class="mut">Photos (up to 4, 3 MB each)<input id="im" type="file" accept="image/*" multiple></label><label class="mut"><input id="ok" type="checkbox" style="width:auto"> I own this property or have written authority, and I consent to publishing these contact details.</label>${btn("add","","Submit for approval","p")}</section>`}[sub]();
  const h=new Date().getHours(),gr=h<12?"Good morning":h<17?"Good afternoon":"Good evening",nb=ad?pend+openR:newE;
  $("#app").innerHTML=`<div class="dash"><aside class="side glass"><div class="who"><span class="av">${esc(prof.fullName[0])}</span><div><b>${esc(prof.fullName)}</b>${prof.verified?' <span class="tag ok">Verified</span>':""}<br><small class="mut">${{admin:"Administrator",tenant:"Tenant",landlord:"Landlord",agent:"Agent"}[r]}</small></div></div>${T[r].map(t=>`<button class="mi ${sub===t[0]?"on":""}" data-act="sub" data-id="${t[0]}"><span>${t[2]}</span>${t[1]}</button>`).join("")}</aside>
<section class="dm"><div class="dh"><div><h2>${gr}, ${esc(prof.fullName.split(" ")[0])} 👋</h2><p class="mut">${{admin:"Keep Ruiru House Hunt safe and up to date.",tenant:"Find and track your next home.",landlord:"Manage your properties, enquiries and performance.",agent:"Manage your properties, enquiries and performance."}[r]}</p></div><div class="ac"><span class="bell" title="Alerts">🔔${nb?`<em>${nb}</em>`:""}</span>${r==="landlord"||r==="agent"?btn("sub","add","+ Add listing","p"):""}</div></div><div class="stats">${stats}</div>${body}</section></div>`;
}
function render(){nav();({browse,auth,safe,panel}[view]||browse)()}
const up=(c,id,d)=>updateDoc(doc(D,c,id),d);
const acts={
  scroll:()=>$("#res")?.scrollIntoView({behavior:"smooth",block:"start"}),
  cat:id=>{F.t=F.t===id?"":id;$("#ft").value=F.t;results()},
  area:id=>{F.a=F.a===id?"":id;$("#fa").value=F.a;results();acts.scroll()},
  go:id=>{view=id;sub="";render()},sub:id=>{sub=id;render()},mode:()=>{mode=mode==="login"?"register":"login";render()},out:()=>signOut(A),
  login:async()=>{await signInWithEmailAndPassword(A,val("em"),val("pw"))},
  reset:async()=>{await sendPasswordResetEmail(A,val("em"));toast("Password reset email sent")},
  reg:async()=>{const d={fullName:val("fn"),phone:val("ph"),email:val("em"),role:val("rl"),verified:false,active:true,saved:[],createdAt:serverTimestamp()};
    if(!d.fullName||!d.phone)return toast("Enter your name and phone");
    const c=await createUserWithEmailAndPassword(A,d.email,val("pw"));await setDoc(doc(D,"users",c.user.uid),d);prof={id:c.user.uid,...d};listen();view="panel";sub="";render()},
  save:async id=>{if(!user||!prof){view="auth";return render()}const on=prof.saved?.includes(id);await up("users",user.uid,{saved:on?arrayRemove(id):arrayUnion(id)});prof.saved=on?prof.saved.filter(x=>x!==id):[...(prof.saved||[]),id];view==="browse"?results():render()},
  enq:async id=>{if(!user||!prof){toast("Log in to request a viewing");view="auth";return render()}
    const p=pub.find(x=>x.id===id),m=prompt("Message to the landlord","I would like to view this house.");if(!m)return;
    await addDoc(collection(D,"enquiries"),{propertyId:id,propertyTitle:p.title,landlordId:p.landlordId,tenantId:user.uid,tenantName:prof.fullName,tenantPhone:prof.phone,message:m.slice(0,500),status:"new",createdAt:serverTimestamp()});toast("Viewing request sent")},
  add:async()=>{const p={title:val("t"),area:val("a"),type:val("ty"),rent:+val("r"),phone:val("p"),desc:val("d"),water:$("#w").checked,parking:$("#k").checked};
    if(!p.title||!(p.rent>0)||!p.phone||!$("#ok").checked)return toast("Fill in title, rent, phone and tick the consent box");
    const images=[];for(const f of [...$("#im").files].slice(0,4)){try{if(f.size>3e6)throw 0;const r=ref(S,`listings/${user.uid}/${Date.now()}-${f.name.replace(/[^\w.]/g,"_")}`);await uploadBytes(r,f);images.push(await getDownloadURL(r))}catch{toast("A photo could not be uploaded")}}
    await addDoc(collection(D,"listings"),{...p,images,ref:"RH-"+Math.random().toString(36).slice(2,7).toUpperCase(),landlordId:user.uid,landlordName:prof.fullName,status:"pending",availability:"available",verified:false,featured:false,createdAt:serverTimestamp()});toast("Submitted for approval");sub="mine";render()},
  occ:id=>up("listings",id,{availability:mine.find(x=>x.id===id).availability==="occupied"?"available":"occupied"}),
  del:id=>confirm("Delete this listing?")&&deleteDoc(doc(D,"listings",id)),
  apr:id=>up("listings",id,{status:"approved",verified:true}),rej:id=>up("listings",id,{status:"rejected"}),ft:id=>up("listings",id,{featured:!mine.find(x=>x.id===id).featured}),
  report:async id=>{if(!user||!prof){toast("Log in to report a listing");view="auth";return render()}const p=pub.find(x=>x.id===id),m=prompt("What is wrong with this listing?");if(!m)return;await addDoc(collection(D,"reports"),{propertyId:id,propertyTitle:p.title,reason:m.slice(0,500),reporterId:user.uid,status:"open",createdAt:serverTimestamp()});toast("Report sent. Thank you.")},
  hide:id=>up("listings",id,{status:"suspended"}),res:id=>up("reports",id,{status:"resolved"}),
  boost:()=>supportWhatsApp?window.open(wa(supportWhatsApp,"Hello, I would like featured placement for my listing on Ruiru House Hunt."),"_blank"):toast("Featured placement is coming soon. Ask the admin."),
  seen:id=>up("enquiries",id,{status:"contacted"}),ver:id=>up("users",id,{verified:true}),sus:id=>up("users",id,{active:users.find(x=>x.id===id).active===false})
};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-act]");if(!b)return;if(b.tagName==="A"&&b.dataset.act==="go")e.preventDefault();try{await acts[b.dataset.act]?.(b.dataset.id)}catch(x){toast(x.code?x.code.replace("auth/","").replace(/-/g," "):x.message)}});
if(supportWhatsApp)document.body.insertAdjacentHTML("beforeend",`<a class="fab" target="_blank" rel="noopener" href="${wa(supportWhatsApp,"Hello Ruiru House Hunt, I need help finding a house.")}" aria-label="Chat on WhatsApp">💬</a>`);
render();
