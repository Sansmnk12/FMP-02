import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, SESSION_CAPACITY, TRACKS, DAYS, WORKSHOPS, TIME_SLOTS } from "./config.js";
import { qs, fillSelect, setMsg, sanitizePhone, prettySessionLabel } from "./utils.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const els = {
  full_name: qs("#full_name"),
  email: qs("#email"),
  phone: qs("#phone"),
  team_name: qs("#team_name"),
  track_name: qs("#track_name"),
  day: qs("#day"),
  workshop: qs("#workshop"),
  time_slot: qs("#time_slot"),
  timeHint: qs("#timeHint"),
  availabilityBox: qs("#availabilityBox"),
  spotsLeft: qs("#spotsLeft"),
  availMsg: qs("#availMsg"),
  availBadge: qs("#availBadge"),
  submittedAs: qs("#submittedAs"),
  submitBtn: qs("#submitBtn"),
  formMsg: qs("#formMsg"),
  regForm: qs("#regForm"),
};

function optLabel(en, ar){ return `${en} — ${ar}`; }

fillSelect(els.track_name, TRACKS.map(t => ({ value:t.value, text: optLabel(t.label, t.ar) })), "Select track / اختر المسار");
fillSelect(els.day, DAYS.map(d => ({ value:d.value, text: optLabel(d.label, d.ar) })), "Select day / اختر اليوم");
fillSelect(els.workshop, WORKSHOPS.map(w => ({ value:w.value, text: optLabel(w.label, w.ar) })), "Select workshop / اختر الورشة");
fillSelect(els.time_slot, [{value:"", text:"Pick a day + workshop first", disabled:true}], "Select time / اختر الوقت");

let currentSessionId = null;
let currentSessionMeta = null;

function lockTimeSelect(lock){
  els.time_slot.disabled = lock;
  els.timeHint.textContent = lock ? "Pick a day + workshop first." : "Choose a time slot.";
}

async function getSession(day, workshop, time_slot){
  const { data, error } = await supabase
    .from("sessions")
    .select("id, day, workshop, time_slot")
    .eq("day", day)
    .eq("workshop", workshop)
    .eq("time_slot", time_slot)
    .maybeSingle();
  if(error) throw error;
  return data;
}

async function getSpotsLeft(session_id){
  const { count, error } = await supabase
    .from("registrations")
    .select("*", { count: "exact", head: true })
    .eq("session_id", session_id);
  if(error) throw error;
  const left = Math.max(0, SESSION_CAPACITY - (count || 0));
  return left;
}

async function refreshAvailability(){
  const day = els.day.value;
  const workshop = els.workshop.value;
  const time_slot = els.time_slot.value;

  setMsg(els.formMsg, "ok", "");
  els.submittedAs.textContent = "";
  els.submitBtn.disabled = true;

  if(!day || !workshop){
    lockTimeSelect(true);
    els.availabilityBox.style.display = "none";
    currentSessionId = null;
    currentSessionMeta = null;
    return;
  }

  // enable time slots when day + workshop are chosen
  lockTimeSelect(false);

  // Fill time slots with live spots
  const opts = [];
  for(const t of TIME_SLOTS){
    const session = await getSession(day, workshop, t.value);
    const left = session ? await getSpotsLeft(session.id) : 0;
    opts.push({
      value: t.value,
      text: prettySessionLabel({ day, workshop, time_slot: t.value, spots_left: left }),
      disabled: left <= 0
    });
  }
  fillSelect(els.time_slot, opts, "Select time / اختر الوقت");

  // If user already picked a time, keep it if still exists
  if(time_slot && opts.some(o => o.value === time_slot && !o.disabled)){
    els.time_slot.value = time_slot;
  }

  // Show availability only if a time slot picked
  if(!els.time_slot.value){
    els.availabilityBox.style.display = "none";
    currentSessionId = null;
    currentSessionMeta = null;
    return;
  }

  const session = await getSession(day, workshop, els.time_slot.value);
  if(!session){
    setMsg(els.formMsg, "error", "Session not found. Check your sessions table.");
    return;
  }

  const left = await getSpotsLeft(session.id);
  currentSessionId = session.id;
  currentSessionMeta = { day, workshop, time_slot: els.time_slot.value, left };

  els.availabilityBox.style.display = "flex";
  els.spotsLeft.textContent = `${left} spots left`;
  if(left <= 0){
    els.availBadge.className = "badge bad";
    els.availBadge.textContent = "FULL";
    els.availMsg.textContent = "This slot is full — choose another time.";
    els.submitBtn.disabled = true;
  }else if(left <= 5){
    els.availBadge.className = "badge warn";
    els.availBadge.textContent = "LIMITED";
    els.availMsg.textContent = "Hurry — only a few spots left.";
    els.submitBtn.disabled = false;
  }else{
    els.availBadge.className = "badge good";
    els.availBadge.textContent = "AVAILABLE";
    els.availMsg.textContent = "You’re good — you can submit now.";
    els.submitBtn.disabled = false;
  }

  els.submittedAs.textContent = `Submitted as: workshop_session (${workshop} — ${day} — ${els.time_slot.value} — ${left} left)`;
}

els.day.addEventListener("change", () => refreshAvailability().catch(e => setMsg(els.formMsg, "error", e.message)));
els.workshop.addEventListener("change", () => refreshAvailability().catch(e => setMsg(els.formMsg, "error", e.message)));
els.time_slot.addEventListener("change", () => refreshAvailability().catch(e => setMsg(els.formMsg, "error", e.message)));

els.regForm.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  setMsg(els.formMsg, "ok", "");

  const payload = {
    full_name: (els.full_name.value || "").trim(),
    email: (els.email.value || "").trim().toLowerCase(),
    phone: sanitizePhone(els.phone.value),
    team_name: (els.team_name.value || "").trim(),
    track_name: els.track_name.value,
    day: els.day.value,
    workshop: els.workshop.value,
    time_slot: els.time_slot.value,
  };

  if(!payload.full_name || !payload.email || !payload.phone || !payload.team_name || !payload.track_name || !payload.day || !payload.workshop || !payload.time_slot){
    setMsg(els.formMsg, "error", "Please complete all required fields.");
    return;
  }

  if(!currentSessionId){
    setMsg(els.formMsg, "error", "Pick a valid time slot first.");
    return;
  }

  // IMPORTANT: We register via a Postgres function (RPC) so we don't overbook.
  // No Edge Functions needed.
  els.submitBtn.disabled = true;
  els.submitBtn.textContent = "Submitting...";

  const { data, error } = await supabase.rpc("register_for_session", {
    p_session_id: currentSessionId,
    p_full_name: payload.full_name,
    p_email: payload.email,
    p_phone: payload.phone,
    p_team_name: payload.team_name,
    p_track_name: payload.track_name
  });

  if(error){
    els.submitBtn.disabled = false;
    els.submitBtn.textContent = "Submit Registration";
    setMsg(els.formMsg, "error", error.message || "Registration failed.");
    return;
  }

  // Success → go to thank you page
  const sessionLabel = `${payload.workshop} — ${payload.day} — ${payload.time_slot}`;
  const url = new URL("./thankyou.html", location.href);
  url.searchParams.set("session", sessionLabel);
  url.searchParams.set("name", payload.full_name);
  url.searchParams.set("email", payload.email);
  location.href = url.toString();
});

// Initial
refreshAvailability().catch(()=>{});
