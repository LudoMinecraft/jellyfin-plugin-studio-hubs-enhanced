// A stand-in for the parts of Jellyfin Web the plugin touches: ApiClient, emby-scroller, a library.
// Any config key can be set from the address, e.g. ?CardDesign=neon-glow&CardSize=large&ClickAction=list
const params = new URLSearchParams(location.search);
const parse = (v) => { try { return JSON.parse(v); } catch { return v; } };
const fakeConfig = { IsEnabled: true, ...Object.fromEntries([...params].map(([k, v]) => [k, parse(v)])) };

const STUDIOS = ["Netflix", "Disney+", "Apple TV+", "DC Studios", "Marvel Studios", "Pixar", "Walt Disney Pictures", "Warner Bros. Pictures", "Lucasfilm Ltd.", "Columbia Pictures", "Paramount Pictures", "MGM", "Sony Pictures", "DreamWorks Animation", "Universal Pictures", "20th Century Fox", "Small Harbour Films"];
const NAMES = ["The Salt Road", "Nine Lanterns", "Harbour Lights", "A Winter Signal", "Low Orbit", "The Glass Ferry", "Paper Tigers", "Northbound", "The Quiet Division", "Ember Season", "Second Moon", "Cold Harvest", "Tidewater", "The Last Cartographer", "Velvet Static", "Halfway to June"];
const ITEMS = STUDIOS.flatMap((studio, s) => Array.from({ length: 4 + (s * 5) % 11 }, (_, i) => ({
  Id: `item${s}-${i}`, Name: NAMES[(s * 3 + i) % NAMES.length], Type: i % 3 === 2 ? "Series" : "Movie",
  ProductionYear: 2026 - (s + i) % 30, Studio: `studio${s}`, ImageTags: i === 5 ? {} : { Primary: "p" }, BackdropImageTags: ["b"]
})));

// Invented landscapes, so the test needs no film artwork
function picture(id, w, h) {
  let seed = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
  for (let i = 0; i < 5; i++) rnd();
  const hue = rnd() * 360, warm = hue + 40 + rnd() * 120, sun = [w * (0.25 + rnd() * 0.5), h * (0.3 + rnd() * 0.25)];
  let ridges = "";
  for (let k = 0; k < 4; k++) {
    let d = `M0 ${h}`;
    const base = h * (0.52 + k * 0.12), phase = rnd() * 9;
    for (let x = 0; x <= w; x += w / 40) d += `L${x} ${base - Math.abs(Math.sin(x / w * (5 + k * 2) + phase)) * h * 0.16 - rnd() * h * 0.02}`;
    ridges += `<path d="${d}L${w} ${h}Z" fill="hsl(${hue} 45% ${30 - k * 7}%)"/>`;
  }
  return "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="hsl(${hue} 60% 16%)"/><stop offset=".65" stop-color="hsl(${warm} 70% 58%)"/></linearGradient><radialGradient id="g"><stop stop-color="#fff" stop-opacity=".9"/><stop offset=".18" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="${w}" height="${h}" fill="url(#s)"/><circle cx="${sun[0]}" cy="${sun[1]}" r="${h * 0.4}" fill="url(#g)"/>${ridges}</svg>`);
}

const calls = [];
window.ApiClient = {
  accessToken: () => "test", getCurrentUserId: () => "user", serverId: () => "server", deviceId: () => "device",
  getUrl: (p) => "/" + p,
  getScaledImageUrl: (id, o) => o.type === "Backdrop" ? picture(id, 1280, 720) : picture(id, 300, 450),
  async getJSON(url) {
    calls.push(url);
    const u = new URL(url, location.origin), q = u.searchParams;
    if (params.has("offline")) throw new Error("offline");
    if (u.pathname === "/Studios") {
      const term = q.get("SearchTerm").toLowerCase();
      return { Items: STUDIOS.map((Name, i) => ({ Name, Id: `studio${i}` })).filter((s) => s.Name.toLowerCase().includes(term)) };
    }
    if (!q.has("StudioIds")) return { Items: [] };
    const ids = q.get("StudioIds").split(","), kinds = q.get("IncludeItemTypes").split(",");
    return { Items: ITEMS.filter((i) => ids.includes(i.Studio) && kinds.includes(i.Type)).slice(0, +q.get("Limit")) };
  },
  getPluginConfiguration: async () => ({ ...fakeConfig, ...window.savedConfig }),
  updatePluginConfiguration: async (id, c) => { window.savedConfig = c; }
};
const realFetch = window.fetch.bind(window);
window.fetch = async (url, o) => String(url).startsWith("/StudioHubsEnhanced/Config") ? new Response(JSON.stringify(fakeConfig)) : realFetch(url, o);

// Like Jellyfin's scroller on desktop: the row moves by transform inside a clipped frame, with two buttons.
// It does not follow the focus and undoes the browser's own scroll. With ?tv it centres the focused card.
// On touch screens it scrolls natively, as Jellyfin does.
const tv = new URLSearchParams(location.search).has("tv");
if (tv) document.documentElement.classList.add("layout-tv");
const touch = matchMedia("(pointer: coarse)").matches || innerWidth < 768;
customElements.define("emby-scroller", class extends HTMLDivElement {
  connectedCallback() {
    if (this.scroller) return;
    const slidee = this.querySelector(".scrollSlider");
    let pos = 0, end = null; // Jellyfin measures on reload only
    this.style.overflow = touch ? "auto hidden" : "hidden";
    this.style.scrollbarWidth = "none";
    const measure = () => {
      const s = getComputedStyle(this);
      return Math.max(0, slidee.scrollWidth - (this.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)));
    };
    const to = (x, ms = 270) => {
      if (touch) { this.scrollTo({ left: x, behavior: "smooth" }); return; }
      pos = Math.max(0, Math.min(end ??= measure(), x));
      slidee.style.transition = `transform ${ms}ms ease-out`;
      slidee.style.transform = `translateX(${-pos}px)`;
    };
    this.scroller = { reload: () => { end = null; to(pos, 0); }, to };
    this.scrollToPosition = (x) => to(x);
    this.toCenter = (c) => {
      const from = touch ? this.getBoundingClientRect().left - this.scrollLeft : slidee.getBoundingClientRect().left;
      to(c.getBoundingClientRect().left - from + c.offsetWidth / 2 - this.clientWidth / 2);
    };
    if (touch) return;
    this.addEventListener("scroll", () => { this.scrollLeft = 0; });
    if (tv && this.dataset.centerfocus) this.addEventListener("focus", (e) => this.toCenter(e.target), true);
    let down = null;
    this.addEventListener("mousedown", (e) => { down = [e.clientX, pos]; });
    window.addEventListener("mousemove", (e) => { if (down && e.buttons) to(down[1] + down[0] - e.clientX, 0); });
    window.addEventListener("mouseup", () => { down = null; });
    const buttons = document.createElement("div");
    buttons.className = "emby-scrollbuttons";
    for (const [label, dir] of [["‹", -1], ["›", 1]]) {
      const b = document.createElement("button");
      b.className = "emby-scrollbuttons-button";
      b.textContent = label;
      b.onclick = () => to(pos + dir * this.clientWidth * 0.8);
      buttons.append(b);
    }
    this.before(buttons);
  }
}, { extends: "div" });

// The home rows of Jellyfin, with its own markup
const row = (title, monitor, cls, count, w, h) => `
  <div class="verticalSection ${cls}">
    <div class="sectionTitleContainer sectionTitleContainer-cards padded-left"><h2 class="sectionTitle sectionTitle-cards">${title}</h2></div>
    <div is="emby-scroller" class="padded-top-focusscale padded-bottom-focusscale"><div class="itemsContainer scrollSlider" ${monitor}>
      ${Array.from({ length: count }, (_, i) => `<a href="#/details?id=x" class="card ${cls}-card"><div class="cardBox"><div class="cardScalable"><img src="${picture(title + i, w, h)}"></div></div><div class="cardText">${NAMES[(i * 5 + title.length) % NAMES.length]}</div></a>`).join("")}
    </div></div>
  </div>`;
window.renderHome = () => {
  document.querySelector(".homeSectionsContainer").innerHTML =
    row("Reprendre", 'data-monitor="videoplayback,markplayed"', "resume", 8, 640, 360) +
    row("Films récemment ajoutés", "", "latest", 14, 300, 450);
};
