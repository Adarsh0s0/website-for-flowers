// Set this to the deployed Vercel server URL, e.g. https://flowers-api-yourname.vercel.app
const API_BASE_URL = "https://website-for-flowers1.vercel.app";
const $ = (id) => document.getElementById(id);
const fileInput = $("flowerInput"), choosePhoto = $("choosePhoto"), dropZone = $("dropZone");
let selectedFile = null;

const menuButton = $("menuButton"), menu = $("siteMenu");
menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-hidden", String(!open));
  menu.classList.toggle("open", open);
});
document.querySelectorAll("[data-menu-link]").forEach(a => a.addEventListener("click", () => {
  menu.classList.remove("open"); menuButton.setAttribute("aria-expanded","false"); menu.setAttribute("aria-hidden","true");
}));

$("themeToggle").addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark-mode");
  $("themeToggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  document.querySelector('meta[name="theme-color"]').content = dark ? "#15251d" : "#f4f1e8";
});

choosePhoto.addEventListener("click", () => fileInput.click());
fileInput.addEventListener("change", () => useFile(fileInput.files[0]));
["dragenter","dragover"].forEach(evt => dropZone.addEventListener(evt, e => {e.preventDefault();dropZone.classList.add("dragging")}));
["dragleave","drop"].forEach(evt => dropZone.addEventListener(evt, e => {e.preventDefault();dropZone.classList.remove("dragging")}));
dropZone.addEventListener("drop", e => useFile(e.dataTransfer.files[0]));
function useFile(file) {
  if (!file) return;
  if (!["image/jpeg","image/png"].includes(file.type)) return status("Please choose a JPG or PNG image.");
  if (file.size > 10 * 1024 * 1024) return status("That image is larger than 10 MB. Please choose a smaller one.");
  selectedFile = file;
  $("imagePreview").src = URL.createObjectURL(file);
  $("uploadEmpty").hidden = true; $("previewWrap").hidden = false;
  $("identifyButton").disabled = false; status("Ready when you are.");
}
$("removePhoto").addEventListener("click", () => {
  selectedFile = null; fileInput.value = ""; $("previewWrap").hidden = true; $("uploadEmpty").hidden = false;
  $("identifyButton").disabled = true; $("results").hidden = true; status("Choose a photo to begin.");
});
function status(message) { $("uploadStatus").textContent = message; }
function apiReady() { return !API_BASE_URL.includes("YOUR-VERCEL-PROJECT"); }

$("identifyButton").addEventListener("click", async () => {
  if (!selectedFile) return;
  if (!apiReady()) return status("First deploy the server folder to Vercel and add its URL in app.js (see README).");
  const button = $("identifyButton"); button.disabled = true; button.textContent = "Identifying…";
  status("Sending your photo securely to Pl@ntNet…");
  try {
    const form = new FormData(); form.append("image", selectedFile);
    const response = await fetch(`${API_BASE_URL}/api/identify`, { method:"POST", body:form });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Identification failed. Please try again.");
    renderIdentifications(data);
    status("Identification complete.");
  } catch (error) { status(error.message || "Something went wrong. Please try again."); }
  finally { button.disabled = !selectedFile; button.innerHTML = 'Identify this flower <span>↗</span>'; }
});

function renderIdentifications(data) {
  const results = (data.results || []).slice(0,5);
  $("results").hidden = false;
  $("resultCount").textContent = `${results.length} possible match${results.length===1?"":"es"}`;
  const list = $("resultsList"); list.innerHTML = "";
  if (!results.length) { list.innerHTML = '<p class="muted">No likely match was returned. Try a clearer photo of the flower.</p>'; return; }
  results.forEach((item,index) => {
    const species = item.species || {};
    const common = (species.commonNames || [])[0] || "Common name unavailable";
    const scientific = species.scientificNameWithoutAuthor || species.scientificName || "Unknown species";
    const family = species.family?.scientificName || "";
    const image = item.images?.[0]?.url?.m || item.images?.[0]?.url?.s || "";
    const score = Math.round((item.score || 0) * 100);
    const row = document.createElement("article"); row.className = "result-item";
    const img = document.createElement("img"); img.className = "result-thumb"; img.alt = `Reference image for ${scientific}`; img.src = image; img.onerror = () => {img.style.visibility="hidden"};
    const info = document.createElement("div");
    const heading = document.createElement("h3"); heading.textContent = common;
    const latin = document.createElement("div"); latin.className="latin"; latin.textContent=scientific;
    const familyLine = document.createElement("div"); familyLine.className="tiny-note"; familyLine.textContent=family ? `Family: ${family}` : "";
    info.append(heading,latin,familyLine);
    const confidence = document.createElement("div"); confidence.className="confidence"; confidence.textContent=`${score}% match`;
    row.append(img,info,confidence); list.append(row);
    if (index===0) saveRecent({name:common, scientific, image});
  });
  $("results").scrollIntoView({behavior:"smooth",block:"start"});
}

function getRecent(){try{return JSON.parse(localStorage.getItem("flowersRecent")||"[]")}catch{return []}}
function saveRecent(item){
  const items=[item,...getRecent().filter(x=>x.scientific!==item.scientific)].slice(0,6);
  localStorage.setItem("flowersRecent",JSON.stringify(items)); renderRecent();
}
function renderRecent(){
  const grid=$("recentGrid"),items=getRecent();grid.innerHTML="";
  if(!items.length){grid.innerHTML='<p class="muted empty-recent">Your discoveries will appear here.</p>';return}
  items.forEach(item=>{
    const card=document.createElement("article");card.className="recent-card";
    if(item.image){const img=document.createElement("img");img.src=item.image;img.alt=item.name;img.loading="lazy";card.append(img)}
    const body=document.createElement("div"),strong=document.createElement("strong"),small=document.createElement("small");
    strong.textContent=item.name;small.textContent=item.scientific;body.append(strong,small);card.append(body);grid.append(card);
  });
}
$("clearRecent").addEventListener("click",()=>{localStorage.removeItem("flowersRecent");renderRecent()});
renderRecent();

// Name search uses the public GBIF taxonomy endpoint; it does not need your Pl@ntNet key.
$("nameSearchForm").addEventListener("submit",async e=>{
  e.preventDefault();const query=$("nameInput").value.trim();if(!query)return;
  $("nameStatus").textContent="Searching botanical records…";$("nameResults").innerHTML="";
  try{
    if(!apiReady()) throw new Error("Set your Vercel API URL in app.js first.");
    const response=await fetch(`${API_BASE_URL}/api/search?q=${encodeURIComponent(query)}`);
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Search failed.");
    if(!data.results?.length){$("nameStatus").textContent="No matching plant names found. Try another spelling.";return}
    $("nameStatus").textContent=`Found ${data.results.length} matching records.`;
    data.results.forEach(item=>{
      const row=document.createElement("div");row.className="name-result";
      const left=document.createElement("div"),name=document.createElement("strong"),meta=document.createElement("small");
      name.textContent=item.canonicalName||item.scientificName;meta.textContent=[item.rank,item.family].filter(Boolean).join(" · ");
      const right=document.createElement("span");right.textContent=item.status||"Taxonomy record";
      left.append(name,meta);row.append(left,right);$("nameResults").append(row);
    });
  }catch(error){$("nameStatus").textContent=error.message}
});
