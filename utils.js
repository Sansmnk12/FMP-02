export function qs(sel, root=document){ return root.querySelector(sel); }
export function qsa(sel, root=document){ return [...root.querySelectorAll(sel)]; }

export function setMsg(el, type, text){
  if(!el) return;
  el.className = type === "error" ? "error" : "ok";
  el.textContent = text;
  el.style.display = text ? "block" : "none";
}

export function fillSelect(selectEl, options, placeholder="Select..."){
  selectEl.innerHTML = "";
  const ph = document.createElement("option");
  ph.value = "";
  ph.textContent = placeholder;
  ph.disabled = true;
  ph.selected = true;
  selectEl.appendChild(ph);

  for(const opt of options){
    const o = document.createElement("option");
    o.value = opt.value;
    o.textContent = opt.text;
    if(opt.disabled) o.disabled = true;
    selectEl.appendChild(o);
  }
}

export function sanitizePhone(input){
  // Keep + and digits only
  return (input || "").replace(/[^\d+]/g,"").trim();
}

export function prettySessionLabel({day, workshop, time_slot, spots_left}){
  const left = (typeof spots_left === "number") ? spots_left : null;
  const suffix = (left === null) ? "" : (left <= 0 ? " (FULL)" : ` (${left} left)`);
  return `${day} — ${time_slot}${suffix}`;
}
