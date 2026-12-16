// CUSTOMER WEBSITE — gunakan Firebase project yang SAMA dengan website admin.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, addDoc, getDocs, query, where, orderBy, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBTDbgFcErNbBpr5Kxu08GA5mt1Z8iZ_b8",
  authDomain: "rest-area-km150-tolcipali.firebaseapp.com",
  projectId: "rest-area-km150-tolcipali",
  storageBucket: "rest-area-km150-tolcipali.firebasestorage.app",
  messagingSenderId: "784251858167",
  appId: "1:784251858167:web:852542ef5214748fadb7f2",
  measurementId: "G-FW90JVDS3S"
};
const app=initializeApp(firebaseConfig), auth=getAuth(app), db=getFirestore(app);
const $=id=>document.getElementById(id);
const money=n=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(n||0));
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let user=null, units=[], selected=null, mode="login";
$("year").textContent=new Date().getFullYear();
function msg(id,text,ok=false){$(id).textContent=text;$(id).style.color=ok?"#13865b":"#b13c43"}
function friendly(e){return ({ "auth/email-already-in-use":"Email sudah terdaftar.","auth/invalid-email":"Format email tidak valid.","auth/weak-password":"Password minimal 8 karakter.","auth/invalid-credential":"Email atau password salah.","permission-denied":"Akses ditolak aturan keamanan Firebase."})[e.code]||e.message}
function authDialog(m){mode=m;$("authHeading").textContent=m==="register"?"Daftar Akun Customer":"Login Customer";$("nameWrap").hidden=m!=="register";$("authName").required=m==="register";$("authSubmit").textContent=m==="register"?"Buat Akun":"Login";$("authMessage").textContent="";$("authDialog").showModal()}
$("loginOpen").onclick=()=>authDialog("login");$("registerOpen").onclick=()=>authDialog("register");
$("authSwitch").onclick=()=>authDialog(mode==="register"?"login":"register");
document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
$("authForm").onsubmit=async e=>{e.preventDefault();msg("authMessage","Memproses...");try{let email=$("authEmail").value.trim(),pass=$("authPassword").value;if(mode==="register"){let c=await createUserWithEmailAndPassword(auth,email,pass);await setDoc(doc(db,"users",c.user.uid),{uid:c.user.uid,name:$("authName").value.trim(),email:c.user.email,createdAt:serverTimestamp()})}else{await signInWithEmailAndPassword(auth,email,pass)}$("authDialog").close();$("authForm").reset()}catch(err){msg("authMessage",friendly(err))}};
$("logout").onclick=()=>signOut(auth);$("myBookings").onclick=loadMyBookings;$("backCatalog").onclick=()=>{$("catalogPage").hidden=false;$("customerPage").hidden=true};
onAuthStateChanged(auth,async u=>{user=u;$("loginOpen").hidden=!!u;$("registerOpen").hidden=!!u;$("logout").hidden=!u;$("myBookings").hidden=!u;if(u){$("customerEmail").textContent=u.email}await loadUnits()});
async function loadUnits(){try{let s=await getDocs(query(collection(db,"units"),where("active","==",true)));units=s.docs.map(d=>({id:d.id,...d.data()}));renderUnits()}catch(e){$("unitGrid").innerHTML='<p class="muted">Katalog belum tersedia. Silakan coba kembali.</p>';console.error(e)}}
function renderUnits(){if(!units.length){$("unitGrid").innerHTML='<p class="muted">Belum ada unit tersedia. Silakan hubungi tim marketing.</p>';return}$("unitGrid").innerHTML=units.map(u=>`<article class="unit"><div class="unit-photo">${u.imageUrl?`<img src="${esc(u.imageUrl)}" alt="${esc(u.name)}">`:"🏬"}</div><div class="unit-body"><span class="tag">${esc(u.category||"Area Komersial")}</span><h3>${esc(u.name)}</h3><div class="meta">${Number(u.area||0)} m² · ${esc(u.floor||"Area Rest Area")}</div><p>${esc(u.description||"Hubungi marketing untuk informasi.")}</p><div class="price">${money(u.price)} <small>/ bulan</small></div><button class="btn primary" data-unit="${esc(u.id)}">Pilih & Booking</button></div></article>`).join("");$("unitGrid").querySelectorAll("[data-unit]").forEach(b=>b.onclick=()=>startBooking(b.dataset.unit))}
function startBooking(id){selected=units.find(x=>x.id===id);if(!user){authDialog("login");msg("authMessage","Login atau daftar dahulu untuk booking.");return}if(!selected)return;$("bookingUnitInfo").textContent=`${selected.name} · ${selected.area||"-"} m² · ${money(selected.price)}/bulan`;$("startDate").value=new Date().toISOString().slice(0,10);$("bookingMessage").textContent="";$("bookingDialog").showModal()}
$("bookingForm").onsubmit=async e=>{e.preventDefault();if(!user||!selected)return;let months=Number($("duration").value),start=$("startDate").value;if(!Number.isInteger(months)||months<1||months>120||!start){msg("bookingMessage","Periksa tanggal dan durasi.");return}let code="KM150-"+Date.now().toString(36).toUpperCase();try{await addDoc(collection(db,"bookings"),{bookingCode:code,userId:user.uid,customerEmail:user.email,unitId:selected.id,unitName:selected.name,startDate:start,durationMonths:months,monthlyPrice:Number(selected.price||0),estimatedTotal:Number(selected.price||0)*months,notes:$("bookingNotes").value.trim(),status:"Menunggu Verifikasi",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});$("bookingDialog").close();$("bookingForm").reset();alert("Permintaan booking terkirim. Kode: "+code);await loadMyBookings()}catch(err){msg("bookingMessage",friendly(err))}};
async function loadMyBookings(){if(!user)return authDialog("login");$("catalogPage").hidden=true;$("customerPage").hidden=false;$("customerBookingList").textContent="Memuat...";try{let s=await getDocs(query(collection(db,"bookings"),where("userId","==",user.uid),orderBy("createdAt","desc")));if(s.empty){$("customerBookingList").innerHTML='<p class="muted">Belum ada permintaan booking.</p>';return}$("customerBookingList").innerHTML=s.docs.map(d=>{let b=d.data();return `<article class="booking"><div><strong>${esc(b.bookingCode||d.id)} · ${esc(b.unitName)}</strong><small>${esc(b.startDate)} · ${b.durationMonths} bulan · Estimasi ${money(b.estimatedTotal)}</small></div><span class="status">${esc(b.status||"Diproses")}</span></article>`}).join("")}catch(e){$("customerBookingList").textContent=friendly(e)}}
