import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,signOut,sendPasswordResetEmail,sendEmailVerification} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,collection,doc,setDoc,getDoc,addDoc,updateDoc,deleteDoc,query,where,onSnapshot,serverTimestamp,arrayUnion,arrayRemove} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {getStorage,ref,uploadBytes,getDownloadURL,deleteObject} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";
import {firebaseConfig,supportWhatsApp} from "./firebase-config.js";
const app=initializeApp(firebaseConfig),A=getAuth(app),D=getFirestore(app),S=getStorage(app);
const AREAS=["Ruiru","Mwihoko","Mumbi","Githurai 45","Kahawa Sukari","Ruai"];
const TYPES={bedsitter:"Bedsitter / single room",one_bedroom:"One bedroom",two_bedroom:"Two bedrooms",three_bedroom:"Three bedrooms",shop:"Rental shop"};
let user=null,prof=null,view="browse",sub="",mode="login",pub=[],mine=[],enqs=[],users=[],reps=[],kycs=[],kyc=null,un=[],safeSeen=false,F={a:"",t:"",m:"",q:""};
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"KSh "+Number(n||0).toLocaleString("en-KE");
const toast=t=>{const e=$("#toast");e.textContent=t;e.className="glass show";setTimeout(()=>e.className="glass",3500)};
const opt=(o,all)=>(all?`<option value="">${all}</option>`:"")+Object.entries(o).map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join("");
const aopt=all=>(all?`<option value="">${all}</option>`:"")+AREAS.map(a=>`<option>${a}</option>`).join("");
const btn=(a,id,t,c="")=>`<button class="btn ${c}" data-act="${a}" data-id="${esc(id)}">${t}</button>`;
const wa=(p,t)=>`https://wa.me/${String(p||"").replace(/\D/g,"").replace(/^0/,"254")}?text=${encodeURIComponent(t)}`;
const val=id=>$("#"+id)?.value.trim();
const PH=/^(\+?254|0)[17]\d{8}$/,okImg=u=>/^https:\/\/(firebasestorage|storage)\.googleapis\.com\//.test(u||"")?u:"";
const dlg=(h,ok)=>new Promise(r=>{const d=document.createElement("dialog");d.className="dlg";d.innerHTML=`<form method="dialog">${h}<div class="ac"><button class="btn p" value="ok">${ok}</button><button class="btn" value="x">Cancel</button></div></form>`;d.onclose=()=>{const v=d.returnValue==="ok"?[...d.querySelectorAll("[name]")].reduce((o,e)=>(o[e.name]=e.value,o),{}):null;d.remove();r(v)};document.body.append(d);d.showModal()});
/* Re-encodes images (strips EXIF/GPS, caps size). PDFs pass through. */
const prep=f=>new Promise(r=>{if(f.type==="application/pdf")return r(f);if(!/^image\/(jpeg|png|webp)$/.test(f.type))return r(null);const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const k=Math.min(1,1400/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=Math.round(i.width*k);c.height=Math.round(i.height*k);c.getContext("2d").drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);c.toBlob(b=>r(b),"image/jpeg",.82)};i.onerror=()=>r(null);i.src=u});
let idle;const bump=()=>{clearTimeout(idle);if(prof?.role==="admin")idle=setTimeout(()=>{signOut(A);toast("Signed out after 20 minutes idle")},12e5)};
["click","keydown","touchstart"].forEach(e=>addEventListener(e,bump,{passive:true}));
function menu(o){const d=$("#drawer"),was=d.classList.contains("open"),on=o??!was;d.classList.toggle("open",on);d.inert=!on;d.setAttribute("aria-hidden",String(!on));$("#scrim").hidden=!on;$("#mb").setAttribute("aria-expanded",String(on));if(on)d.querySelector("button")?.focus();else if(was)$("#mb").focus()}
$("#drawer").inert=true;addEventListener("keydown",e=>{if(e.key==="Escape")menu(false)});

onAuthStateChanged(A,async u=>{
  user=u;
  if(!u){prof=null;un.forEach(f=>f());un=[];mine=[];enqs=[];users=[];reps=[];kycs=[];kyc=null;if(view==="panel")view="browse";return render()}
  const s=await getDoc(doc(D,"users",u.uid));
  if(s.exists())prof={id:u.uid,...s.data()};
  if(prof?.active===false){toast("This account is suspended. Contact support.");return signOut(A)}
  if(prof){listen();bump();if(view==="auth"){view="panel";sub=""}}
  render();
});
onSnapshot(query(collection(D,"listings"),where("status","==","approved")),s=>{pub=s.docs.map(d=>({id:d.id,...d.data()}));if(view==="browse")results()},e=>toast("Could not load listings: "+e.code));

function listen(){
  un.forEach(f=>f());un=[];
  const L=(q,f)=>un.push(onSnapshot(q,s=>{f(s.docs.map(d=>({id:d.id,...d.data()})));if(view==="panel"&&sub!=="add")render()},e=>console.error(e)));
  const C=n=>collection(D,n),r=prof.role,me=user.uid;
  if(r==="admin"){L(C("listings"),x=>mine=x);L(C("enquiries"),x=>enqs=x);L(C("users"),x=>users=x);L(C("reports"),x=>reps=x);L(C("kyc"),x=>kycs=x)}
  else if(r==="tenant")L(query(C("enquiries"),where("tenantId","==",me)),x=>enqs=x);
  else{L(query(C("listings"),where("landlordId","==",me)),x=>mine=x);L(query(C("enquiries"),where("landlordId","==",me)),x=>enqs=x);un.push(onSnapshot(doc(D,"kyc",me),k=>{kyc=k.exists()?k.data():null;if(view==="kyc")render()},()=>{}))}
}
function nav(){
  const m=(id,i,t)=>`<button class="mi ${view===id?"on":""}" data-act="go" data-id="${id}"><span>${i}</span>${t}</button>`,ll=prof&&(prof.role==="landlord"||prof.role==="agent");
  const who=user&&prof?`<div class="who"><span class="av">${esc(prof.fullName[0])}</span><div><b>${esc(prof.fullName)}</b>${prof.verified?' <span class="tag ok">Verified</span>':""}<br><small class="mut">${esc(prof.role)}</small></div></div>`:`<p class="mut">Log in to save homes and request viewings.</p>`;
  $("#nav").innerHTML=who+m("browse","🔎","Find a house")+m("safe","🛡️","Scam safety")+(user&&prof?m("panel","📊",{admin:"Admin panel",tenant:"My account"}[prof.role]||"Landlord panel")+(ll?m("kyc","✅","Get verified"):"")+`<button class="mi" data-act="out"><span>🚪</span>Log out</button>`:m("auth","🔐","Log in / Sign up"))+m("terms","📄","Terms")+m("privacy","🔒","Privacy");
}
const card=(p,extra)=>`<article class="card glass">${okImg(p.images?.[0])?`<img loading="lazy" src="${esc(p.images[0])}" alt="${esc(p.title)}">`:`<div class="ph">🏠</div>`}<div class="cb"><h3>${esc(p.title)}</h3><div class="rent">${money(p.rent)}<small>/month</small></div>
<div><span class="tag">${esc(p.area)}</span><span class="tag">${esc(TYPES[p.type]||p.type)}</span>${p.landlordVerified?'<span class="tag ok">✓ Verified landlord</span>':""}${p.featured?'<span class="tag ft">Featured</span>':""}${p.water?'<span class="tag">Water</span>':""}${p.parking?'<span class="tag">Parking</span>':""}${p.availability==="occupied"?'<span class="tag">Occupied</span>':""}</div>
<p>${esc(p.desc)}</p>${extra||""}</div></article>`;
const extra=()=>`<section class="band steps"><h2>How it works</h2><div class="sg"><div class="glass"><b>1. Search</b><span>Pick your area, house type and budget across Ruiru, Mwihoko, Mumbi, Githurai 45, Kahawa Sukari and Ruai.</span></div><div class="glass"><b>2. Connect</b><span>WhatsApp the landlord or request a viewing straight from the listing.</span></div><div class="glass"><b>3. View, then pay</b><span>Visit the house in person and pay only when you are satisfied. We never collect rent or deposits.</span></div></div></section>
<section class="band cta"><h2>Own a house or shop to let?</h2><p>List it free and reach tenants searching across Ruiru, Mwihoko, Mumbi, Githurai 45, Kahawa Sukari and Ruai.</p>${btn("go",user&&prof?"panel":"auth","List your property","d")}</section>
`;
const MAS=`<div class="mas orb" aria-hidden="true"><b>🏡</b><em>✦ ID-checked landlords</em><em>🛡️ Pay after viewing</em></div>`;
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
  <div class="sbar"><input id="fq" class="smart" maxlength="80" placeholder="✦ Smart search: 2 bedroom Mwihoko under 15000 with water"><select id="fa">${aopt("All areas")}</select><select id="ft">${opt(TYPES,"All property types")}</select><input id="fm" type="number" min="0" placeholder="Max rent (KSh)"><button class="go" data-act="scroll">Search homes</button></div>
  <div class="trust"><span>✔ ID-checked landlords</span><span>✔ Free to list</span><span>✔ Pay only after viewing</span></div></div>${MAS}</section>
  <div class="chips">${CH.map(c=>`<button class="chip" data-act="cat" data-id="${c[0]}">${c[1]} ${c[2]}</button>`).join("")}</div>
  <h2 class="sec">Latest homes</h2><div id="res" class="grid"></div>
  <h2 class="sec">Explore by area</h2><div class="areas">${AREAS.map(a=>`<button class="tile" data-act="area" data-id="${a}"><b>${a}</b><span data-ac="${a}">0 homes</span><i>${AE[a]}</i></button>`).join("")}</div>
  <div class="sst"><div><b data-cn="live">0</b>live homes</div><div><b>6</b>areas covered</div><div><b data-cn="ver">0</b>verified listings</div><div><b>Free</b>to list and browse</div></div>${extra()}`;
  $("#fa").value=F.a;$("#ft").value=F.t;$("#fm").value=F.m;$("#fq").value=F.q;$("#fq").oninput=()=>{F.q=$("#fq").value;results()};
  ["fa","ft","fm"].forEach(i=>$("#"+i).oninput=()=>{F={...F,a:$("#fa").value,t:$("#ft").value,m:$("#fm").value};results()});results();
}
const parse=q=>{q=q.toLowerCase();const n=[...q.replace(/\d\s*(bed|br)\w*/g,"").matchAll(/(\d[\d,]*)\s*(k\b)?/g)].map(x=>+x[1].replace(/,/g,"")*(x[2]?1e3:1)).filter(v=>v>=1e3);
  return {a:AREAS.find(a=>q.includes(a.toLowerCase()))||"",t:/shop/.test(q)?"shop":/bedsit|single/.test(q)?"bedsitter":/(3|three)\s*(bed|br)/.test(q)?"three_bedroom":/(2|two)\s*(bed|br)/.test(q)?"two_bedroom":/(1|one)\s*(bed|br)/.test(q)?"one_bedroom":"",m:n.length?Math.max(...n):0,w:/water/.test(q),k:/parking/.test(q)}};
function results(){
  const r=$("#res");if(!r)return;sync();
  const Q=parse(F.q||""),fa=F.a||Q.a,ft=F.t||Q.t,fx=+F.m||Q.m,l=pub.filter(p=>p.availability!=="occupied"&&(!fa||p.area===fa)&&(!ft||p.type===ft)&&(!fx||p.rent<=fx)&&(!Q.w||p.water)&&(!Q.k||p.parking)).sort((a,b)=>!!b.featured-!!a.featured);
  r.innerHTML=l.length?l.map(p=>card(p,`<div class="ac">${btn("chat",p.id,"WhatsApp","w")}${btn("enq",p.id,"Request viewing","p")}${btn("save",p.id,prof?.saved?.includes(p.id)?"Saved ✓":"Save")}${btn("report",p.id,"🚩 Report")}</div>`)).join(""):`<p class="mut">No houses match yet. Try another area or budget.</p>`;
}
function auth(){
  const reg=mode==="register";
  $("#app").innerHTML=`<section class="form glass"><h2>${reg?"Create your account":"Welcome back"}</h2>
  ${reg?`<input id="fn" maxlength="60" autocomplete="name" placeholder="Full name"><input id="ph" maxlength="16" autocomplete="tel" placeholder="Phone (07XX XXX XXX)"><select id="rl"><option value="tenant">I am looking for a house or shop</option><option value="landlord">I am a landlord</option><option value="agent">I am a property agent</option></select>`:""}
  <input id="em" type="email" autocomplete="email" maxlength="120" placeholder="Email"><input id="pw" type="password" autocomplete="${reg?"new":"current"}-password" minlength="8" maxlength="100" placeholder="Password (8+ characters)">
  ${btn(reg?"reg":"login","",reg?"Create account":"Log in","p")}${btn("mode","",reg?"I already have an account":"Create a new account")}${reg?"":btn("reset","","Forgot password")}</section>`;
}
const sec=(h,b)=>{$("#app").innerHTML=`<section class="form wide glass"><h2>${h}</h2>${b}</section>`};
function safe(){sec("Avoid fake landlords",`<h3 class="sh">Red flags</h3><ul><li>They ask for money, a "booking fee" or a deposit before you see the house.</li><li>The rent is far below similar houses in the same area.</li><li>They refuse a viewing, or say the keys are with a courier or they are abroad.</li><li>They rush you: "many people are waiting".</li><li>The person showing the house cannot show an ID or proof of ownership or authority.</li></ul><h3 class="sh">What to do</h3><ul><li>View in person and meet the owner or caretaker. Bring someone with you.</li><li>Prefer listings with the Verified landlord badge. We check ID and proof of ownership, then phone the landlord.</li><li>Run the photos through Google Lens. Stolen photos often appear on other sites.</li><li>Ask neighbours who owns the plot. Ask for a written tenancy agreement and receipts.</li><li>Before any M-Pesa payment, check the name shown matches the landlord.</li><li>Ruiru House Hunt never collects rent or deposits. Use the Report button on any listing that looks wrong.</li></ul>`)}
function kycv(){
  if(!user||!prof||!["landlord","agent"].includes(prof.role)){view="browse";return render()}
  const s=kyc?.status,st=prof.verified?'<span class="tag ok">Verified landlord</span>':s==="submitted"?'<span class="tag ft">Under review</span>':s==="rejected"?'<span class="tag">Rejected. You can resubmit.</span>':"";
  sec("Get verified",`${st}<p class="mut">Only verified landlords can publish listings. An admin reviews your documents and phones you. Documents are deleted once a decision is made.</p>${prof.verified||s==="submitted"?"":`<label class="mut">National ID or passport photo (JPG, PNG or PDF, max 5 MB)<input id="kid" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label><label class="mut">Proof you own or manage the property: title, lease, rates or utility bill, or the owner's authority letter<input id="kpf" type="file" accept="image/jpeg,image/png,image/webp,application/pdf"></label><textarea id="kn" rows="3" maxlength="300" placeholder="Property location and your relationship to it"></textarea><label class="mut"><input id="kok" type="checkbox" style="width:auto"> I consent to Ruiru House Hunt checking these documents.</label>${btn("kyc","","Submit for verification","p")}`}`)}
function terms(){sec("Terms of use",`<p class="mut">Template for review by a Kenyan lawyer before launch.</p><ul><li>Ruiru House Hunt is a listing platform. We are not the landlord, agent or party to any tenancy.</li><li>Landlords and agents must own the property or hold written authority, and must give true information.</li><li>We never collect rent or deposits. Do not pay anyone before viewing.</li><li>We may remove listings or suspend accounts that look fraudulent or break these terms.</li><li>Use of the site is at your own risk. Check every property and agreement yourself.</li></ul>`)}
function privacy(){sec("Privacy notice",`<p class="mut">Template for review by a Kenyan lawyer. Aligned to the Kenya Data Protection Act, 2019.</p><ul><li>We collect your name, phone, email and, for landlords, ID and ownership documents.</li><li>ID and proof documents are used only to verify you, then deleted after a decision.</li><li>Your phone number is shared with a landlord only when you send an enquiry. A listing's phone number is public to visitors.</li><li>Photos are re-encoded in your browser, which removes location data.</li><li>You can ask us to access, correct or delete your data at any time.</li></ul>`)}
const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],PAL=["#1d4ed8","#ff9f1c","#16a34a","#8b5cf6","#0ea5e9"];
const when=e=>e.createdAt?.toDate?.()||new Date();
const ago=d=>{const m=(Date.now()-d)/6e4;return m<60?Math.max(1,Math.round(m))+"m ago":m<1440?Math.round(m/60)+"h ago":Math.round(m/1440)+"d ago"};
const bars=a=>{const mx=Math.max(1,...a.map(x=>x.v));return `<div class="bars">${a.map(x=>`<div class="bar"><small>${esc(x.t??x.v)}</small><i class="${x.v===mx&&mx>0?"hi":""}" style="height:${Math.max(6,Math.round(x.v/mx*140))}px"></i><span>${esc(x.l)}</span></div>`).join("")}</div>`};
const donut=a=>{const t=a.reduce((s,x)=>s+x.v,0);if(!t)return '<p class="mut">No data yet.</p>';let c=0;const g=a.map((x,i)=>{const s=c;c+=x.v/t*100;return `${PAL[i%5]} ${s}% ${c}%`}).join(",");return `<div class="dn"><div class="ring" style="background:conic-gradient(${g})"><b>${t}</b></div><ul>${a.map((x,i)=>`<li><i style="background:${PAL[i%5]}"></i>${esc(x.l)} <b>${x.v}</b></li>`).join("")}</ul></div>`};
const last6=()=>{const n=new Date();return [...Array(6)].map((_,i)=>{const d=new Date(n.getFullYear(),n.getMonth()-5+i,1);return {l:MON[d.getMonth()],v:enqs.filter(e=>{const w=when(e);return w.getMonth()===d.getMonth()&&w.getFullYear()===d.getFullYear()}).length}})};
const avgRent=p=>{const l=pub.filter(x=>x.area===p.area&&x.type===p.type&&x.rent);return l.length>1?Math.round(l.reduce((s,x)=>s+x.rent,0)/l.length):0};
function panel(){
  const r=prof.role,ad=r==="admin",te=r==="tenant";
  const T={tenant:[["home","Dashboard","🏠"],["saved","Saved houses","💜"],["enq","My enquiries","💬"]],landlord:[["home","Dashboard","📊"],["mine","My listings","🏘️"],["add","Add listing","➕"],["enq","Messages","💬"]],admin:[["home","Dashboard","📊"],["pending","Approvals","✅"],["all","Listings","🏘️"],["kyc","Verification","🪪"],["users","Users","👥"],["enq","Enquiries","💬"],["rep","Reports","🚩"]]};T.agent=T.landlord;
  if(!T[r].some(t=>t[0]===sub))sub="home";
  const newE=enqs.filter(e=>e.status==="new").length,pend=mine.filter(p=>p.status==="pending").length,live=mine.filter(p=>p.status==="approved").length,openR=reps.filter(x=>x.status==="open").length;
  const sc=(c,t,v,n,i)=>`<div class="pst ${c}"><span>${i}</span><small>${t}</small><b>${v}</b><em>${n}</em></div>`;
  const stats=ad?sc("c1","Pending approvals",pend,"need review","📝")+sc("c2","Live listings",live,"visible to tenants","🏘️")+sc("c3","Users",users.length,"registered","👥")+sc("c4","Open reports",openR,"to resolve","🚩")
    :te?sc("c1","Enquiries sent",enqs.length,"viewing requests","💬")+sc("c3","Saved houses",prof.saved?.length||0,"in your wishlist","💜")
    :sc("c1","Active listings",live,"live now","🏘️")+sc("c2","Pending approvals",pend,"awaiting admin","⏳")+sc("c3","New enquiries",newE,"to answer","💬")+sc("c4","Total enquiries",enqs.length,"all time","📈");
  const rw=(l,a)=>`<div class="rw glass"><div>${l}</div><div class="ac">${a}</div></div>`,grid=a=>`<div class="grid">${a||'<p class="mut">Nothing here yet.</p>'}</div>`;
  const own=p=>card(p,`<div class="mut">${esc(p.status)} · ${esc(p.availability)} · ${esc(p.ref)}</div><div class="ac">${btn("occ",p.id,p.availability==="occupied"?"Mark available":"Mark occupied")}${btn("del",p.id,"Delete","d")}</div>`);
  const adm=p=>card(p,`<div class="mut">${esc(p.landlordName)} · ${esc(p.phone)} · ${esc(p.status)}<br>${users.find(u=>u.id===p.landlordId)?.verified?"Landlord verified":"⚠ Landlord NOT verified"}${(a=>a&&p.rent<a*.6?` · ⚠ ${Math.round((1-p.rent/a)*100)}% below area average`:"")(avgRent(p))}</div><div class="ac">${p.status!=="approved"?btn("apr",p.id,"Approve + verify","p"):btn("ft",p.id,p.featured?"Unfeature":"Feature")}${p.status==="pending"?btn("rej",p.id,"Reject"):""}${btn("del",p.id,"Delete","d")}</div>`);
  const enq=e=>rw(`<b>${esc(e.propertyTitle)}</b><br>${esc(te?"Status: "+e.status:e.tenantName+" · "+e.tenantPhone)}<br><span class="mut">${esc(e.message)}</span>`,te?"":(e.status==="new"?btn("seen",e.id,"Mark contacted","p"):'<span class="tag ok">Contacted</span>'));
  const usr=u=>rw(`<b>${esc(u.fullName)}</b> · ${esc(u.role)}<br><span class="mut">${esc(u.email)} · ${esc(u.phone)}</span>`,u.role==="admin"?"":(u.verified?'<span class="tag ok">Verified</span>':btn("ver",u.id,"Verify","p"))+btn("sus",u.id,u.active===false?"Reactivate":"Suspend","d"));
  const kr=k=>{const u=users.find(x=>x.id===k.id)||{};return rw(`<b>${esc(u.fullName)}</b> · ${esc(u.role)}<br><span class="mut">${esc(u.email)} · ${esc(u.phone)}<br>${esc(k.note)}</span>`,btn("kview",k.idPath,"View ID")+btn("kview",k.proofPath,"View proof")+btn("kok",k.id,"Approve","p")+btn("kno",k.id,"Reject","d"))};
  const rep=x=>rw(`<b>${esc(x.propertyTitle)}</b> <span class="tag ft">${reps.filter(y=>y.propertyId===x.propertyId&&y.status==="open").length} open reports</span><br><span class="mut">${esc(x.reason)}${x.details?": "+esc(x.details):""}</span>`,x.status==="open"?btn("hide",x.propertyId,"Suspend listing","d")+btn("res",x.id,"Resolve","p"):'<span class="tag ok">Resolved</span>');
  const recent=[...enqs].sort((a,b)=>when(b)-when(a)).slice(0,4).map(e=>`<div class="msg"><span class="av">${esc((e.tenantName||"?")[0])}</span><div><b>${esc(e.tenantName)}</b> · ${esc(e.propertyTitle)}<br><span class="mut">${esc(e.message)}</span></div><small>${ago(when(e))}</small></div>`).join("")||'<p class="mut">No messages yet.</p>';
  const top=mine.filter(p=>p.status==="approved").map(p=>({p,n:enqs.filter(e=>e.propertyId===p.id).length})).sort((a,b)=>b.n-a.n).slice(0,3).map(({p,n})=>{const av=avgRent(p);return card(p,`<div class="mut">💬 ${n} enquiries${av?` · area average ${money(av)}`:""}</div>`)}).join("");
  const side2=ad?`<div class="glass box2"><h3>Needs attention</h3><p>${pend} listings awaiting approval</p><p>${openR} open reports</p>${btn("sub","pending","Review approvals","p")}</div>`:`<div class="promo"><b>Boost your listing</b><p>Featured listings appear first in search results.</p>${btn("boost","","Ask for featured placement")}</div>`;
  const home=()=>te?`<div class="glass box2" style="margin-top:14px"><h3>Find your next home</h3><p class="mut">Browse houses, save favourites and request viewings. Track replies under My enquiries.</p>${btn("go","browse","Browse houses","p")}</div>`
    :`<div class="two"><div class="glass box2"><h3>${ad?"Average rent by area (KSh thousands)":"Enquiries, last 6 months"}</h3>${bars(ad?AREAS.map(a=>{const l=mine.filter(p=>p.status==="approved"&&p.area===a),k=l.length?Math.round(l.reduce((s,p)=>s+p.rent,0)/l.length/1000):0;return {l:a.split(" ")[0],v:k,t:k+"k"}}):last6())}</div><div class="glass box2"><h3>Listings by type</h3>${donut(Object.entries(TYPES).map(([k,v])=>({l:v,v:mine.filter(p=>p.type===k).length})).filter(x=>x.v))}</div></div><div class="two"><div class="glass box2"><h3>Recent messages</h3>${recent}</div>${side2}</div><h3 class="sh">Top performing properties</h3>${grid(top)}`;
  const body={home,saved:()=>grid(pub.filter(p=>prof.saved?.includes(p.id)).map(p=>card(p,`<div class="ac">${btn("chat",p.id,"WhatsApp","w")}${btn("save",p.id,"Remove")}</div>`)).join("")),
    enq:()=>enqs.map(enq).join("")||'<p class="mut">No enquiries yet.</p>',mine:()=>grid(mine.map(own).join("")),pending:()=>grid(mine.filter(p=>p.status==="pending").map(adm).join("")),all:()=>grid(mine.map(adm).join("")),kyc:()=>kycs.filter(k=>k.status==="submitted").map(kr).join("")||'<p class="mut">No pending verifications.</p>',users:()=>users.map(usr).join(""),rep:()=>reps.map(rep).join("")||'<p class="mut">No reports.</p>',
    add:()=>`<section class="form wide glass"><h2>Add a listing</h2><p class="mut">An administrator verifies every listing before it goes live.</p><input id="t" maxlength="80" placeholder="Title, e.g. Modern bedsitter near stage"><select id="a">${aopt()}</select><select id="ty">${opt(TYPES)}</select><input id="r" type="number" min="1" placeholder="Monthly rent (KSh)"><input id="p" value="${esc(prof.phone)}" placeholder="WhatsApp number"><textarea id="d" rows="3" maxlength="600" placeholder="Water, electricity, security, nearest landmark, availability date"></textarea><label><input id="w" type="checkbox" style="width:auto"> Water available</label><label><input id="k" type="checkbox" style="width:auto"> Parking available</label><label class="mut">Photos (up to 4, 3 MB each)<input id="im" type="file" accept="image/*" multiple></label><label class="mut"><input id="ok" type="checkbox" style="width:auto"> I own this property or have written authority, and I consent to publishing these contact details.</label>${btn("add","","Submit for approval","p")}</section>`}[sub]();
  const vb=user.emailVerified?"":`<div class="glass box2 warn" style="margin-top:12px"><b>Verify your email</b><p class="mut">We sent a link to ${esc(user.email)}. You need it to post listings and report scams.</p><div class="ac">${btn("resend","","Resend link")}${btn("recheck","","I have verified","p")}</div></div>`;const h=new Date().getHours(),gr=h<12?"Good morning":h<17?"Good afternoon":"Good evening",nb=ad?pend+openR:newE;
  $("#app").innerHTML=`<div class="dash"><aside class="side glass"><div class="who"><span class="av">${esc(prof.fullName[0])}</span><div><b>${esc(prof.fullName)}</b>${prof.verified?' <span class="tag ok">Verified</span>':""}<br><small class="mut">${{admin:"Administrator",tenant:"Tenant",landlord:"Landlord",agent:"Agent"}[r]}</small></div></div>${T[r].map(t=>`<button class="mi ${sub===t[0]?"on":""}" data-act="sub" data-id="${t[0]}"><span>${t[2]}</span>${t[1]}</button>`).join("")}</aside>
<section class="dm"><div class="dh"><div><h2>${gr}, ${esc(prof.fullName.split(" ")[0])} 👋</h2><p class="mut">${{admin:"Keep Ruiru House Hunt safe and up to date.",tenant:"Find and track your next home.",landlord:"Manage your properties, enquiries and performance.",agent:"Manage your properties, enquiries and performance."}[r]}</p></div><div class="ac"><span class="bell" title="Alerts">🔔${nb?`<em>${nb}</em>`:""}</span>${r==="landlord"||r==="agent"?btn("sub","add","+ Add listing","p"):""}</div></div>${vb}<div class="stats">${stats}</div>${body}</section></div>`;
}
function render(){nav();({browse,auth,safe,panel,kyc:kycv,terms,privacy}[view]||browse)()}
const up=(c,id,d)=>updateDoc(doc(D,c,id),d);
const log=(a,t)=>addDoc(collection(D,"audit"),{adminId:user.uid,action:a,target:String(t),at:serverTimestamp()}).catch(()=>{});
const setV=async(id,v)=>{await up("users",id,{verified:v});for(const p of mine.filter(x=>x.landlordId===id))await up("listings",p.id,{landlordVerified:v});log(v?"verify":"unverify",id)};
const kdone=async(id,st)=>{const k=kycs.find(x=>x.id===id);await Promise.allSettled([k.idPath,k.proofPath].filter(Boolean).map(p=>deleteObject(ref(S,p))));await up("kyc",id,{status:st,idPath:"",proofPath:"",decidedAt:serverTimestamp()});log("kyc_"+st,id)};
const acts={
  menu:()=>menu(),resend:async()=>{await sendEmailVerification(user);toast("Verification email sent")},
  recheck:async()=>{await user.reload();await user.getIdToken(true);render();toast(user.emailVerified?"Email verified":"Not verified yet")},
  chat:async id=>{const p=pub.find(x=>x.id===id);if(!p?.phone)return;if(!safeSeen){const v=await dlg('<h3>Before you contact the landlord</h3><p class="mut">Never pay a deposit, booking fee or rent before you see the house and meet the owner or caretaker. We never ask for money. Report anyone who does.</p>',"I understand");if(!v)return;safeSeen=true}window.open(wa(p.phone,`Hello, I am interested in "${p.title}" (${p.ref}) on Ruiru House Hunt.`),"_blank","noopener")},
  kyc:async()=>{if(!user.emailVerified)return toast("Verify your email first");const fi=$("#kid")?.files[0],fp=$("#kpf")?.files[0];if(!fi||!fp||!$("#kok").checked)return toast("Add both documents and tick consent");
    const put=async(f,n)=>{const b=await prep(f);if(!b||b.size>5e6)throw Error("Use a JPG, PNG or PDF under 5 MB");const p=`verification/${user.uid}/${n}-${Date.now()}`;await uploadBytes(ref(S,p),b,{contentType:b.type});return p};
    const idPath=await put(fi,"id"),proofPath=await put(fp,"proof");await setDoc(doc(D,"kyc",user.uid),{uid:user.uid,status:"submitted",idPath,proofPath,note:(val("kn")||"").slice(0,300),submittedAt:serverTimestamp()});toast("Submitted. We will phone you.")},
  kview:async p=>window.open(await getDownloadURL(ref(S,p)),"_blank","noopener"),kok:async id=>{await setV(id,true);await kdone(id,"approved")},kno:id=>kdone(id,"rejected"),
  scroll:()=>$("#res")?.scrollIntoView({behavior:"smooth",block:"start"}),
  cat:id=>{F.t=F.t===id?"":id;$("#ft").value=F.t;results()},
  area:id=>{F.a=F.a===id?"":id;$("#fa").value=F.a;results();acts.scroll()},
  go:id=>{view=id;sub="";menu(false);render();scrollTo(0,0)},sub:id=>{sub=id;render()},mode:()=>{mode=mode==="login"?"register":"login";render()},out:()=>{menu(false);signOut(A)},
  login:async()=>{await signInWithEmailAndPassword(A,val("em"),val("pw"))},
  reset:async()=>{await sendPasswordResetEmail(A,val("em"));toast("Password reset email sent")},
  reg:async()=>{const d={fullName:val("fn"),phone:val("ph"),email:(val("em")||"").toLowerCase(),role:val("rl"),verified:false,active:true,saved:[],createdAt:serverTimestamp()};
    d.phone=(d.phone||"").replace(/\s/g,"");if(!d.fullName||!PH.test(d.phone)||(val("pw")||"").length<8)return toast("Enter your name, a Kenyan phone number and a password of 8+ characters");
    const c=await createUserWithEmailAndPassword(A,d.email,val("pw"));sendEmailVerification(c.user).catch(()=>{});await setDoc(doc(D,"users",c.user.uid),d);prof={id:c.user.uid,...d};listen();view="panel";sub="";render()},
  save:async id=>{if(!user||!prof){view="auth";return render()}const on=prof.saved?.includes(id);await up("users",user.uid,{saved:on?arrayRemove(id):arrayUnion(id)});prof.saved=on?prof.saved.filter(x=>x!==id):[...(prof.saved||[]),id];view==="browse"?results():render()},
  enq:async id=>{if(!user||!prof){toast("Log in to request a viewing");view="auth";return render()}
    const p=pub.find(x=>x.id===id),v=await dlg('<h3>Request a viewing</h3><textarea name="m" rows="3" maxlength="500">I would like to view this house.</textarea>',"Send");if(!v?.m)return;const m=v.m;
    await addDoc(collection(D,"enquiries"),{propertyId:id,propertyTitle:p.title,landlordId:p.landlordId,tenantId:user.uid,tenantName:prof.fullName,tenantPhone:prof.phone,message:m.slice(0,500),status:"new",createdAt:serverTimestamp()});toast("Viewing request sent")},
  add:async()=>{if(!user.emailVerified)return toast("Verify your email first");const p={title:val("t"),area:val("a"),type:val("ty"),rent:+val("r"),phone:(val("p")||"").replace(/\s/g,""),desc:val("d"),water:$("#w").checked,parking:$("#k").checked};
    if(!p.title||!(p.rent>=500&&p.rent<=1e6)||!PH.test(p.phone)||!$("#ok").checked)return toast("Check the title, rent (KSh 500+), a Kenyan phone number, and tick consent");
    let bad="";const images=[];for(const f of [...$("#im").files].slice(0,4)){try{const b=await prep(f);if(!b||!b.type.startsWith("image/")||b.size>3e6)throw 0;const r=ref(S,`listings/${user.uid}/${Date.now()}-${images.length}.jpg`);await uploadBytes(r,b,{contentType:b.type});images.push(await getDownloadURL(r))}catch(e){console.error("photo upload",e);bad=e?.code||"use a JPG, PNG or WebP under 3 MB"}}
    await addDoc(collection(D,"listings"),{...p,images,ref:"RH-"+Math.random().toString(36).slice(2,7).toUpperCase(),landlordId:user.uid,landlordName:prof.fullName,status:"pending",availability:"available",verified:false,landlordVerified:false,featured:false,createdAt:serverTimestamp()});toast(bad?"Saved WITHOUT some photos: "+bad:"Submitted for approval");sub="mine";render()},
  occ:id=>up("listings",id,{availability:mine.find(x=>x.id===id).availability==="occupied"?"available":"occupied"}),
  del:id=>confirm("Delete this listing?")&&deleteDoc(doc(D,"listings",id)),
  apr:async id=>{const p=mine.find(x=>x.id===id);if(!users.find(u=>u.id===p.landlordId)?.verified)return toast("Verify this landlord first (Verification tab)");await up("listings",id,{status:"approved",verified:true,landlordVerified:true});log("approve",id)},rej:async id=>{await up("listings",id,{status:"rejected"});log("reject",id)},ft:id=>up("listings",id,{featured:!mine.find(x=>x.id===id).featured}),
  report:async id=>{if(!user||!prof){toast("Log in to report a listing");view="auth";return render()}const p=pub.find(x=>x.id===id),v=await dlg('<h3>Report this listing</h3><select name="r"><option>Asked for money before viewing</option><option>Photos do not match the house</option><option>Price is not real</option><option>Not the owner or agent</option><option>Landlord unreachable</option><option>Other</option></select><textarea name="m" rows="3" maxlength="400" placeholder="Details (optional)"></textarea>',"Send report");if(!v)return;await setDoc(doc(D,"reports",id+"_"+user.uid),{propertyId:id,propertyTitle:p.title,reason:v.r,details:v.m.slice(0,400),reporterId:user.uid,status:"open",createdAt:serverTimestamp()});toast("Report sent. Thank you.")},
  hide:async id=>{await up("listings",id,{status:"suspended"});log("suspend_listing",id)},res:id=>up("reports",id,{status:"resolved"}),
  boost:()=>supportWhatsApp?window.open(wa(supportWhatsApp,"Hello, I would like featured placement for my listing on Ruiru House Hunt."),"_blank"):toast("Featured placement is coming soon. Ask the admin."),
  seen:id=>up("enquiries",id,{status:"contacted"}),ver:id=>setV(id,true),sus:async id=>{const re=users.find(x=>x.id===id).active===false;await up("users",id,{active:re});if(!re)for(const p of mine.filter(x=>x.landlordId===id&&x.status==="approved"))await up("listings",p.id,{status:"suspended"});log(re?"reactivate":"suspend_user",id)}
};
document.addEventListener("click",async e=>{const b=e.target.closest("[data-act]");if(!b)return;if(b.tagName==="A"&&b.dataset.act==="go")e.preventDefault();try{await acts[b.dataset.act]?.(b.dataset.id)}catch(x){toast(x.code==="permission-denied"?"Not allowed. Check your email is verified, or you may have already done this.":x.code?x.code.replace("auth/","").replace(/-/g," "):x.message)}});
if(supportWhatsApp)document.body.insertAdjacentHTML("beforeend",`<a class="fab" target="_blank" rel="noopener" href="${wa(supportWhatsApp,"Hello Ruiru House Hunt, I need help finding a house.")}" aria-label="Chat on WhatsApp">💬</a>`);
render();
