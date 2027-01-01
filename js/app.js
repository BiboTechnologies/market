import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getDatabase, ref, get, set, push, update, onValue } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  setPersistence,
  browserLocalPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
const firebaseConfig = {
  apiKey: "AIzaSyCi_hufIZTzsYtdPGQtvtmKmAkkrydmn_A",
  authDomain: "abbah-83a7b.firebaseapp.com",
  databaseURL: "https://abbah-83a7b-default-rtdb.firebaseio.com",
  projectId: "abbah-83a7b",
  storageBucket: "abbah-83a7b.appspot.com",
  messagingSenderId: "379729759051",
  appId: "1:379729759051:web:e75528d61b02d1e4f536ce",
  measurementId: "G-H41J2WMR6S"
};
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);
await setPersistence(auth, browserLocalPersistence);
const $ = id => document.getElementById(id);
let currentUser = null, marketer = {}, records = [], directory = [], stages = [], selectedContacts = new Set();
const categoryNames = {rider:"Boda boda rider",pregnant:"Pregnant woman",facility:"Medical facility",school:"School",company:"Company",church:"Church",patient:"Patient", stage: "Boda Boda Stage", other:"Other contact"};
const SMS_API_URL = "https://sanyu-sms-gateway.onrender.com/send-sms";
const WHATSAPP_CHECK_API_URL = "https://YOUR-RENDER-SERVICE.onrender.com/api/whatsapp/check";






function toast(message, type="info") {
  const host = $("toastHost"); if (!host) return;
  const el = document.createElement("div"); el.className = `toast ${type}`; el.textContent = message; host.append(el); setTimeout(()=>el.remove(),4200);
}
function loading(show, message="Please wait…") { const node=$("loadingOverlay"); if(!node)return; node.classList.toggle("hidden",!show); if($("loadingText"))$("loadingText").textContent=message; }
function normalizePhone(value="") { let n=String(value).replace(/\D/g,""); if(n.startsWith("00"))n=n.slice(2); if(n.startsWith("0")&&n.length===10)n="256"+n.slice(1); else if(n.length===9)n="256"+n; return n; }
function displayPhone(value="") { const n=normalizePhone(value); return n.length===12?`+${n.slice(0,3)} ${n.slice(3,6)} ${n.slice(6,9)} ${n.slice(9)}`:value||"—"; }
function safe(value="") { return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function dateText(value) {
    if (!value) return "Not recorded";

    let date;

    if (typeof value === "number" || /^\d+$/.test(String(value))) {
        date = new Date(Number(value));
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) return "Not recorded";

    return date.toLocaleString("en-UG", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}
function recordMarkup(r) {
    const type = r.kind === "contact"
        ? (r.category || "other")
        : (r.kind || r.category || "other");

    const name = r.fullName || r.facilityName || r.name ||
        r.organisationName || r.organizationName ||
        r.schoolName || r.companyName || r.churchName ||
        "Unnamed record";

    const phone = r.phone || r.phoneNormalized || r.contact ||
        r.facilityContact || r.contactPhone || r.mobile || "";

    const normalizedPhone = normalizePhone(phone);
    const callNumber = String(phone).replace(/[^\d+]/g, "");

    const person = r.contactPerson || r.ownerName ||
        r.facilityOwnerName || r.personName || r.chairmanName || "";

    const email = r.email || r.contactEmail || "";

    const location = [
        r.location, r.address, r.area, r.village,
        r.subCounty, r.district
    ].filter(Boolean).join(" · ");

    const stage = r.stageName || "";
    const nationalId = r.nationalId || r.clientNationalId || "";
    const patientId = r.patientId || r.id && r.kind === "patient" ? (r.patientId || r.id) : "";
    const notes = r.notes || r.description || "";

    const registeredDate = dateText(
        r.registeredAt || r.createdAt || r.dateRegistered
    );

    const details = [
        ["Phone", phone ? displayPhone(phone) : "Not provided"],
        ["Contact person", person],
        ["Email", email],
        ["Location", location],
        ["Boda stage", stage],
        ["National ID", nationalId],
        ["Patient ID", patientId],
        ["Notes", notes],
        ["Date registered", registeredDate]
    ].filter(([label, value]) =>
        value !== "" && value !== null && value !== undefined
    );

    return `
    <article class="record-row">

        <div class="record-heading">
            <span class="record-avatar">
                ${safe(String(name).charAt(0).toUpperCase())}
            </span>

            <div class="record-title">
                <strong>${safe(name)}</strong>
                <span class="record-category">
                    ${safe(categoryNames[type] || type)}
                </span>
            </div>
        </div>

        <div class="record-details">
            ${details.map(([label, value]) => `
                <div class="record-detail">
                    <strong>${safe(label)}</strong>
                    <span>${safe(String(value))}</span>
                </div>
            `).join("")}
        </div>

        <div class="record-actions">
            ${phone ? `
                <a href="tel:${safe(callNumber)}" class="record-call">
                    <i class="fa-solid fa-phone"></i> Call
                </a>
            ` : ""}

            ${normalizedPhone.length === 12 ? `
                <a href="https://wa.me/${normalizedPhone}"
                   target="_blank" rel="noopener" class="record-whatsapp">
                    <i class="fa-brands fa-whatsapp"></i> WhatsApp
                </a>
            ` : ""}
        </div>

    </article>`;
}

function showView(name) { document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id===`view-${name}`)); document.querySelectorAll(".nav-item[data-view-link]").forEach(b=>b.classList.toggle("active",b.dataset.viewLink===name)); if(name==="registrations")renderRegistrations(); if(name==="facilities")renderDirectory(); window.scrollTo({top:0,behavior:"smooth"}); }
function authRedirect() { if(location.pathname.endsWith("index.html")||location.pathname==="/")location.href="facilities.html"; }

// Authentication page: login, create account and password recovery.
if($("loginForm")) {
  onAuthStateChanged(auth,user=>{if(user)location.href="facilities.html";});
  $("showCreateAccount")?.addEventListener("click",()=>{$("loginPane").classList.add("hidden");$("createPane").classList.remove("hidden");});
  $("showLogin")?.addEventListener("click",()=>{$("createPane").classList.add("hidden");$("loginPane").classList.remove("hidden");});
  $("loginForm").addEventListener("submit",async e=>{e.preventDefault();loading(true,"Signing in…");try{await signInWithEmailAndPassword(auth,$("loginEmail").value.trim(),$("loginPassword").value);location.href="facilities.html";}catch(err){loading(false);toast(authError(err),"error");}});
  $("createAccountForm")?.addEventListener("submit",async e=>{e.preventDefault();const name=$("accountName").value.trim(),phone=normalizePhone($("accountPhone").value),email=$("accountEmail").value.trim().toLowerCase(),password=$("accountPassword").value;if(password!==$("accountConfirm").value)return toast("Passwords do not match.","error");if(phone.length!==12||!phone.startsWith("256"))return toast("Enter a valid Ugandan phone number.","error");loading(true,"Creating account…");try{const cred=await createUserWithEmailAndPassword(auth,email,password);await set(ref(db,`bodaProgram/marketers/${cred.user.uid}`),{uid:cred.user.uid,fullName:name,phone,email,status:"active",createdAt:Date.now()});location.href="facilities.html";}catch(err){loading(false);toast(authError(err),"error");}});
  $("forgotPasswordBtn")?.addEventListener("click",async()=>{const email=$("loginEmail").value.trim();if(!email)return toast("Enter your email address first.","error");try{await sendPasswordResetEmail(auth,email);toast("Password reset email sent.","success");}catch(err){toast(authError(err),"error");}});
}
function authError(err){const map={"auth/user-not-found":"No account was found with that email.","auth/wrong-password":"Incorrect email or password.","auth/invalid-credential":"Incorrect email or password.","auth/email-already-in-use":"That email already has an account.","auth/weak-password":"Choose a stronger password (at least 6 characters).","auth/invalid-email":"Enter a valid email address.","auth/too-many-requests":"Too many attempts. Try again later."};return map[err.code]||err.message||"Something went wrong. Please try again.";}

// Main workspace and standalone profile share the same authentication and profile logic.
const isWorkspace = !!$("view-home"), isProfilePage = !!$("profileForm") && !isWorkspace;
if(isWorkspace||isProfilePage){
  onAuthStateChanged(auth,async user=>{if(!user){location.href="index.html";return;}currentUser=user;await loadMarketer();if(isWorkspace){await loadWorkspaceData();} });
}
async function loadMarketer(){if(!currentUser)return;try{const snap=await get(ref(db,`bodaProgram/marketers/${currentUser.uid}`));marketer=snap.exists()?snap.val():{fullName:currentUser.displayName||"Marketer",phone:"",email:currentUser.email};fillProfile();}catch(e){console.error(e);}}
function fillProfile(){const name=marketer.fullName||"Marketer",parts=name.trim().split(/\s+/);const initials=(parts[0]?.[0]||"M")+(parts.length>1?parts.at(-1)[0]:"");if($("profileName"))$("profileName").textContent=name;if($("profileInitials"))$("profileInitials").textContent=initials.toUpperCase();if($("profileEmail"))$("profileEmail").textContent=currentUser?.email||marketer.email||"";if($("profileFullName"))$("profileFullName").value=name;if($("profilePhone"))$("profilePhone").value=marketer.phone||"";if($("profileEmailInput"))$("profileEmailInput").value=currentUser?.email||marketer.email||"";if($("welcomeName"))$("welcomeName").textContent=`Welcome back, ${name}.`;const hour=new Date().getHours();if($("greetingTitle"))$("greetingTitle").textContent=hour<12?"Good morning":hour<17?"Good afternoon":"Good evening";}
$("profileForm")?.addEventListener("submit",async e=>{e.preventDefault();if(!currentUser)return;const fullName=$("profileFullName").value.trim(),phone=normalizePhone($("profilePhone").value);if(phone.length!==12||!phone.startsWith("256"))return toast("Enter a valid Ugandan phone number.","error");try{await update(ref(db,`bodaProgram/marketers/${currentUser.uid}`),{fullName,phone,updatedAt:Date.now()});marketer={...marketer,fullName,phone};fillProfile();toast("Profile updated.","success");}catch(err){console.error(err);toast("Could not update profile.","error");}});
async function logout(){try{await signOut(auth);location.href="index.html";}catch(e){toast("Could not sign out.","error");}}
$("logoutBtn")?.addEventListener("click",logout);$("headerProfile")?.addEventListener("click",()=>showView("profile"));


// ======================================================
// LOAD ALL OUTREACH RECORDS FROM FIREBASE
// Facilities directory must show records from all marketers.
// ======================================================

function normalizeCategory(value, sourcePath) {
    if (sourcePath === "bodaProgram/facilities") return "facility";
    if (sourcePath === "bodaProgram/riders") return "rider";
    if (sourcePath === "bodaProgram/pregnantWomen") return "pregnant";

    const valueText = String(value || "other")
        .toLowerCase()
        .trim()
        .replace(/[_-]/g, " ");

    const aliases = {
        "medical facility": "facility",
        "health facility": "facility",
        "hospital": "facility",
        "clinic": "facility",
        "health centre": "facility",
        "health center": "facility",
        "medical centre": "facility",
        "medical center": "facility",

        "school": "school",
        "company": "company",
        "church": "church",
        "boda boda": "rider",
        "boda rider": "rider",
        "rider": "rider",
        "pregnant woman": "pregnant",
        "patient": "pregnant",
        "individual": "other",
        "organisation": "other",
        "organization": "other",
        "other contact": "other"
    };

    return aliases[valueText] || valueText || "other";
}


function normalizeDirectoryRecord(r) {
    const kind = r.kind === "contact"
        ? (r.category || "other")
        : (r.kind || r.category || "other");

    return {
        ...r,

        key: `${r.sourcePath}/${r.id}`,
        id: r.id,
        kind,

        name:
            r.fullName ||
            r.facilityName ||
            r.name ||
            r.organisationName ||
            r.organizationName ||
            r.schoolName ||
            r.companyName ||
            r.churchName ||
            "Unnamed contact",

        person:
            r.contactPerson ||
            r.ownerName ||
            r.facilityOwnerName ||
            r.personName ||
            "",

        phone:
            r.phone ||
            r.phoneNormalized ||
            r.contact ||
            r.facilityContact ||
            r.contactPhone ||
            r.mobile ||
            "",

        email: r.email || r.contactEmail || "",

        location: [
            r.location,
            r.address,
            r.area,
            r.village,
            r.subCounty,
            r.district
        ].filter(Boolean).join(" · "),

        date: r.registeredAt || r.createdAt || r.dateRegistered || 0
    };
}



async function loadWorkspaceData() {
    const collections = [
        {
            kind: "rider",
            path: "bodaProgram/riders"
        },
        {
            kind: "pregnant",
            path: "bodaProgram/pregnantWomen"
        },
        {
            kind: "facility",
            path: "bodaProgram/facilities"
        },
        {
            kind: "contact",
            path: "bodaProgram/contacts"
        },
        {
            kind: "stage",
            path: "bodaProgram/stages"
        }
    ];

    try {
        // Load all outreach collections from Firebase.
        const results = await Promise.all(
            collections.map(async collection => {
                const snapshot = await get(ref(db, collection.path));
                const items = [];

                if (snapshot.exists()) {
                    snapshot.forEach(child => {
                        const data = child.val() || {};

                        items.push({
                            ...data,
                            id: child.key,
                            kind: collection.kind,
                            sourcePath: collection.path
                        });
                    });
                }

                console.log(
                    `[SANYU] ${collection.path}: ${items.length} records`
                );

                return items;
            })
        );

        // Separate the loaded collections.
        const [
            riders,
            pregnantWomen,
            facilities,
            contacts,
            stageRecords
        ] = results;

        // Combine all outreach registrations, including stages.
        const allRecords = [
            ...riders,
            ...pregnantWomen,
            ...facilities,
            ...contacts,
            ...stageRecords
        ];

        // Load patient outreach contacts.
        // Only selected contact details are mapped for the directory.// Load all patient outreach contacts and identify excluded records.
const patientDirectoryRecords = [];

let patientTotal = 0;
let missingName = 0;
let missingPhone = 0;
let invalidPhone = 0;
let validPhone = 0;

try {
    const patientSnapshot = await get(ref(db, "patients"));

    if (patientSnapshot.exists()) {
        patientSnapshot.forEach(child => {
            patientTotal++;

            const p = child.val() || {};
            const name = String(p.name || "").trim();
            const phone = String(p.parents || "").trim();
            const normalized = normalizePhone(phone);

            if (!name) missingName++;
            if (!phone) missingPhone++;

            if (phone && normalized.length !== 12) {
                invalidPhone++;
            }

            if (normalized.length === 12) {
                validPhone++;
            }

            if (!name || !phone) return;

            patientDirectoryRecords.push({
                id: child.key,
                patientId: p.patientId || child.key,
                kind: "patient",
                sourcePath: "patients",
                fullName: name,
                phone: phone,
                nextOfKin: p.nok || "",
                location: p.residence || "",
                registeredAt: p.registrationDate || 0
            });
        });
    }

    console.table({
        TotalPatients: patientTotal,
        MissingNames: missingName,
        MissingPhones: missingPhone,
        InvalidPhones: invalidPhone,
        ValidPhones: validPhone,
        AddedToDirectory: patientDirectoryRecords.length
    });

} catch (error) {
    console.warn("[SANYU] Patient contacts could not be loaded:", error);
}

        // Registrations attributed to the logged-in marketer.
        records = allRecords
            .filter(item =>
                !item.marketerId ||
                item.marketerId === currentUser.uid
            )
            .sort((a, b) =>
                Number(b.registeredAt || b.createdAt || 0) -
                Number(a.registeredAt || a.createdAt || 0)
            );

        // Build the messaging directory.
        // Stages are excluded because they are not SMS recipients.
        directory = [
            ...allRecords
                .filter(item => item.kind !== "stage")
                .map(normalizeDirectoryRecord),
            ...patientDirectoryRecords.map(normalizeDirectoryRecord)
        ]
        .filter(item => item.name !== "Unnamed contact")
        .filter((item, index, list) =>
            list.findIndex(other => other.key === item.key) === index
        )
        .sort((a, b) =>
            new Date(b.date || 0).getTime() -
            new Date(a.date || 0).getTime()
        );

        // Use the same stage records for the rider registration dropdown.
        stages = [...stageRecords].sort((a, b) =>
            (a.stageName || "").localeCompare(b.stageName || "")
        );

        // Refresh dashboard and registration interfaces.
        console.log("[SANYU] Total Firebase records:", allRecords.length);
        console.log("[SANYU] Riders:", riders.length);
        console.log("[SANYU] Pregnant women:", pregnantWomen.length);
        console.log("[SANYU] Facilities:", facilities.length);
        console.log("[SANYU] Stages:", stages.length);
        console.log("[SANYU] Patient contacts:", patientDirectoryRecords.length);
        console.log("[SANYU] Directory records:", directory.length);

       populateStageSelect();
renderDashboard();
renderRegistrations();
renderDirectory();
renderStages();


    } catch (error) {
        console.error(
            "[SANYU] Firebase loading error:",
            error
        );

        toast(
            "Could not load records. Check Firebase access and connection.",
            "error"
        );
    }
}

function populateStageSelect(){const s=$("recordStage");if(!s)return;s.innerHTML='<option value="">Select a boda stage</option>'+stages.filter(x=>x.status!=="inactive").map(x=>`<option value="${safe(x.id)}">${safe(x.stageName||"Unnamed stage")}${x.area?` — ${safe(x.area)}`:""}</option>`).join("");}

function renderDashboard() {
    if ($("statRegistrations")) {
        $("statRegistrations").textContent = records.length;
    }

    if ($("statRiders")) {
        $("statRiders").textContent =
            records.filter(x => x.kind === "rider").length;
    }

    if ($("statPregnant")) {
        $("statPregnant").textContent =
            records.filter(x => x.kind === "pregnant").length;
    }

    if ($("statOrganisations")) {
        $("statOrganisations").textContent =
            records.filter(x =>
                ["facility", "school", "company", "church", "other", "contact"].includes(x.kind) ||
                (x.kind === "contact" && ["school", "company", "church"].includes(x.category))
            ).length;
    }

    const host = $("recentRegistrations");

    if (host) {
        host.innerHTML = records
            .slice(0, 5)
            .map(recordMarkup)
            .join("") ||
            '<div class="empty-state">No registrations yet. Use Register to add your first record.</div>';
    }
}
let smsCampaignHistory = [];

// Dynamic registration form: fields and Firebase destination depend on chosen type.
const registrationConfig={
 rider:{title:"Register boda boda rider",help:"Add a rider to the community outreach programme.",name:"Rider's full name",person:false,email:false,location:false,national:true,stage:true,notes:false,collection:"bodaProgram/riders"},
 pregnant:{title:"Register pregnant woman",help:"Register a maternal outreach contact.",name:"Full name",person:false,email:false,location:false,national:false,stage:false,notes:false,collection:"bodaProgram/pregnantWomen"},
 facility:{title:"Register medical facility",help:"Add a clinic, hospital or other health facility.",name:"Facility name",person:true,email:true,location:true,national:false,stage:false,notes:true,collection:"bodaProgram/facilities"},
 school:{title:"Register school",help:"Add a school and its main contact person.",name:"School name",person:true,email:true,location:true,national:false,stage:false,notes:true,collection:"bodaProgram/contacts"},
 company:{title:"Register company",help:"Add a company and its representative.",name:"Company name",person:true,email:true,location:true,national:false,stage:false,notes:true,collection:"bodaProgram/contacts"},
 church:{title:"Register church",help:"Add a church and its leader or contact person.",name:"Church name",person:true,email:true,location:true,national:false,stage:false,notes:true,collection:"bodaProgram/contacts"},
stage:{title:"Register boda boda stage",help:"Add a boda boda stage and its chairperson.",name:"Stage name",person:true,email:false,location:true,district:true,national:false,stage:false,notes:true,collection:"bodaProgram/stages"},
 other:{title:"Register other contact",help:"Add an individual or community organisation.",name:"Name / organisation",person:true,email:true,location:true,national:false,stage:false,notes:true,collection:"bodaProgram/contacts"}
};
function setRegistrationType(type){const c=registrationConfig[type]||registrationConfig.rider;$("selectedRegistrationType").value=type;$("registrationHeading").textContent=c.title;$("registrationHelp").textContent=c.help;$("nameLabel").textContent=c.name;for(const [id,show] of [["nationalIdField",c.national],["stageField",c.stage],["contactPersonField",c.person],["emailField",c.email],["locationField",c.location],["districtField",!!c.district],["notesField",c.notes]])$(id).classList.toggle("hidden",!show);$("recordStage").required=c.stage;document.querySelectorAll("[data-register-type]").forEach(b=>b.classList.toggle("active",b.dataset.registerType===type));}
document.querySelectorAll("[data-register-type]").forEach(b=>b.addEventListener("click",()=>setRegistrationType(b.dataset.registerType)));$("resetRegistration")?.addEventListener("click",()=>setTimeout(()=>setRegistrationType($("selectedRegistrationType").value),0));
$("unifiedRegistrationForm")?.addEventListener("submit",async e=>{e.preventDefault();if(!currentUser)return toast("Please sign in again.","error");const type=$("selectedRegistrationType").value,c=registrationConfig[type],name=$("recordName").value.trim(),phone=normalizePhone($("recordPhone").value),contactPerson=$("recordContactPerson").value.trim(),email=$("recordEmail").value.trim(),locationText=$("recordLocation").value.trim(),notes=$("recordNotes").value.trim();if(!name)return toast("Enter a name.","error");if(phone.length!==12||!phone.startsWith("256"))return toast("Enter a valid Ugandan phone number.","error");let stage=null;if(type==="rider"){stage=stages.find(s=>s.id===$("recordStage").value);if(!stage)return toast("Select a valid boda boda stage.","error");}
  loading(true,"Saving registration…");try{if(type==="rider"||type==="pregnant"){const existing=await get(ref(db,`bodaProgram/phoneIndex/${phone}`));if(existing.exists()){loading(false);return toast("This phone number is already registered.","error");}}const node=push(ref(db,c.collection)),id=node.key,base={marketerId:currentUser.uid,marketerName:marketer.fullName||currentUser.email,registeredAt:Date.now(),status:"registered"};let data;
    if(type==="rider")data={...base,riderId:id,fullName:name,phone,phoneNormalized:phone,nationalId:$("recordNationalId").value.trim(),stageId:stage.id,stageName:stage.stageName||""};
    else if(type==="pregnant")data={...base,registrationId:id,fullName:name,phone,phoneNormalized:phone,arrived:false,arrivedAt:null,paymentConfirmed:false,paymentConfirmedAt:null,approved:false,approvedAt:null,approvedBy:null};
    else if(type==="facility")data={...base,facilityId:id,facilityName:name,contact:phone,phone,phoneNormalized:phone,ownerName:contactPerson,contactPerson,email,location:locationText,notes};
    else if(type==="stage")data={...base,stageId:id,stageName:name,chairmanName:contactPerson,chairmanPhone:phone,phone,phoneNormalized:phone,location:locationText,area:locationText,district:$("recordDistrict")?.value.trim()||"",notes};
else data={...base,contactId:id,name,category:type,contactPerson,phone,phoneNormalized:phone,email,location:locationText,notes};
    await set(node,data);
    if(type==="rider"||type==="pregnant")await set(ref(db,`bodaProgram/phoneIndex/${phone}`),{registrationId:id,type});
    e.currentTarget.reset();setRegistrationType(type);await loadWorkspaceData();loading(false);toast(`${categoryNames[type]} saved successfully.`,"success");
  }catch(err){console.error(err);loading(false);toast("Could not save this registration. Check Firebase permissions.","error");}
});
function renderRegistrations(){const host=$("registrationRecords");if(!host)return;const q=($("registrationSearch")?.value||"").toLowerCase().trim(),filter=$("registrationFilter")?.value||"all";const list=records.filter(r=>{const type=r.kind==="contact"?(r.category||"other"):r.kind;const name=r.stageName||r.fullName||r.facilityName||r.name||"";return(filter==="all"||filter===type)&&`${name} ${r.phone||r.contact||""}`.toLowerCase().includes(q);});host.innerHTML=list.map(recordMarkup).join("")||'<div class="empty-state">No registrations match your search.</div>';}
$("registrationSearch")?.addEventListener("input",renderRegistrations);$("registrationFilter")?.addEventListener("change",renderRegistrations);

// Directory is populated from the same Firebase collections as registrations; no duplicate entry is needed.

function renderDirectory() {
    const host = $("directoryRecords");
    if (!host) return;

    const q = ($("directorySearch")?.value || "")
        .toLowerCase()
        .trim();

    const filter = $("directoryFilter")?.value || "all";

    const list = directory.filter(r => {
        const searchable = [
            r.name,
            r.person,
            r.phone,
            r.email,
            r.location,
            r.notes,
            r.marketerName
        ].join(" ").toLowerCase();

        return (
            (filter === "all" || r.kind === filter) &&
            searchable.includes(q)
        );
    });

    if ($("directoryTotal"))
        $("directoryTotal").textContent = directory.length;

    if ($("directoryFacilities"))
        $("directoryFacilities").textContent =
            directory.filter(r => r.kind === "facility").length;

    if ($("directoryOrganisations"))
        $("directoryOrganisations").textContent =
            directory.filter(r =>
                ["school", "company", "church", "other"].includes(r.kind)
            ).length;

    host.innerHTML = list.map(r => `
        <div class="directory-full-card">

            <div class="directory-select">
                <input
                    class="directory-check"
                    type="checkbox"
                    data-key="${safe(r.key)}"
                    ${selectedContacts.has(r.key) ? "checked" : ""}
                    ${normalizePhone(r.phone).length !== 12 ? "disabled" : ""}
                >
                <span>Select contact</span>
            </div>

            ${recordMarkup(r)}

        </div>
    `).join("") || `
        <div class="empty-state">
            No contacts found.
        </div>
    `;

    document.querySelectorAll(".directory-check").forEach(c => {
        c.addEventListener("change", () => {
            if (c.checked) {
                selectedContacts.add(c.dataset.key);
            } else {
                selectedContacts.delete(c.dataset.key);
            }

            updateSelectedCount();
        });
    });

    const selectAll = $("selectAllContacts");

if (selectAll) {
    const validContacts = list.filter(
        r => normalizePhone(r.phone).length === 12
    );

    const allSelected = validContacts.length > 0 &&
        validContacts.every(r => selectedContacts.has(r.key));

    if (selectAll.type === "checkbox") {
        selectAll.checked = allSelected;
        selectAll.indeterminate =
            validContacts.some(r => selectedContacts.has(r.key)) &&
            !allSelected;
    } else {
        selectAll.classList.toggle("is-selected", allSelected);
        selectAll.setAttribute("aria-pressed", String(allSelected));
        selectAll.innerHTML = allSelected
            ? '<i class="fa-solid fa-check-double"></i> Deselect All'
            : '<i class="fa-solid fa-users"></i> Select All';
    }
}
    updateSelectedCount();
}
function updateSelectedCount(){const n=selectedContacts.size;if($("selectedContactCount"))$("selectedContactCount").textContent=`${n} selected`;}
$("directorySearch")?.addEventListener("input",renderDirectory);$("directoryFilter")?.addEventListener("change",renderDirectory);$("selectAllContacts")?.addEventListener("change",e=>{const q=($("directorySearch")?.value||"").toLowerCase(),filter=$("directoryFilter")?.value||"all";directory.filter(r=>(filter==="all"||r.kind===filter)&&`${r.name} ${r.person} ${r.phone} ${r.location}`.toLowerCase().includes(q)).forEach(r=>{if(normalizePhone(r.phone).length===12){if(e.target.checked)selectedContacts.add(r.key);else selectedContacts.delete(r.key);}});renderDirectory();});$("clearSelection")?.addEventListener("click",()=>{selectedContacts.clear();renderDirectory();});
$("bulkMessage")?.addEventListener("input",()=>{$("messageCount").textContent=`${$("bulkMessage").value.length} / 1000 characters`;});
$("checkWhatsApp")?.addEventListener("click",async()=>{const recipients=directory.filter(r=>selectedContacts.has(r.key)&&normalizePhone(r.phone).length===12);if(!recipients.length)return toast("Select at least one valid contact.","error");if(WHATSAPP_CHECK_API_URL.includes("YOUR-RENDER-SERVICE"))return toast("WhatsApp number checking needs a secure WhatsApp Business API backend. The browser cannot verify account registration by itself.","error");try{loading(true,"Checking WhatsApp numbers…");const response=await fetch(WHATSAPP_CHECK_API_URL,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({phoneNumbers:recipients.map(r=>normalizePhone(r.phone))})});const result=await response.json();loading(false);$("messageResults").textContent=response.ok?JSON.stringify(result):result.message||"WhatsApp check failed.";toast(response.ok?"WhatsApp check completed.":"WhatsApp check failed.",response.ok?"success":"error");}catch(err){loading(false);toast("Could not reach the WhatsApp checking service.","error");}});
$("sendWhatsApp")?.addEventListener("click",()=>{const msg=$("bulkMessage").value.trim();if(!msg)return toast("Write a message first.","error");const recipients=directory.filter(r=>selectedContacts.has(r.key)&&normalizePhone(r.phone).length===12);if(!recipients.length)return toast("Select at least one valid contact.","error");const links=recipients.map(r=>`<a target="_blank" rel="noopener" href="https://wa.me/${normalizePhone(r.phone)}?text=${encodeURIComponent(msg)}">Open chat with ${safe(r.name)} (${safe(displayPhone(r.phone))})</a>`);$("messageResults").innerHTML=`<p class="helper-note">Open each WhatsApp chat and press Send. WhatsApp does not allow this page to send messages silently.</p><div class="wa-link-list">${links.join("")}</div>`;toast(`${recipients.length} WhatsApp chat link(s) prepared.`,"success");});



$("sendSms")?.addEventListener("click", async () => {
    const msg = $("bulkMessage").value.trim();

    // Validate and remove duplicate numbers.
    const seenPhones = new Set();

    const recipients = directory
        .filter(r => selectedContacts.has(r.key))
        .map(r => ({
            name: r.name || r.fullName || "Contact",
            phone: normalizePhone(r.phone)
        }))
        .filter(r => {
            if (r.phone.length !== 12 || seenPhones.has(r.phone)) {
                return false;
            }

            seenPhones.add(r.phone);
            return true;
        });

    if (!msg || !recipients.length) {
        return toast("Select contacts and write a message first.", "error");
    }

    const user = auth.currentUser;

    if (!user) {
        return toast("Please log in first.", "error");
    }

    const sendButton = $("sendSms");

    if (sendButton?.disabled) return;

    const batchSize = 100;
    const totalBatches = Math.ceil(recipients.length / batchSize);

    // Preview before queuing.
    const recipientPreview = recipients
        .slice(0, 10)
        .map((r, i) => `${i + 1}. ${r.name} - ${r.phone}`)
        .join("\n");

    const preview =
        "SANYU HOSPITAL SMS CAMPAIGN\n\n" +
        "Unique recipients: " + recipients.length + "\n" +
        "Batch size: " + batchSize + "\n" +
        "Total batches: " + totalBatches + "\n\n" +
        "MESSAGE:\n" + msg + "\n\n" +
        "FIRST 10 RECIPIENTS:\n" + recipientPreview +
        (recipients.length > 10
            ? `\n...and ${recipients.length - 10} more recipients.`
            : "") +
        "\n\nQueue this campaign for sending?";

    if (!confirm(preview)) return;

    sendButton.disabled = true;

    try {
        loading(true, "Queuing SMS campaign...");

        const idToken = await user.getIdToken();

        const campaignURL =
            SMS_API_URL.replace(/\/send-sms\/?$/, "") + "/campaigns";

        // Submit campaign to the background gateway.
        const response = await fetch(campaignURL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${idToken}`
            },
            body: JSON.stringify({
                message: msg,
                recipients: recipients.map(r => r.phone)
            })
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error("Invalid response from SMS gateway.");
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "Campaign could not be queued."
            );
        }

        // Attach existing frontend history information.
        const campaignRef = ref(
            db,
            `bodaProgram/smsCampaigns/${result.campaignId}`
        );

        try {
            await update(campaignRef, {
                message: msg,
                recipientCount: recipients.length,
                recipients: recipients.map(r => ({
                    ...r,
                    status: "queued"
                })),
                provider: "Africa's Talking",
                batchSize,
                totalBatches,
                marketerId: user.uid,
                marketerName: marketer?.fullName || user.email
            });
        } catch (historyError) {
            console.error("Campaign history details error:", historyError);
        }

        // Refresh campaign history.
        try {
            await loadSmsCampaignHistory();
        } catch (historyError) {
            console.error("Campaign history refresh error:", historyError);
        }

        selectedContacts.clear();
        renderDirectory();

        $("bulkMessage").value = "";

        toast(
            `Campaign queued! ${result.recipients} recipients in ${result.batches} batches.`,
            "success"
        );

    } catch (err) {
        console.error("SMS campaign error:", err);

        toast(
            err.message || "Could not queue SMS campaign.",
            "error"
        );

    } finally {
        loading(false);
        sendButton.disabled = false;
    }
});






async function loadSmsCampaignHistory() {
    const host = $("smsCampaignHistory");
    const button = $("loadSmsHistory");

    if (!host) return;

    try {
        if (button) {
            button.disabled = true;
            button.innerHTML =
                '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
        }

        host.innerHTML =
            '<div class="empty-state">Loading SMS campaign history...</div>';

        const snapshot = await get(
            ref(db, "bodaProgram/smsCampaigns")
        );

        smsCampaignHistory = [];

        if (snapshot.exists()) {
            snapshot.forEach(child => {
                smsCampaignHistory.push({
                    id: child.key,
                    ...child.val()
                });
            });
        }

        smsCampaignHistory.sort(
            (a, b) => Number(b.createdAt || 0) -
                      Number(a.createdAt || 0)
        );

        // Get latest progress from the SMS gateway.
        const user = auth.currentUser;

        if (user) {
            const token = await user.getIdToken();

            const campaignURL =
                SMS_API_URL.replace(/\/send-sms\/?$/, "") + "/campaigns";

            const activeCampaigns = smsCampaignHistory.filter(c =>
                ["queued", "sending"].includes(c.status) &&
                c.createdBy === user.uid
            );

            for (const campaign of activeCampaigns) {
                try {
                    const response = await fetch(
                        `${campaignURL}/${encodeURIComponent(campaign.id)}`,
                        {
                            headers: {
                                "Authorization": `Bearer ${token}`
                            }
                        }
                    );

                    if (!response.ok) continue;

                    const progress = await response.json();

                    if (progress.success) {
                        Object.assign(campaign, progress);
                    }

                } catch (error) {
                    console.error(
                        "Campaign progress error:",
                        campaign.id,
                        error
                    );
                }
            }
        }

        renderSmsCampaignHistory();

        if (button) {
            button.innerHTML =
                '<i class="fa-solid fa-rotate"></i> Refresh History';
        }

    } catch (error) {
        console.error("SMS HISTORY ERROR:", error);

        host.innerHTML = `
            <div class="empty-state">
                <strong>SMS History Error</strong>
                <p>${String(error.code || "Unknown error")}</p>
                <p>${String(error.message || error)}</p>
            </div>
        `;

        if (button) {
            button.textContent = "Retry Loading";
        }

    } finally {
        if (button) button.disabled = false;
    }
}

$("loadSmsHistory")?.addEventListener("click", () => {
    loadSmsCampaignHistory();
});


function renderSmsCampaignHistory() {
    const host = $("smsCampaignHistory");
    if (!host) return;

    const query = ($("smsHistorySearch")?.value || "")
        .toLowerCase()
        .trim();

    const escapeHtml = value => String(value ?? "").replace(
        /[&<>"']/g,
        char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]
    );

    const statusLabel = status => ({
        queued: "Queued",
        sending: "Sending",
        completed: "Completed",
        partially_submitted: "Partially submitted",
        review_required: "Review required",
        failed: "Failed",
        unknown: "Unknown"
    }[status] || status || "Unknown");

    const campaigns = smsCampaignHistory.filter(c =>
        `${c.message || ""} ${c.marketerName || ""}`
            .toLowerCase()
            .includes(query)
    );

    if (!campaigns.length) {
        host.innerHTML =
            '<div class="empty-state">No SMS campaigns found.</div>';
        return;
    }

    host.innerHTML = campaigns.map(c => {
        const date = c.createdAt
            ? new Date(c.createdAt).toLocaleString()
            : "Date unavailable";

        const recipients = Array.isArray(c.recipients)
            ? c.recipients
            : [];

        const total = Number(c.totalBatches || 0);
        const submitted = Number(c.submittedBatches || 0);
        const queued = Number(c.queuedBatches || 0);
        const sending = Number(c.sendingBatches || 0);
        const unknown = Number(c.unknownBatches || 0);
        const failed = Number(c.failedBatches || 0);

        const progress = total
            ? Math.round((submitted / total) * 100)
            : 0;

        const batches = Array.isArray(c.batches)
            ? c.batches
            : [];

        return `
            <details class="sms-history-item">
                <summary>
                    <strong>${escapeHtml(date)}</strong>
                    <span>
                        ${Number(c.recipientCount || c.totalRecipients || recipients.length)}
                        recipients
                    </span>
                    <span>${escapeHtml(statusLabel(c.status))}</span>
                </summary>

                <div class="sms-history-content">

                    <p><strong>Message:</strong></p>
                    <p>${escapeHtml(c.message || "")}</p>

                    <p><strong>Sent by:</strong>
                    ${escapeHtml(c.marketerName || "Unknown")}</p>

                    <p><strong>Campaign progress:</strong></p>

                    <div>
                        ${submitted} of ${total} batches submitted
                        (${progress}%)
                    </div>

                    <div style="
                        height:8px;
                        background:#e5e7eb;
                        border-radius:20px;
                        overflow:hidden;
                        margin:8px 0 12px;
                    ">
                        <div style="
                            height:100%;
                            width:${progress}%;
                            background:#16a34a;
                            border-radius:20px;
                        "></div>
                    </div>

                    <div class="sms-progress-summary">
                        <span>Submitted: ${submitted}</span>
                        <span>Queued: ${queued}</span>
                        <span>Sending: ${sending}</span>
                        <span>Unknown: ${unknown}</span>
                        <span>Failed: ${failed}</span>
                    </div>

                    ${batches.length ? `
                        <p><strong>Batch details:</strong></p>
                        <div class="sms-history-recipients">
                            ${batches.map(b => `
                                <div>
                                    Batch ${escapeHtml(b.id)}:
                                    ${escapeHtml(statusLabel(b.status))}
                                    (${Number(b.recipientCount || 0)} recipients)
                                    ${b.error ? `<p>${escapeHtml(b.error)}</p>` : ""}
                                </div>
                            `).join("")}
                        </div>
                    ` : ""}

                    <p><strong>Recipients:</strong></p>

                    <div class="sms-history-recipients">
                        ${recipients.map(r => `
                            <div>
                                ${escapeHtml(r.name || "Contact")}
                                - ${escapeHtml(r.phone || "")}
                                (${escapeHtml(r.status || "Queued")})
                            </div>
                        `).join("")}
                    </div>

                </div>
            </details>
        `;
    }).join("");
}

$("smsHistorySearch")?.addEventListener(
    "input",
    renderSmsCampaignHistory
);

// Stage management.
function renderStages(){const host=$("stageRecords");if(!host)return;host.innerHTML=stages.map(s=>`<article class="record-row"><span class="record-avatar"><i class="fa-solid fa-location-dot"></i></span><div class="record-main"><strong>${safe(s.stageName||"Unnamed stage")}</strong><small>${safe(s.area||"")}${s.district?` · ${safe(s.district)}`:""}</small><small>Chairperson: ${safe(s.chairmanName||"—")} · ${safe(displayPhone(s.chairmanPhone||""))}</small></div><span class="status-tag">${safe(s.status||"active")}</span></article>`).join("")||'<div class="empty-state">No stages added yet.</div>';}
function openStageForm(){const p=$("stageFormPanel");if(p){p.classList.remove("hidden");p.scrollIntoView({behavior:"smooth",block:"start"});}}
document.querySelectorAll('[data-register-type="stage"]').forEach(b=>b.addEventListener("click",()=>{showView("registrations");setRegistrationType("stage");}));
// Internal bottom navigation; profile can also be opened as its own third page.
document.querySelectorAll("[data-view-link]").forEach(el=>el.addEventListener("click",e=>{const name=el.dataset.viewLink;if(!name)return;if(isWorkspace){e.preventDefault();showView(name);}}));
if(isWorkspace){setRegistrationType("rider");const hash=location.hash.replace("#","");if(["home","registrations","facilities","profile"].includes(hash))showView(hash);}

document.querySelectorAll('[data-action="new-registration"]').forEach(b => {
    b.addEventListener("click", () => {
        showView("registrations");
        setRegistrationType("rider");
    });
});

document.querySelectorAll('[data-register-type="stage"]').forEach(b => {
    b.addEventListener("click", () => {
        showView("registrations");
        setRegistrationType("stage");
    });
});
