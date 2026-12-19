// Runs the real plugin against the fake Jellyfin page. Open http://localhost:8096/?check
(async () => {
  const lines = [];
  const check = (name, ok, info = "") => lines.push(`${ok ? "PASS" : "FAIL"}  ${name} ${info}`);
  const wait = (ms) => new Promise((f) => real.setTimeout(f, ms));
  const until = async (f) => { for (let i = 0; i < 60 && !f(); i++) await wait(100); return f(); };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const cards = () => $$(".studio-hub-card");
  const key = (k, target = document.activeElement) => target.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  const modal = () => $("#studio-hubs-modal");
  const order = () => [...$(".homeSectionsContainer").children].map((c) => c.id || c.classList[1]).join(" ");
  // Saves a new config, visits another page and comes home again
  const rerender = async (change) => {
    Object.assign(fakeConfig, change);
    const old = $("#studio-hubs")?.renderedConfig;
    location.hash = "#/details?id=x"; await wait(50);
    location.hash = "#/home";
    await until(() => change.IsEnabled === false ? !$("#studio-hubs") : $("#studio-hubs") && $("#studio-hubs").renderedConfig !== old);
    await wait(450);
  };
  const click = (card, dx = 0, opts = {}) => {
    const r = card.getBoundingClientRect(), at = { bubbles: true, cancelable: true, detail: 1, clientY: r.top + 20, ...opts };
    card.dispatchEvent(new PointerEvent("pointerdown", { ...at, clientX: r.left + 20 }));
    const e = new MouseEvent("click", { ...at, clientX: r.left + 20 + dx });
    if (opts.ctrlKey) window.addEventListener("click", (x) => { e.letThrough = !x.defaultPrevented; x.preventDefault(); }, { once: true });
    card.dispatchEvent(e);
    return e;
  };
  const settle = () => document.getAnimations().forEach((a) => a.playState !== "idle" && a.effect.getTiming().iterations !== Infinity && a.finish()); // a tab in the background does not advance them
  const hover = (card) => card.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  const leave = () => $(".studio-hubs-row").dispatchEvent(new PointerEvent("pointerleave", { pointerType: "mouse" }));

  if (document.hidden || !document.hasFocus()) lines.push("NOTE  this tab is not in front: transitions and focus checks may fail");
  await until(() => cards().length);
  await wait(1200);

  // Row
  check("18 studios in order", cards().length === 18 && cards()[0].ariaLabel === "Netflix" && cards()[17].ariaLabel === "Fox");
  check("title follows the user's language", $("#studio-hubs .sectionTitle").textContent === "Collections de studios");
  check("placed below Continue Watching", order() === "resume studio-hubs latest", order());
  check("only cards near the screen ask the server", !cards()[17].studioHub.warm && cards()[0].studioHub.warm, `${calls.length} calls`);
  check("preload limited to 5 videos", $$("#studio-hubs video").length <= 5, `${$$("#studio-hubs video").length}`);
  check("all pictures and logos load", await until(() => cards().every((c) => c.querySelector(".studio-hub-logo")?.naturalWidth && c.classList.contains("has-art"))));

  // Opening
  for (const i of [0, 3, 6]) {
    hover(cards()[i]);
    await until(() => cards()[i].classList.contains("is-open")); await wait(550); settle();
    const stage = cards()[i].querySelector(".studio-hub-stage").getBoundingClientRect(), next = cards()[i + 1].getBoundingClientRect(), slot = cards()[i].offsetWidth;
    check(`card ${i} opens to 16:9, stays on screen, covers nothing`, Math.abs(stage.width / stage.height - 16 / 9) < 0.02 && stage.left >= 0 && (stage.right <= innerWidth || innerWidth < 768) && next.left >= stage.right - 1, `${Math.round(stage.left)}..${Math.round(stage.right)} slot ${slot}`);
  }
  check("one card open at a time", $$(".studio-hub-card.is-open").length === 1);
  check("intro plays, muted", await until(() => $(".is-open.is-playing video")?.muted));
  check("caption names titles of the studio", $(".is-open .studio-hub-caption").textContent.includes(","));
  leave(); await wait(500);
  check("everything closes on leave", !$(".is-open") && !$(".has-open") && $$("#studio-hubs video").every((v) => v.paused));

  // Keyboard and remote
  cards()[0].focus(); await wait(700); settle();
  key("ArrowRight"); key("ArrowRight"); await wait(900);
  check("arrows move along the row and open the card", document.activeElement === cards()[2] && cards()[2].classList.contains("is-open"));
  key("End"); await wait(900);
  settle();
  const last = cards()[17].querySelector(".studio-hub-stage").getBoundingClientRect();
  check("last card opens fully on screen", innerWidth < 768 || (last.right <= innerWidth && last.left >= 0), `${Math.round(last.left)}..${Math.round(last.right)} of ${innerWidth}`);
  cards()[9].focus(); await wait(300); settle(); await wait(500); settle();
  const mid = cards()[9].querySelector(".studio-hub-stage").getBoundingClientRect();
  check("a focused card opens around the centre", innerWidth < 768 || Math.abs((mid.left + mid.right - innerWidth) / 2) < 20, `${Math.round(mid.left)}..${Math.round(mid.right)}`);
  key("Home"); await wait(900);
  cards()[12].focus(); await wait(300); settle(); await wait(500); settle();
  const far = cards()[12].querySelector(".studio-hub-stage").getBoundingClientRect();
  check("focus on a card out of sight brings it on screen", innerWidth < 768 || (far.left >= 0 && far.right <= innerWidth), `${Math.round(far.left)}..${Math.round(far.right)}`);
  key("Home"); await wait(700);
  key("Enter"); await until(() => $$("#studio-hubs-modal a").length);
  check("Enter opens the catalog", modal()?.querySelector('[role="dialog"]').ariaLabel === "Netflix" && modal().contains(document.activeElement));
  check("movies and series listed", $$("#studio-hubs-modal h3").map((h) => h.textContent).join() === "Films,Séries");
  key("ArrowDown"); const first = document.activeElement; key("ArrowLeft"); // the close button is on the right
  check("arrows move through the posters", first.matches(".studio-hubs-modal__item") && document.activeElement !== first && document.activeElement.matches(".studio-hubs-modal__item"));
  for (let i = 0; i < 40; i++) key("Tab");
  check("Tab stays in the dialog", modal().contains(document.activeElement));
  key("Escape"); await wait(400);
  check("Escape closes it and gives focus back", !$(".studio-hubs-modal") && document.activeElement === cards()[0]);
  document.activeElement.blur();

  // Mouse
  click(cards()[1], 40); await wait(50);
  check("a drag is not a click", !modal());
  check("Ctrl+click is left to the browser", click(cards()[1], 0, { ctrlKey: true }).letThrough && !modal() && cards()[1].hash.startsWith("#/details?id=studio1"));
  click(cards()[1]); await wait(50);
  check("a click opens the catalog", !!modal());
  click(cards()[2]); await wait(50);
  check("never two dialogs", $$("#studio-hubs-modal").length === 1);
  await until(() => $$("#studio-hubs-modal a").length);
  $("#studio-hubs-modal a").click(); await wait(400);
  check("a title leads to its page and closes the dialog", location.hash.startsWith("#/details?id=item") && !$(".studio-hubs-modal"));
  location.hash = "#/home"; await wait(300);

  // Every setting
  for (const [Placement, want] of [["Top", "studio-hubs resume latest"], ["AboveContinueWatching", "studio-hubs resume latest"], ["BelowRecentlyAdded", "resume latest studio-hubs"], ["Bottom", "resume latest studio-hubs"], ["BelowNextUp", "resume studio-hubs latest"]]) {
    await rerender({ Placement });
    check(`placement ${Placement}`, order() === want, order());
  }
  await rerender({ Placement: "Custom", CustomPlacementSelector: ".latest" });
  check("placement by CSS selector", order() === "resume latest studio-hubs", order());
  await rerender({ Placement: "BelowContinueWatching", SectionTitle: "<b>Mine</b>" });
  check("custom title, shown as text", $("#studio-hubs .sectionTitle").textContent === "<b>Mine</b>");
  await rerender({ HideSectionTitle: true });
  check("title can be hidden", !$("#studio-hubs .sectionTitle"));
  await rerender({ HideSectionTitle: false, SectionTitle: "", RandomOrder: true });
  check("random order keeps every studio", cards().length === 18 && new Set(cards().map((c) => c.dataset.studioId)).size === 18);
  await rerender({ RandomOrder: false, InitialHoverPreloadCount: 0 });
  check("preload 0 loads no video", !$("#studio-hubs video"));
  await rerender({ HoverVideo: false });
  hover(cards()[0]); await wait(700);
  check("hover video off: opens without video", cards()[0].classList.contains("is-open") && !$("#studio-hubs video")); leave();
  await rerender({ HoverVideo: true, MuteHoverVideo: false });
  hover(cards()[0]); await wait(400);
  check("sound can be on", $(".is-open video")?.muted === false); leave();
  const sizes = [];
  for (const CardSize of ["compact", "standard", "large", "library"]) { await rerender({ MuteHoverVideo: true, CardSize, MobileCardSize: CardSize === "large" ? "standard" : CardSize, n: CardSize }); sizes.push(`${cards()[0].offsetWidth}x${cards()[0].offsetHeight}`); }
  const native = $(".resume .cardScalable");
  check("sizes differ, library equals Jellyfin's cards", new Set(sizes).size >= 3 && sizes[3] === `${native.offsetWidth}x${native.offsetHeight}`, sizes.join(" "));
  for (const CardDesign of ["cinematic-classic", "cinematic", "compact-pill", "neon-glow", "jellyfin-dark", "jellyfin-light"]) {
    await rerender({ CardDesign, CardSize: "standard", MobileCardSize: "standard" });
    hover(cards()[1]); await until(() => $(".is-playing"));
    const stage = $(".is-open .studio-hub-stage"), img = cards()[1].querySelector(".studio-hub-art");
    check(`theme ${CardDesign}`, !!$(`.theme-${CardDesign}`) && getComputedStyle(cards()[1]).borderTopWidth !== "0px" && Math.abs(stage.offsetWidth - cards()[1].offsetWidth) < 5 && !img.src && !!$(".is-playing")); leave();
  }
  await rerender({ CardDesign: "disney-plus" });
  check("the old default becomes Premiere", !!$(".theme-premiere"));
  await rerender({ ClickAction: "library" });
  click(cards()[5]); await wait(100);
  check("click action: studio page", location.hash.startsWith("#/details?id=studio5"), location.hash);
  await rerender({ ClickAction: "list" });
  click(cards()[5]); await wait(100);
  check("click action: list", location.hash.startsWith("#/list?") && location.hash.includes("studioId=studio5"), location.hash);
  await rerender({ ClickAction: "modal", Studios: [
    { Id: "mine", Name: "Small Harbour", Aliases: ["small harbour films"], LogoUrl: "", VideoUrl: "", IsEnabled: true, Order: 2 },
    { Id: "broken", Name: "Broken Logo", Aliases: [], LogoUrl: "studios/none.png", VideoUrl: "", IsEnabled: true, Order: 1 },
    { Id: "mine", Name: "Duplicate", Aliases: [], IsEnabled: true, Order: 3 },
    { Id: "off", Name: "Off", Aliases: [], IsEnabled: false, Order: 4 }] });
  await wait(500);
  check("own studios: order, duplicates, disabled", cards().map((c) => c.dataset.studioId).join() === "broken,mine");
  check("own studio gets a picture from the library", cards()[1].classList.contains("has-art") && cards()[1].querySelector(".studio-hub-art").src.startsWith("data:"));
  check("a missing logo falls back to the name", cards()[0].textContent.includes("Broken Logo"));
  click(cards()[0]);
  check("empty studio says so", await until(() => $(".studio-hubs-modal__empty")?.textContent.startsWith("Aucun titre")));
  $(".studio-hubs-modal__close").click(); await wait(300);
  delete fakeConfig.Studios;
  await rerender({ IsEnabled: false });
  check("disabled: the row is gone", !$("#studio-hubs"));
  await rerender({ IsEnabled: true, InitialHoverPreloadCount: 5 });

  // Playback
  const film = document.createElement("div");
  film.className = "videoPlayerContainer";
  film.innerHTML = '<video></video><div class="osd"></div>';
  click(cards()[0]); await wait(600);
  document.body.prepend(film); await wait(700);
  check("film starts: dialog and videos are gone", !$(".studio-hubs-modal") && !$("#studio-hubs video"));
  Object.keys(count).forEach((k) => { count[k] = 0; });
  for (let i = 0; i < 25; i++) { // what Jellyfin does on screen during a film
    film.lastChild.textContent = i; film.lastChild.className = "osd" + i; document.body.classList.toggle("mouseIdle");
    $(".skinHeader").append(document.createElement("i")); await wait(120);
  }
  check("3 s of film: no frame, timer or observer callback", count.frames + count.timers + count.observers === 0, JSON.stringify(count));
  film.remove(); await wait(800);
  hover(cards()[0]); await wait(900);
  check("back home: the row works again", !!$(".is-open.is-playing")); leave();
  location.hash = "#/video"; await wait(100);
  hover(cards()[0]); await wait(400);
  check("player address alone stops it too", !$(".is-open") && !$("#studio-hubs video"));
  location.hash = "#/home"; await wait(600);
  check("one row at the end", $$("#studio-hubs").length === 1 && cards().length === 18);

  const passed = lines.filter((l) => l.startsWith("PASS")).length, total = lines.filter((l) => !l.startsWith("NOTE")).length;
  const log = document.createElement("pre");
  log.id = "log"; log.textContent = `${passed}/${total} passed\n` + lines.join("\n");
  document.body.append(log);
})();
