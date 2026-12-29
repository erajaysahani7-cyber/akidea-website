// Uploads for vendor-finder.html and 3d-prototype.html: up to ten files in one request, sorted into parts.
// The same Google Apps Script web app as in dfm.js. Never put the private key here.
const UPLOAD_URL = "https://script.google.com/macros/s/AKfycbw9qd0b-fylKUtzZT4OMDYZ8KQ8MumoG0KWZ4DuwrfAJDzAtiyuMKl_mLPF2vsPcSEA/exec";

const MAX_MB = 15, MAX_FILES = 10;   // the same limits as in the Google script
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
const proto = form.dataset.kind === "prototype";
const TYPES = proto ? /\.(step|stp|stl)$/i : /\.(pdf|dxf|jpe?g|png|step|stp|stl)$/i;
const isStl = file => /\.stl$/i.test(file.name);

// ---------------------------------------------------------------- files and parts

let parts = [];   // each part: { files, quantity } and, for a prototype, { process, material, units }
const allFiles = () => parts.flatMap(p => p.files);
const totalSize = files => files.reduce((sum, f) => sum + f.size, 0);
const sizeText = n => n < 1048576 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
const stem = file => file.name.replace(/\.\w+$/, "").toLowerCase();
const mainProcess = () => form.elements.process?.value || "";
const materialsFor = process => MATERIALS[process] ? [...MATERIALS[process], "Other or not sure"] : [];

/** With one part, the normal boxes of the form hold its answers. They move to the part when a second one comes. */
function addPart(files, at = parts.length) {
  if (parts.length === 1) Object.assign(parts[0], { quantity: $("quantity").value }, proto && { material: $("material").value, units: $("units").value });
  parts.splice(at, 0, { files, quantity: "", process: "", material: "", units: "mm" });
}
function keepLast(part) {
  $("quantity").value = part.quantity;
  if (!proto) return;
  if (part.process) form.elements.process.value = part.process;
  fillMaterials($("material"), mainProcess(), part.material);
  $("units").value = part.units;
}

function addFiles(picked) {
  const refused = [];
  for (const file of picked) {
    const now = allFiles();
    if (now.includes(file)) continue;
    if (!TYPES.test(file.name)) refused.push(`${file.name} is not a ${proto ? "STEP or STL file" : "PDF, DXF, JPG, PNG, STEP or STL file"}.`);
    else if (!file.size) refused.push(`${file.name} is empty.`);
    else if (now.some(f => f.name.toLowerCase() === file.name.toLowerCase())) refused.push(`${file.name} is already in the list.`);
    else if (now.length >= MAX_FILES) refused.push(`${file.name} was left out, because one request holds ${MAX_FILES} files.`);
    else if (totalSize(now) + file.size > MAX_MB * 1048576) refused.push(`${file.name} was left out, because the files would be larger than ${MAX_MB} MB together.`);
    else {
      const same = !proto && parts.find(p => p.files.some(f => stem(f) === stem(file)));   // bracket.pdf and bracket.step
      if (same) same.files.push(file); else addPart([file]);
    }
  }
  $("fileMsg").textContent = refused.join(" ");
  draw();
}

function removeFile(file) {
  parts.forEach(p => { p.files = p.files.filter(f => f !== file); });
  dropEmpty();
  $("fileMsg").textContent = "";
  draw();
  $("file").focus();
}

function dropEmpty() {
  const left = parts.filter(p => p.files.length);
  if (left.length === 1 && parts.length > 1) keepLast(left[0]);
  parts = left;
}

function moveFile(file, to) {
  const from = parts.find(p => p.files.includes(file)), at = to === "new" ? parts.indexOf(from) + 1 : +to;
  if (to === "new") addPart([], at);
  const target = parts[at];
  from.files = from.files.filter(f => f !== file);
  target.files.push(file);
  dropEmpty();
  draw();
  ($("parts").querySelector(`[data-file="${allFiles().indexOf(file)}"] select`) || $("file")).focus();
}

// ---------------------------------------------------------------- the list on the page

const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
function fillMaterials(select, process, chosen) {
  const list = materialsFor(process);
  select.replaceChildren(...(list.length ? list.map(m => new Option(m, m)) : [new Option("Choose a process first", "")]));
  if (list.includes(chosen)) select.value = chosen;
  return select.value;
}
let boxes = 0;
function box(text, control, optional) {
  control.id = `p${++boxes}`;
  const label = make("label", { className: "t", htmlFor: control.id }, text);
  if (optional) label.append(" ", make("span", { className: "opt" }, "(optional)"));
  return make("div", {}, label, control);
}

function partCard(part, i) {
  const many = parts.length > 1, title = `Part ${i + 1}`, card = make("div", { className: "part" });
  card.setAttribute("role", "group"); card.setAttribute("aria-label", title);
  if (many) card.append(make("h3", {}, title));
  for (const file of part.files) {
    const row = make("div", { className: "file" }, make("p", {}, make("b", {}, file.name), " ", make("span", {}, sizeText(file.size))));
    row.dataset.file = allFiles().indexOf(file);
    if (!proto && allFiles().length > 1) {
      const pick = make("select", { onchange: () => moveFile(file, pick.value) }, ...parts.map((_, n) => new Option(`Part ${n + 1}`, n)));
      if (part.files.length > 1) pick.add(new Option("New part", "new"));
      pick.value = i; pick.setAttribute("aria-label", `${file.name} belongs to`);
      row.append(pick);
    }
    const remove = make("button", { type: "button", onclick: () => removeFile(file) }, "Remove");
    remove.setAttribute("aria-label", `Remove ${file.name}`);
    row.append(remove);
    card.append(row);
  }
  if (!many) return card;
  const fields = make("div", { className: "two" });
  if (proto) {
    const process = make("select", {}, new Option("Same as chosen above", ""), ...[...form.querySelectorAll("input[name=process]")].map(r => new Option(r.parentNode.querySelector("b").textContent, r.value)));
    const material = make("select", { onchange: () => { part.material = material.value; } });
    process.value = part.process;
    process.onchange = () => { part.process = process.value; part.material = fillMaterials(material, part.process || mainProcess(), part.material); };
    part.material = fillMaterials(material, part.process || mainProcess(), part.material);
    fields.append(box("Process", process), box("Material", material));
    if (isStl(part.files[0])) {
      const units = $("units").cloneNode(true); units.removeAttribute("name");
      units.value = part.units; units.onchange = () => { part.units = units.value; };
      fields.append(box("Units in the STL file", units));
    }
  }
  const quantity = make("input", { maxLength: 40, value: part.quantity, placeholder: $("quantity").placeholder, oninput: () => { part.quantity = quantity.value; } });
  fields.append(box("Quantity", quantity, true));
  card.append(fields);
  return card;
}

function draw() {
  const files = allFiles(), many = parts.length > 1, dt = new DataTransfer();
  files.forEach(f => dt.items.add(f));
  $("file").files = dt.files;   // the file box always holds the whole list
  $("parts").hidden = !files.length;
  $("parts").replaceChildren(...parts.map(partCard));
  if (files.length) $("parts").prepend(make("p", { className: "help" }, `${files.length} of ${MAX_FILES} files, ${sizeText(totalSize(files))} of ${MAX_MB} MB.` +
    (files.length < 2 ? " Choose again to add more." : proto ? " Each file is one part." : " Keep files of the same part together, such as its drawing and its 3D model.")));
  document.querySelectorAll(".one").forEach(e => { e.hidden = many; });
  if (proto) $("unitBox").hidden = many || !files.some(isStl);
}

if (proto) fillMaterials($("material"), mainProcess());   // the browser may restore a choice on reload
addFiles($("file").files);
form.addEventListener("change", e => {
  if (e.target === $("file")) addFiles([...$("file").files]);
  if (e.target.name === "process") {
    fillMaterials($("material"), e.target.value, $("material").value);
    if (parts.length > 1) draw();
  }
  if (e.target.name !== "area") return;
  const near = e.target.value === "near";
  $("cityBox").hidden = !near;
  $("city").disabled = !near;   // a disabled box is neither required nor sent
});

// ---------------------------------------------------------------- sending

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
async function sha256(file) {
  const hash = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function request(files) {
  const fields = { ...Object.fromEntries(new FormData(form)), action: "start", kind: form.dataset.kind };
  if (files.length === 1) return { ...fields, units: files.some(isStl) ? fields.units : "", file_name: files[0].name, size: files[0].size, sha256: await sha256(files[0]) };
  const list = [];
  for (const f of files) list.push({ name: f.name, size: f.size, sha256: await sha256(f) });
  return { ...fields, files: list, parts: parts.map(p => ({ files: p.files.map(f => files.indexOf(f)), quantity: parts.length > 1 ? p.quantity : fields.quantity,
    ...(proto && { process: p.process || fields.process, material: p.material, units: isStl(p.files[0]) ? p.units : "" }) })) };
}

form.addEventListener("submit", async e => {
  e.preventDefault();
  const files = allFiles(), say = (text, bad) => { $("msg").textContent = text; $("msg").className = bad ? "bad" : ""; };
  if (!files.length) return say("Please choose a file.", true);
  $("go").disabled = true; $("parts").inert = $("file").disabled = true;   // the list must not change while it is sent
  $("bar").hidden = false; $("bar").value = 0; say("Uploading. Keep this page open.");
  try {
    const body = await request(files), job = await call(body, 1), pieces = [];
    files.forEach((f, file) => { for (let index = 0; index * job.chunk_bytes < f.size; index++) pieces.push({ file, index }); });
    const count = pieces.length;
    let sent = 0;
    await Promise.all([1, 2, 3].map(async () => {   // three at a time, so that ten small files do not take minutes
      for (let p; (p = pieces.shift());) {
        try {
          const data = await toBase64(files[p.file].slice(p.index * job.chunk_bytes, (p.index + 1) * job.chunk_bytes));
          await call({ action: "chunk", id: job.id, upload_key: job.upload_key, ...p, data });
          $("bar").value = ++sent / count;
        } catch (err) { pieces.length = 0; throw err; }
      }
    }));
    say("Almost done. Keep this page open.");
    await call({ action: "finish", id: job.id, upload_key: job.upload_key });
    $("to").textContent = body.email; $("ref").textContent = job.id;
    if (parts.length > 1) $("got").textContent = `your ${parts.length} parts`;
    $("ask").hidden = true; $("done").hidden = false; $("done").focus();
  } catch (err) {
    say(err instanceof Refused ? err.message : "The upload did not finish. Check your connection and try again.", true);
    $("bar").hidden = true;
  } finally { $("go").disabled = $("file").disabled = $("parts").inert = false; }
});
