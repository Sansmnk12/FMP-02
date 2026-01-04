import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { qs, setMsg } from "./utils.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const els = {
  adminStatus: qs("#adminStatus"),
  loginBtn: qs("#loginBtn"),
  signupBtn: qs("#signupBtn"),
  logoutBtn: qs("#logoutBtn"),
  refreshBtn: qs("#refreshBtn"),
  exportBtn: qs("#exportBtn"),
  adminEmail: qs("#adminEmail"),
  adminPassword: qs("#adminPassword"),
  authMsg: qs("#authMsg"),
  authBox: qs("#authBox"),
  dataBox: qs("#dataBox"),
  countHint: qs("#countHint"),
  regTableBody: qs("#regTable tbody"),
};

let cachedRows = [];

async function isApprovedAdmin(user){
  if(!user) return false;
  const { data, error } = await supabase
    .from("admins")
    .select("email, approved")
    .eq("email", (user.email || "").toLowerCase())
    .maybeSingle();
  if(error) throw error;
  return !!(data && data.approved);
}

function setAdminUI({ signedIn, approved, email }){
  if(!signedIn){
    els.adminStatus.textContent = "Not signed in";
    els.logoutBtn.style.display = "none";
    els.authBox.style.display = "block";
    els.dataBox.style.display = "none";
    els.exportBtn.disabled = true;
    return;
  }
  if(signedIn && !approved){
    els.adminStatus.textContent = `Signed in as ${email} (NOT approved)`;
    els.logoutBtn.style.display = "inline-block";
    els.authBox.style.display = "block";
    els.dataBox.style.display = "none";
    els.exportBtn.disabled = true;
    return;
  }
  els.adminStatus.textContent = `Admin: ${email}`;
  els.logoutBtn.style.display = "inline-block";
  els.authBox.style.display = "none";
  els.dataBox.style.display = "block";
  els.exportBtn.disabled = false;
}

async function refreshAuthState(){
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if(!user){
    setAdminUI({ signedIn:false });
    return;
  }
  const approved = await isApprovedAdmin(user);
  setAdminUI({ signedIn:true, approved, email:user.email });
  if(approved){
    await loadRegistrations();
  }
}

async function loadRegistrations(){
  els.countHint.textContent = "Loading...";
  els.regTableBody.innerHTML = "";
  cachedRows = [];

  // RLS will block non-admins automatically
  const { data, error } = await supabase
    .from("registrations_view")
    .select("*")
    .order("created_at", { ascending:false })
    .limit(5000);

  if(error){
    els.countHint.textContent = "Could not load registrations.";
    setMsg(els.authMsg, "error", error.message);
    return;
  }

  cachedRows = data || [];
  els.countHint.textContent = `${cachedRows.length} registrations`;

  for(const r of cachedRows){
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${new Date(r.created_at).toLocaleString()}</td>
      <td>${escapeHtml(r.full_name)}</td>
      <td>${escapeHtml(r.email)}</td>
      <td>${escapeHtml(r.phone)}</td>
      <td>${escapeHtml(r.team_name)}</td>
      <td>${escapeHtml(r.track_name)}</td>
      <td>${escapeHtml(r.workshop)}</td>
      <td>${escapeHtml(r.day)}</td>
      <td>${escapeHtml(r.time_slot)}</td>
    `;
    els.regTableBody.appendChild(tr);
  }
}

function escapeHtml(s){
  return String(s ?? "").replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
}

els.loginBtn.addEventListener("click", async () => {
  setMsg(els.authMsg, "ok", "");
  const email = (els.adminEmail.value || "").trim().toLowerCase();
  const password = (els.adminPassword.value || "").trim();
  if(!email || !password){
    setMsg(els.authMsg, "error", "Enter email + password.");
    return;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if(error){
    setMsg(els.authMsg, "error", error.message);
    return;
  }
  await refreshAuthState();
});

els.signupBtn.addEventListener("click", async () => {
  setMsg(els.authMsg, "ok", "");
  const email = (els.adminEmail.value || "").trim().toLowerCase();
  const password = (els.adminPassword.value || "").trim();
  if(!email || !password){
    setMsg(els.authMsg, "error", "Enter email + password.");
    return;
  }

  // Create account
  const { data, error } = await supabase.auth.signUp({ email, password });
  if(error){
    setMsg(els.authMsg, "error", error.message);
    return;
  }

  // Add to admins table as unapproved (RLS allows self-insert with approved=false)
  const { error: e2 } = await supabase.from("admins").insert({ email, approved:false });
  if(e2){
    // might already exist
  }

  setMsg(els.authMsg, "ok", "Account created. Ask an approved admin to set approved=true in the admins table.");
  await refreshAuthState();
});

els.logoutBtn.addEventListener("click", async () => {
  await supabase.auth.signOut();
  await refreshAuthState();
});

els.refreshBtn.addEventListener("click", async () => {
  await refreshAuthState();
});

els.exportBtn.addEventListener("click", () => {
  if(!cachedRows.length){
    alert("No data to export.");
    return;
  }
  // Use SheetJS (xlsx)
  const ws = XLSX.utils.json_to_sheet(cachedRows.map(r => ({
    created_at: r.created_at,
    full_name: r.full_name,
    email: r.email,
    phone: r.phone,
    team_name: r.team_name,
    track_name: r.track_name,
    workshop: r.workshop,
    day: r.day,
    time_slot: r.time_slot
  })));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Registrations");
  XLSX.writeFile(wb, `registrations_${new Date().toISOString().slice(0,10)}.xlsx`);
});

supabase.auth.onAuthStateChange(() => refreshAuthState());
refreshAuthState().catch(e => setMsg(els.authMsg, "error", e.message));
