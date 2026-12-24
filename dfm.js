// Web app address from Google Apps Script. Never put the private key here.
const UPLOAD_URL = "https://script.google.com/macros/s/AKfycbw9qd0b-fylKUtzZT4OMDYZ8KQ8MumoG0KWZ4DuwrfAJDzAtiyuMKl_mLPF2vsPcSEA/exec";

const MATERIALS = {
  injection: [["ABS","ABS"],["PP","Polypropylene (PP)"],["PC","Polycarbonate (PC)"],["Nylon","Nylon (PA)"],["POM","Acetal (POM)"],["PE","Polyethylene (PE)"],["PS","Polystyrene (PS)"],["PMMA","Acrylic (PMMA)"],["Other","Other or not sure"]],
  casting: ["Aluminium","Zinc","Cast iron","Steel","Stainless steel","Brass or bronze","Other or not sure"].map(m => [m, m]),
  sheet: ["Mild steel","Stainless steel","Aluminium","Galvanised steel","Copper or brass","Other or not sure"].map(m => [m, m])
};
const $ = id => document.getElementById(id), form = $("form");

function fillMaterials(process) {
  $("material").replaceChildren(...(MATERIALS[process] || [["", "Choose a process first"]]).map(([v, t]) => new Option(t, v)));
  $("castingBox").hidden = process !== "casting";
}
fillMaterials();
form.addEventListener("change", e => {
  if (e.target.name === "process") fillMaterials(e.target.value);
  if (e.target === $("file")) $("unitBox").hidden = !/\.stl$/i.test($("file").files[0]?.name || "");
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
  if (!file.size || file.size > 50 * 1024 * 1024) return say("The file must be smaller than 50 MB.", true);
  $("go").disabled = true; $("bar").hidden = false; $("bar").value = 0; say("Uploading. Keep this page open.");
  try {
    const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
    const sha256 = [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
    const fields = Object.fromEntries(new FormData(form));
    if (fields.process !== "casting") fields.casting_type = "";
    if (!/\.stl$/i.test(file.name)) fields.units = "";
    const job = await call({ ...fields, action: "start", file_name: file.name, size: file.size, sha256 }, 1);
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
