// The same Google Apps Script web app as in dfm.js. Never put the private key here.
const UPLOAD_URL = "https://script.google.com/macros/s/AKfycbw9qd0b-fylKUtzZT4OMDYZ8KQ8MumoG0KWZ4DuwrfAJDzAtiyuMKl_mLPF2vsPcSEA/exec";

const MAX_MB = 10;
const NYLON = ["Nylon PA12", "Glass-filled nylon", "TPU (flexible)"];
const MATERIALS = {   // the metal and plastic names for CNC are also in the review program's rules.json
  fdm: ["PLA", "PETG", "ABS", "ASA", "TPU (flexible)", "Nylon"],
  sla: ["Standard resin", "Tough resin", "Clear resin", "Flexible resin", "High-temperature resin"],
  sls: NYLON, mjf: NYLON,
  metal: ["Aluminium", "Stainless steel", "Titanium", "Tool steel"],
  cnc: ["Aluminium", "Mild steel", "Stainless steel", "Brass", "Copper", "Titanium", "ABS", "POM", "Nylon", "PC", "PMMA", "PEEK"],
  vacuum: ["ABS-like", "PP-like", "PC-like (clear)", "Rubber-like"]
};
const $ = id => document.getElementById(id), form = $("form");

function fillMaterials(process) {
  const list = MATERIALS[process];
  $("material").replaceChildren(...(list ? [...list, "Other or not sure"].map(m => new Option(m, m)) : [new Option("Choose a process first", "")]));
}
fillMaterials(form.elements.process.value);   // the browser may restore a choice on reload
form.addEventListener("change", e => {
  if (e.target.name === "process") fillMaterials(e.target.value);
  if (e.target === $("file")) $("unitBox").hidden = !/\.stl$/i.test($("file").files[0]?.name || "");
  if (e.target.name !== "area") return;
  const near = e.target.value === "near";
  $("cityBox").hidden = !near;
  $("city").disabled = !near;   // a disabled box is neither required nor sent
});

class Refused extends Error {}
async function call(body, tries = 3) {
  for (let n = 1; ; n++) {
    try {
      // text/plain keeps this a simple request, which Google Apps Script needs
      const res = await fetch(UPLOAD_URL, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(body) });
      const out = await res.json();
      if (!out.ok) throw new Refused(out.error);
      return out;
    } catch (err) {
      if (err instanceof Refused || n >= tries) throw err;
      await new Promise(r => setTimeout(r, 1500 * n));
    }
  }
}
const toBase64 = blob => new Promise((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1));
  r.onerror = () => no(r.error);
  r.readAsDataURL(blob);
});

form.addEventListener("submit", async e => {
  e.preventDefault();
  const file = $("file").files[0], say = (text, bad) => { $("msg").textContent = text; $("msg").className = bad ? "bad" : ""; };
  if (!UPLOAD_URL) return say("Uploads are not switched on yet. Please contact us directly.", true);
  if (!/\.(step|stp|stl)$/i.test(file.name)) return say("Please choose a STEP or STL file.", true);
  if (!file.size || file.size > MAX_MB * 1024 * 1024) return say(`The file must be smaller than ${MAX_MB} MB.`, true);
  $("go").disabled = true; $("bar").hidden = false; $("bar").value = 0; say("Uploading. Keep this page open.");
  try {
    const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const sha256 = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
    const fields = Object.fromEntries(new FormData(form));
    if (!/\.stl$/i.test(file.name)) fields.units = "";
    const job = await call({ ...fields, action: "start", kind: "prototype", file_name: file.name, size: file.size, sha256 }, 1);
    for (let i = 0; i < job.chunks; i++) {
      const data = await toBase64(file.slice(i * job.chunk_bytes, (i + 1) * job.chunk_bytes));
      await call({ action: "chunk", id: job.id, upload_key: job.upload_key, index: i, data });
      $("bar").value = (i + 1) / job.chunks;
    }
    await call({ action: "finish", id: job.id, upload_key: job.upload_key });
    $("to").textContent = fields.email; $("ref").textContent = job.id;
    $("ask").hidden = true; $("done").hidden = false; $("done").focus();
  } catch (err) {
    say(err instanceof Refused ? err.message : "The upload did not finish. Check your connection and try again.", true);
    $("bar").hidden = true;
  } finally { $("go").disabled = false; }
});
