/**
 * StudioHubs Enhanced Client Script
 */

(function () {
  "use strict";

  const BOOT_KEY = "__studioHubsEnhancedInitialized";
  if (window[BOOT_KEY]) return;
  window[BOOT_KEY] = true;

  const SECTION_ID = "studio-hubs";
  const MODAL_ID = "studio-hubs-modal";

  let cachedConfig = null;
  let isRendering = false;
  let isPlaybackActive = false;
  let renderContainerRetryCount = 0;
  const MAX_CONTAINER_RETRIES = 10;
  let renderTimer = null;
  let mutationTimer = null;

  // Multi-language dictionary for titles
  const TITLE_LOCALIZATIONS = {
    en: "Studio Collections",
    de: "Studio-Sammlungen",
    es: "Colecciones de estudios",
    fr: "Collections de studios",
    it: "Collezioni degli studi",
    nl: "Studiocollecties",
    pt: "Coleções de estúdios",
    pl: "Kolekcje wytwórni",
    da: "Studiesamlinger",
    sv: "Studiosamlingar",
    no: "Studiesamlinger",
    nb: "Studiesamlinger",
    nn: "Studiesamlingar",
    fi: "Studiokokoelmat",
    cs: "Sbírky studií",
    sk: "Zbierky štúdií",
    hu: "Stúdiógyűjtemények",
    tr: "Stüdyo Koleksiyonları",
    ro: "Colecții de studiouri"
  };

  // Keywords for language fallback detection
  const DICTIONARY_CONTINUE_WATCHING = [
    "continue watching", "weiterschauen", "continuar viendo", "reprendre", "reprendre la lecture",
    "riprendi la visione", "kontynuuj oglądanie", "fortsätt titta", "verder kijken",
    "proseguir", "fortsæt med at se", "fortsett å se", "jatka katselua", "pokračovat ve sledování",
    "izlemeye devam et"
  ];

  const DICTIONARY_NEXT_UP = [
    "next up", "als nächstes", "proximo", "prochain", "da guardare", "następne",
    "nästa", "volgende", "næste", "neste", "seuraavaksi", "další", "sonraki"
  ];

  const DICTIONARY_LATEST = [
    "kürzlich hinzugefügt", "kürzlich hinzugefügte", "kürzlich", "hinzugefügt", "zuletzt hinzugefügt", "neueste",
    "recently added", "latest in", "latest", "newly added",
    "reciente en", "reciente", "recientes", "últimos", "últimas", "añadido recientemente", "añadidos recientemente",
    "ajouts récents", "récemment ajoutés", "récemment ajoutée", "récemment", "nouveautés",
    "recenti", "aggiunti di recente", "ultimi",
    "onlangs toegevoegd", "recent toegevoegd", "nieuwste",
    "adicionados recentemente", "recentes", "novidades",
    "ostatnio dodane", "nyligen tillagt", "senest tilføjet", "sist lagt til", "viimeksi lisätyt",
    "nedávno přidané", "son eklenenler", "legutóbb hozzáadva"
  ];

  const DICTIONARY_MY_MEDIA = [
    "my media", "meine medien", "mis medios", "mes médias", "i miei media", "moje media",
    "mina medier", "mijn media", "meus arquivos", "mine medier", "omat mediat", "má média", "medyalarım"
  ];

  // MARK: API & Config

  const DEFAULT_STUDIOS = [
    { id: "netflix", name: "Netflix", aliases: ["netflix"], logoUrl: "Resources/studios/netflix.webp", videoUrl: "Resources/videos/netflix.mp4", isEnabled: true, isDefault: true, order: 1 },
    { id: "disney", name: "Disney+", aliases: ["disney plus", "disney+ originals", "disney plus originals"], logoUrl: "Resources/studios/disney.webp", videoUrl: "Resources/videos/disney.mp4", isEnabled: true, isDefault: true, order: 2 },
    { id: "apple-tv-plus", name: "Apple TV+", aliases: ["apple tv", "apple tv plus", "apple original", "apple originals", "apple tv+ originals", "apple studios"], logoUrl: "Resources/studios/apple-tv-plus.png", videoUrl: "Resources/videos/apple-tv-plus.mp4", isEnabled: true, isDefault: true, order: 3 },
    { id: "dc", name: "DC", aliases: ["dc entertainment", "dc studios", "dc comics"], logoUrl: "Resources/studios/dc.webp", videoUrl: "Resources/videos/dc.mp4", isEnabled: true, isDefault: true, order: 4 },
    { id: "marvel-studios", name: "Marvel Studios", aliases: ["marvel", "marvel entertainment", "marvel studios llc"], logoUrl: "Resources/studios/marvel-studios.webp", videoUrl: "Resources/videos/marvel-studios.mp4", isEnabled: true, isDefault: true, order: 5 },
    { id: "pixar", name: "Pixar", aliases: ["pixar animation studios", "disney pixar"], logoUrl: "Resources/studios/pixar.webp", videoUrl: "Resources/videos/pixar.mp4", isEnabled: true, isDefault: true, order: 6 },
    { id: "walt-disney-pictures", name: "Walt Disney Pictures", aliases: ["walt disney animation studios", "walt disney studios motion pictures", "walt disney"], logoUrl: "Resources/studios/walt-disney-pictures.webp", videoUrl: "Resources/videos/walt-disney-pictures.mp4", isEnabled: true, isDefault: true, order: 7 },
    { id: "warner-bros-pictures", name: "Warner Bros. Pictures", aliases: ["warner bros", "warner bros.", "warner brothers", "warner animation group"], logoUrl: "Resources/studios/warner-bros-pictures.webp", videoUrl: "Resources/videos/warner-bros-pictures.mp4", isEnabled: true, isDefault: true, order: 8 },
    { id: "lucasfilm-ltd", name: "Lucasfilm Ltd.", aliases: ["lucasfilm", "lucasfilm ltd"], logoUrl: "Resources/studios/lucasfilm-ltd.webp", videoUrl: "Resources/videos/lucasfilm-ltd.mp4", isEnabled: true, isDefault: true, order: 9 },
    { id: "columbia-pictures", name: "Columbia Pictures", aliases: ["columbia", "columbia pictures industries"], logoUrl: "Resources/studios/columbia-pictures.webp", videoUrl: "Resources/videos/columbia-pictures.mp4", isEnabled: true, isDefault: true, order: 10 },
    { id: "paramount-pictures", name: "Paramount Pictures", aliases: ["paramount", "paramount pictures corporation"], logoUrl: "Resources/studios/paramount-pictures.webp", videoUrl: "Resources/videos/paramount-pictures.mp4", isEnabled: true, isDefault: true, order: 11 },
    { id: "metro-goldwyn-mayer", name: "MGM Studios", aliases: ["mgm", "metro goldwyn mayer", "metro-goldwyn-mayer", "metro-goldwyn-mayer studios", "amazon mgm studios"], logoUrl: "Resources/studios/metro-goldwyn-mayer.png", videoUrl: "Resources/videos/metro-goldwyn-mayer.mp4", isEnabled: true, isDefault: true, order: 12 },
    { id: "sony-pictures", name: "Sony Pictures", aliases: ["sony", "sony pictures entertainment", "sony pictures classics", "sony pictures animation", "sony pictures television"], logoUrl: "Resources/studios/sony.png", videoUrl: "Resources/videos/sony.mp4", isEnabled: true, isDefault: true, order: 13 },
    { id: "dreamworks-animation", name: "DreamWorks Animation", aliases: ["dreamworks", "dreamworks pictures"], logoUrl: "Resources/studios/dreamworks-animation.webp", videoUrl: "Resources/videos/dreamworks-animation.mp4", isEnabled: true, isDefault: true, order: 14 },
    { id: "lionsgate", name: "Lionsgate", aliases: ["lions gate", "lions gate entertainment", "lions gate entertainment corp", "lions gate films"], logoUrl: "Resources/studios/lionsgate.webp", videoUrl: "Resources/videos/lionsgate.mp4", isEnabled: true, isDefault: true, order: 15 },
    { id: "prime", name: "Amazon Prime", aliases: ["amazon studios", "prime video", "amazon prime video"], logoUrl: "Resources/studios/prime.png", videoUrl: "Resources/videos/prime.mp4", isEnabled: true, isDefault: true, order: 16 },
    { id: "universal", name: "Universal", aliases: ["universal pictures", "universal studios"], logoUrl: "Resources/studios/universal.webp", videoUrl: "Resources/videos/universal.mp4", isEnabled: true, isDefault: true, order: 17 },
    { id: "fox", name: "Fox", aliases: ["20th century fox", "20th century studios", "twentieth century fox", "twentieth century studios", "fox searchlight pictures", "searchlight pictures"], logoUrl: "Resources/studios/fox.png", videoUrl: "Resources/videos/fox.mp4", isEnabled: true, isDefault: true, order: 18 }
  ];

  /**
   * Normalizes raw plugin configuration from either camelCase or PascalCase API responses.
   * @param {Object} raw - Raw configuration object from the server or fallback defaults.
   * @returns {Object|null} Normalized configuration object.
   */
  function normalizeConfig(raw) {
    if (!raw) return null;
    let rawStudios = raw.studios || raw.Studios;
    if (!Array.isArray(rawStudios) || rawStudios.length === 0) {
      rawStudios = DEFAULT_STUDIOS;
    }

    // Deduplicate studios by ID
    const seenStudioIds = new Set();
    const uniqueRawStudios = [];
    for (const s of rawStudios) {
      const sid = String(s.id || s.Id || "").toLowerCase().trim();
      if (!sid || !seenStudioIds.has(sid)) {
        if (sid) seenStudioIds.add(sid);
        uniqueRawStudios.push(s);
      }
    }

    const studios = uniqueRawStudios.map((s, idx) => ({
      id: s.id || s.Id || "",
      name: s.name || s.Name || "",
      aliases: s.aliases || s.Aliases || [],
      logoUrl: s.logoUrl || s.LogoUrl || "",
      videoUrl: s.videoUrl || s.VideoUrl || "",
      isEnabled: s.isEnabled !== false && s.IsEnabled !== false,
      isDefault: s.isDefault === true || s.IsDefault === true,
      order: typeof s.order === "number" ? s.order : (typeof s.Order === "number" ? s.Order : (idx + 1))
    }));

    return {
      isEnabled: raw.isEnabled !== false && raw.IsEnabled !== false,
      // "disney-plus" was the default before 2.0, so it is rarely a choice. That look is now called "cinematic-classic".
      cardDesign: (raw.cardDesign || raw.CardDesign || "premiere").replace(/^(disney-plus|glassmorphism)$/, "premiere"),
      cardSize: raw.cardSize || raw.CardSize || "standard",
      mobileCardSize: raw.mobileCardSize || raw.MobileCardSize || "compact",
      sectionTitle: raw.sectionTitle || raw.SectionTitle || "",
      hideSectionTitle: raw.hideSectionTitle === true || raw.HideSectionTitle === true,
      placement: raw.placement || raw.Placement || "BelowContinueWatching",
      customPlacementSelector: raw.customPlacementSelector || raw.CustomPlacementSelector || "",
      hoverVideo: raw.hoverVideo !== false && raw.HoverVideo !== false,
      muteHoverVideo: raw.muteHoverVideo !== false && raw.MuteHoverVideo !== false,
      clickAction: raw.clickAction || raw.ClickAction || "modal",
      initialHoverPreloadCount: raw.initialHoverPreloadCount ?? raw.InitialHoverPreloadCount ?? 5,
      randomOrder: raw.randomOrder === true || raw.RandomOrder === true,
      studios: studios
    };
  }

  /**
   * Fetches the latest plugin configuration from the backend API, falling back to ApiClient or defaults.
   * @returns {Promise<Object>} The normalized configuration.
   */
  async function fetchConfig() {
    try {
      const ts = Date.now();
      const headers = { Accept: "application/json" };
      if (window.ApiClient?.accessToken?.()) {
        headers["Authorization"] = `MediaBrowser Token="${window.ApiClient.accessToken()}"`;
      }
      const res = await fetch(`/StudioHubsEnhanced/Config?ts=${ts}`, {
        cache: "no-store",
        headers: headers
      });
      if (res.ok) {
        const data = await res.json();
        cachedConfig = normalizeConfig(data);
        return cachedConfig;
      }
    } catch (e) {
      console.warn("🎥Studio Hubs Enhanced: Failed to fetch /StudioHubsEnhanced/Config, trying fallback:", e);
    }

    if (window.ApiClient?.getPluginConfiguration) {
      try {
        const pluginConfig = await window.ApiClient.getPluginConfiguration("0a9e88af-7bbf-4bcb-bcd1-b943d5c6564c");
        if (pluginConfig) {
          cachedConfig = normalizeConfig(pluginConfig);
          return cachedConfig;
        }
      } catch { }
    }

    if (!cachedConfig) {
      cachedConfig = normalizeConfig({
        isEnabled: true,
        cardDesign: "premiere",
        cardSize: "standard",
        mobileCardSize: "compact",
        placement: "BelowContinueWatching",
        hideSectionTitle: false,
        studios: DEFAULT_STUDIOS
      });
    }
    return cachedConfig;
  }

  /**
   * Resolves a relative asset or resource path into a full StudioHubsEnhanced endpoint URL.
   * @param {string} url - Raw URL or relative resource path.
   * @returns {string|null} Resolved URL or null if empty.
   */
  function resolveUrl(url) {
    if (!url) return null;
    const trimmed = String(url).trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("/")) {
      return trimmed;
    }
    const clean = trimmed.replace(/^\/+/, "");
    if (!clean.startsWith("Resources/") && !clean.startsWith("Assets/") && !clean.startsWith("videos/") && !clean.startsWith("studios/")) {
      return `/StudioHubsEnhanced/Resources/${clean}`;
    }
    return `/StudioHubsEnhanced/${clean}`;
  }

  // MARK: View & Home Detection

  function isHomePage() {
    const hash = window.location.hash || "";
    if (!hash || hash === "#" || hash === "#/" || hash.startsWith("#/home") || hash.startsWith("#/index")) {
      return true;
    }
    const page = document.querySelector("#indexPage:not(.hide), #homePage:not(.hide)");
    return !!page;
  }

  function getHomeContainer() {
    const page = document.querySelector("#indexPage:not(.hide), #homePage:not(.hide)");
    if (!page) return null;
    return page.querySelector(".homeSectionsContainer") || page.querySelector(".sections") || page.querySelector(".itemsContainer") || page;
  }

  function getElementTitleText(el) {
    if (!el) return "";
    const titleEl = el.querySelector(".sectionTitle") || el.querySelector("h1, h2, h3, h4") || el.querySelector("[data-role='title']");
    return String(titleEl?.textContent || "").toLowerCase().trim();
  }

  function getAllElementTitleTexts(el) {
    if (!el) return "";
    const titles = Array.from(el.querySelectorAll(".sectionTitle, h1, h2, h3, h4, [data-role='title'], .sectionTitleTextButton"));
    return titles.map((t) => t.textContent.toLowerCase().trim()).join(" ");
  }

  function matchesKeywords(text, keywords) {
    if (!text || !Array.isArray(keywords)) return false;
    return keywords.some((kw) => kw && text.includes(kw.toLowerCase()));
  }

  function findContinueWatchingSection(children) {
    // Structural match (data-monitor="videoplayback,markplayed")
    const structural = children.find((c) => c.querySelector('.itemsContainer[data-monitor*="videoplayback"]') || c.querySelector('a[href*="resume"]'));
    if (structural) return structural;

    // Globalize live translation
    const translated = window.globalize?.translate?.("HeaderContinueWatching")?.toLowerCase();
    if (translated) {
      const match = children.find((c) => getElementTitleText(c).includes(translated));
      if (match) return match;
    }

    // Dictionary fallback
    return children.find((c) => matchesKeywords(getElementTitleText(c), DICTIONARY_CONTINUE_WATCHING)) || null;
  }

  function findNextUpSection(children) {
    // Structural match (a[href*="nextup"])
    const structural = children.find((c) => c.querySelector('a[href*="nextup"]'));
    if (structural) return structural;

    // Globalize live translation
    const translated = window.globalize?.translate?.("NextUp")?.toLowerCase();
    if (translated) {
      const match = children.find((c) => getElementTitleText(c).includes(translated));
      if (match) return match;
    }

    // Dictionary fallback
    return children.find((c) => matchesKeywords(getElementTitleText(c), DICTIONARY_NEXT_UP)) || null;
  }

  function findLatestSections(children) {
    return children.filter((c) => {
      // Exclude continue watching and next up
      if (c.querySelector('.itemsContainer[data-monitor*="videoplayback"]') || c.querySelector('a[href*="nextup"]')) {
        return false;
      }
      // Exclude library folder tiles (My Media)
      if (c.querySelector('.card[data-type="CollectionFolder"], .card[data-type="UserView"]')) {
        return false;
      }

      // Structural match on latest route links (supports both legacy section=latest and modern tab=1/tab=3 links)
      if (c.querySelector('a[href*="section=latest"], a[href*="latest"], a[href*="topParentId"][href*="tab="], a.sectionTitleTextButton[href*="tab="]')) {
        return true;
      }

      // Live translation check if globalize is present
      const translated = window.globalize?.translate?.("HeaderLatest")?.toLowerCase() ||
        window.globalize?.translate?.("LatestFromLibrary", "")?.toLowerCase();
      if (translated && getAllElementTitleTexts(c).includes(translated)) {
        return true;
      }

      // Keyword check across all title headings in this container
      const allTitles = getAllElementTitleTexts(c);
      if (matchesKeywords(allTitles, DICTIONARY_LATEST)) {
        return true;
      }

      return false;
    });
  }

  function findLatestSection(children) {
    const all = findLatestSections(children);
    if (all.length === 0) return null;
    // Prefer visible (unhidden) sections if available
    const visible = all.filter((c) => !c.classList.contains("hide") && (!c.querySelector(".verticalSection") || c.querySelector(".verticalSection:not(.hide)")));
    if (visible.length > 0) {
      return visible[visible.length - 1];
    }
    return all[all.length - 1];
  }

  function findMyMediaSection(children) {
    // Structural match (library buttons or cards)
    const structural = children.find((c) => c.querySelector('.card[data-type="CollectionFolder"], .card[data-type="UserView"]') || c.classList.contains("section0"));
    if (structural) return structural;

    // Globalize live translation
    const translated = window.globalize?.translate?.("HeaderMyMedia")?.toLowerCase();
    if (translated) {
      const match = children.find((c) => getElementTitleText(c).includes(translated));
      if (match) return match;
    }

    // Dictionary fallback
    return children.find((c) => matchesKeywords(getElementTitleText(c), DICTIONARY_MY_MEDIA)) || null;
  }

  /**
   * Synchronizes the "library" card size preset dimensions with Jellyfin's native home cards.
   * @param {HTMLElement} [section] - The StudioHubs section element.
   */
  function syncNativeCardDimensions(section) {
    if (!section) section = document.getElementById(SECTION_ID);
    if (!section) return;

    try {
      const container = getHomeContainer();
      if (!container) return;
      const children = Array.from(container.children).filter((el) => el !== section && el.nodeType === 1);
      const refSection = findContinueWatchingSection(children) || findMyMediaSection(children);
      if (!refSection) return;

      const refCard = refSection.querySelector(".cardScalable") ||
        refSection.querySelector(".cardBox") ||
        refSection.querySelector(".card");
      if (refCard) {
        const rect = refCard.getBoundingClientRect();
        if (rect.width >= 120 && rect.height >= 60) {
          section.style.setProperty("--studio-hub-native-width", `${Math.round(rect.width)}px`);
          section.style.setProperty("--studio-hub-native-height", `${Math.round(rect.height)}px`);
        }
      }
    } catch { }
  }

  // MARK: DOM Insertion Safeguards

  /**
   * Inserts a DOM node safely, catching any synchronous custom-element upgrade errors from sibling nodes.
   * @param {Node} parent - Target parent container.
   * @param {Node} node - Node to insert.
   * @param {Node|null} referenceNode - Sibling node before which to insert, or null to append.
   * @returns {boolean} True if insertion succeeded.
   */
  function safeInsert(parent, node, referenceNode) {
    try {
      parent.insertBefore(node, referenceNode);
      return true;
    } catch (err) {
      console.error("🎥Studio Hubs Enhanced: safeInsert failed:", err);
      return false;
    }
  }

  // MARK: Section Placement (Loop-Safe & Idempotent)

  /**
   * Places the StudioHubs section at the configured position inside the Jellyfin home container.
   * @param {HTMLElement} container - The home sections container.
   * @param {HTMLElement} section - The StudioHubs section element.
   * @param {Object} config - Normalized plugin configuration.
   */
  function placeSectionInContainer(container, section, config) {
    if (!container || !section) return;

    const placement = config.placement || "BelowContinueWatching";
    const children = Array.from(container.children).filter((el) => el !== section && el.nodeType === 1);

    if (placement === "Top") {
      if (container.firstElementChild === section) return;
      safeInsert(container, section, container.firstElementChild);
      return;
    }

    if (placement === "Bottom") {
      if (container.lastElementChild === section) return;
      safeInsert(container, section, null);
      return;
    }

    if (placement === "Custom" && config.customPlacementSelector) {
      try {
        const target = container.querySelector(config.customPlacementSelector);
        if (target && target.parentElement === container) {
          if (target.nextElementSibling === section) return;
          safeInsert(container, section, target.nextElementSibling);
          return;
        }
      } catch (e) {
        console.warn("🎥Studio Hubs Enhanced: Invalid customPlacementSelector:", e);
      }
    }

    let targetSection = null;
    let placeAfter = true;

    switch (placement) {
      case "AboveContinueWatching":
        targetSection = findContinueWatchingSection(children);
        placeAfter = false;
        break;
      case "BelowContinueWatching":
        targetSection = findContinueWatchingSection(children);
        placeAfter = true;
        break;
      case "AboveNextUp":
        targetSection = findNextUpSection(children);
        placeAfter = false;
        break;
      case "BelowNextUp":
        targetSection = findNextUpSection(children);
        placeAfter = true;
        break;
      case "BelowMyMedia":
        targetSection = findMyMediaSection(children);
        placeAfter = true;
        break;
      case "BelowRecentlyAdded":
        targetSection = findLatestSection(children);
        placeAfter = true;
        break;
      default:
        targetSection = findContinueWatchingSection(children);
        placeAfter = true;
        break;
    }

    let nodeToPlace = targetSection;
    while (nodeToPlace && nodeToPlace.parentElement && nodeToPlace.parentElement !== container) {
      nodeToPlace = nodeToPlace.parentElement;
    }

    if (nodeToPlace && nodeToPlace.parentElement === container) {
      if (placeAfter) {
        if (nodeToPlace.nextElementSibling === section) return;
        safeInsert(container, section, nodeToPlace.nextElementSibling);
      } else {
        if (nodeToPlace.previousElementSibling === section) return;
        safeInsert(container, section, nodeToPlace);
      }
      return;
    }

    // Smart fallbacks if the chosen section does not exist on this user's home screen
    if (placement === "BelowRecentlyAdded") {
      const fallbackNextUp = findNextUpSection(children);
      if (fallbackNextUp) {
        if (fallbackNextUp.nextElementSibling === section) return;
        safeInsert(container, section, fallbackNextUp.nextElementSibling);
        return;
      }
    }

    const fallbackContinue = findContinueWatchingSection(children);
    if (fallbackContinue) {
      if (fallbackContinue.nextElementSibling === section) return;
      safeInsert(container, section, fallbackContinue.nextElementSibling);
      return;
    }

    const fallbackMyMedia = findMyMediaSection(children);
    if (fallbackMyMedia) {
      if (fallbackMyMedia.nextElementSibling === section) return;
      safeInsert(container, section, fallbackMyMedia.nextElementSibling);
      return;
    }

    if (placement === "BelowRecentlyAdded" || placement === "Bottom") {
      if (container.lastElementChild === section) return;
      safeInsert(container, section, null);
      return;
    }

    // Default to top if nothing else found
    if (container.firstElementChild === section) return;
    safeInsert(container, section, container.firstElementChild);
  }

  // MARK: Section Header & Language

  /**
   * Resolves the active Jellyfin user display language using localStorage user/device preferences,
   * the document lang attribute, legacy globalize, and browser navigator fallback.
   * @returns {string} Two-letter lowercase language code (e.g. "de", "en").
   */
  function getUserLanguage() {
    let locale = null;

    // 1. Check Jellyfin per-user / per-device language in localStorage
    try {
      const userId = window.ApiClient?.getCurrentUserId?.();
      if (userId) {
        const userLang = localStorage.getItem(`${userId}-language`);
        if (userLang && userLang !== "auto") {
          locale = userLang;
        }
      }
      if (!locale) {
        const deviceId = window.ApiClient?.deviceId?.();
        if (deviceId) {
          const deviceLang = localStorage.getItem(`${deviceId}-language`);
          if (deviceLang && deviceLang !== "auto") {
            locale = deviceLang;
          }
        }
      }
      if (!locale) {
        const genericLang = localStorage.getItem("language");
        if (genericLang && genericLang !== "auto") {
          locale = genericLang;
        }
      }
    } catch { }

    // 2. Check <html lang="...">
    if (!locale) {
      const langAttr = document.documentElement?.getAttribute("lang");
      if (langAttr) {
        locale = langAttr;
      }
    }

    // 3. Legacy globalize & browser navigator fallback
    if (!locale) {
      try {
        locale = window.globalize?.culture?.() || navigator.language || navigator.userLanguage || "en";
      } catch {
        locale = "en";
      }
    }

    return String(locale).trim().toLowerCase().split(/[-_]/)[0] || "en";
  }

  /**
   * Returns the section heading text, using either the custom title or an auto-localized default.
   * @param {Object} config - Normalized plugin configuration.
   * @returns {string} The resolved heading text.
   */
  function getSectionTitle(config) {
    if (config.sectionTitle && String(config.sectionTitle).trim()) {
      return String(config.sectionTitle).trim();
    }

    const lang = getUserLanguage();
    return TITLE_LOCALIZATIONS[lang] || TITLE_LOCALIZATIONS.en;
  }

  // MARK: Studio URL Resolution

  const studioUrlCache = new Map();
  const studioIdsCache = new Map();

  /**
   * Resolves all matching Jellyfin Studio IDs for a studio entry and its configured aliases.
   * @param {Object} studio - Studio configuration object.
   * @returns {Promise<string[]>} Array of matched Jellyfin studio IDs.
   */
  async function resolveStudioSectionIds(studio) {
    const cacheKey = studio.id || studio.name;
    if (studioIdsCache.has(cacheKey)) {
      return studioIdsCache.get(cacheKey);
    }

    const searchTerms = [studio.name, ...(studio.aliases || [])].filter(Boolean);
    const userId = window.ApiClient?.getCurrentUserId?.() || "";
    const matchedIds = new Set();

    if (window.ApiClient) {
      // Check Jellyfin's /Studios endpoint for matching studios
      for (const term of searchTerms) {
        try {
          const qs = new URLSearchParams({
            SearchTerm: term,
            Recursive: "true",
            Limit: "25"
          });
          if (userId) qs.set("userId", userId);
          const res = await window.ApiClient.getJSON(window.ApiClient.getUrl(`Studios?${qs.toString()}`));
          if (res && Array.isArray(res.Items)) {
            for (const item of res.Items) {
              const nameLower = (item.Name || "").toLowerCase().trim();
              const isMatch = searchTerms.some((st) => {
                const stLower = st.toLowerCase().trim();
                return nameLower === stLower || nameLower.includes(stLower) || stLower.includes(nameLower);
              });
              if (isMatch && item.Id) {
                matchedIds.add(item.Id);
              }
            }
          }
        } catch (e) { }
      }

      // if nothing matched directly via /Studios, search items that have Studios populated
      if (matchedIds.size === 0) {
        for (const term of searchTerms) {
          try {
            const qs = new URLSearchParams({
              StartIndex: "0",
              Limit: "10",
              Recursive: "true",
              IncludeItemTypes: "Movie,Series",
              Fields: "Studios",
              SearchTerm: term
            });
            const res = await window.ApiClient.getJSON(window.ApiClient.getUrl(`Users/${userId}/Items?${qs.toString()}`));
            if (res && Array.isArray(res.Items)) {
              for (const item of res.Items) {
                if (Array.isArray(item.Studios)) {
                  for (const s of item.Studios) {
                    const sLower = (s.Name || "").toLowerCase().trim();
                    if (searchTerms.some((st) => sLower.includes(st.toLowerCase().trim()) || st.toLowerCase().trim().includes(sLower))) {
                      if (s.Id) matchedIds.add(s.Id);
                    }
                  }
                }
              }
            }
          } catch (e) { }
        }
      }
    }

    const result = Array.from(matchedIds);
    if (userId) studioIdsCache.set(cacheKey, result); // not before login
    return result;
  }

  /**
   * Resolves the target Jellyfin navigation hash URL for a studio card ("list" or "library" mode).
   * @param {Object} studio - Studio configuration object.
   * @param {Object} config - Normalized plugin configuration.
   * @returns {Promise<string>} Target hash URL.
   */
  async function resolveStudioUrl(studio, config) {
    const mode = config?.clickAction || "modal";
    const cacheKey = `${studio.id || studio.name}_${mode}`;
    if (studioUrlCache.has(cacheKey)) {
      return studioUrlCache.get(cacheKey);
    }

    const serverId = window.ApiClient?.serverId?.() || "";
    const resolvedIds = await resolveStudioSectionIds(studio);
    const matchedId = resolvedIds.length > 0 ? resolvedIds[0] : null;

    const appendParams = (qs) => {
      qs.set("includeItemTypes", "Movie,Series");
      qs.set("recursive", "true");
      if (serverId) qs.set("serverId", serverId);
      return qs;
    };

    let url = "";
    if (matchedId) {
      if (mode === "list") {
        const listQs = appendParams(new URLSearchParams());
        listQs.set("studioId", matchedId);
        listQs.set("studioIds", resolvedIds.join(","));
        listQs.set("name", studio.name);
        url = `#/list?${listQs.toString()}`;
      } else {
        // Native Jellyfin Studio details page (with Movies and Series tabs)
        url = `#/details?id=${matchedId}${serverId ? `&serverId=${serverId}` : ""}`;
      }
    } else {
      url = `#/search?query=${encodeURIComponent(studio.name)}`;
    }

    if (studioIdsCache.has(studio.id || studio.name)) studioUrlCache.set(cacheKey, url);
    return url;
  }

  // MARK: Cards

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let openCard = null;
  let openTimer = null;
  let settleTimer = null;
  let prewarmedCount = 0;

  /**
   * Returns the still that illustrates a built-in studio, taken from its intro video.
   * Custom studios have none, they get a backdrop from the library instead (see warmCard).
   */
  function getStillUrl(studio) {
    const builtIn = DEFAULT_STUDIOS.find((s) => s.id === studio.id);
    return builtIn && studio.videoUrl === builtIn.videoUrl
      ? resolveUrl(builtIn.videoUrl.replace("videos/", "stills/").replace(".mp4", ".webp"))
      : null;
  }

  /** Newest titles of a studio, used for the caption and the artwork. */
  const studioTitlesCache = new Map();
  function fetchStudioTitles(studio) {
    const key = studio.id || studio.name;
    if (!studioTitlesCache.has(key)) {
      studioTitlesCache.set(key, (async () => {
        const userId = window.ApiClient?.getCurrentUserId?.();
        if (!userId) throw new Error("not logged in");
        const ids = await resolveStudioSectionIds(studio);
        if (!ids.length) return [];
        const qs = new URLSearchParams({
          Limit: "8",
          Recursive: "true",
          IncludeItemTypes: "Movie,Series",
          SortBy: "DateCreated,SortName",
          SortOrder: "Descending",
          StudioIds: ids.join(",")
        });
        const res = await window.ApiClient.getJSON(window.ApiClient.getUrl(`Users/${userId}/Items?${qs}`));
        return Array.isArray(res?.Items) ? res.Items : [];
      })().catch(() => {
        studioTitlesCache.delete(key); // try again next time
        return [];
      }));
    }
    return studioTitlesCache.get(key);
  }

  /** Pixels to ask Jellyfin for, so a picture is sharp on a 4K screen and light on a small one. In steps, because the server keeps a copy of each size. */
  function getImageWidth(cssWidth) {
    return Math.ceil(cssWidth * (window.devicePixelRatio || 1) / 160) * 160;
  }

  /** The same for a box that a 16:9 picture covers. */
  function getCoverWidth(box) {
    return getImageWidth(Math.max(box.offsetWidth, box.offsetHeight * 16 / 9));
  }

  function getBackdropUrl(items, maxWidth) {
    const item = items.find((i) => i.BackdropImageTags?.length);
    return item
      ? window.ApiClient.getScaledImageUrl(item.Id, { type: "Backdrop", tag: item.BackdropImageTags[0], maxWidth, quality: 90 })
      : null;
  }

  function createVideo(url, config) {
    const video = document.createElement("video");
    video.className = "studio-hub-video";
    video.loop = true;
    video.playsInline = true;
    video.muted = config.muteHoverVideo !== false;
    video.preload = "none";
    video.tabIndex = -1;
    video.setAttribute("aria-hidden", "true");
    video.src = url;
    return video;
  }

  function playVideo(video) {
    if (reducedMotion.matches) return;
    video.play()?.catch(() => { }); // the browser may refuse autoplay with sound
  }

  /** Stops a video and frees its decoder and its download. */
  function releaseVideo(video) {
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
  }

  function getCardVideo(card) {
    let video = card.querySelector(".studio-hub-video");
    if (!video && card.studioHub.videoUrl) {
      video = createVideo(card.studioHub.videoUrl, card.studioHub.config);
      video.addEventListener("playing", () => card.classList.toggle("is-playing", card === openCard));
      card.querySelector(".studio-hub-art").after(video);
    }
    return video;
  }

  function setArtwork(card, url) {
    const art = card.querySelector(".studio-hub-art");
    art.onload = () => card.classList.add("has-art");
    art.src = url;
  }

  /** Does the work of a card that is about to be seen, so cards far down the row cost nothing. */
  function warmCard(card) {
    const { studio, config, videoUrl, wantsBackdrop } = card.studioHub;
    if (card.studioHub.warm) return;
    card.studioHub.warm = true;

    resolveStudioUrl(studio, config).then((url) => url && card.setAttribute("href", url));
    fetchStudioTitles(studio).then((items) => {
      card.querySelector(".studio-hub-caption").textContent = items.slice(0, 4).map((i) => i.Name).join(", ");
      const backdrop = wantsBackdrop && getBackdropUrl(items, getCoverWidth(card.querySelector(".studio-hub-stage")));
      if (backdrop) setArtwork(card, backdrop);
    });

    if (videoUrl && prewarmedCount < config.initialHoverPreloadCount) {
      prewarmedCount++;
      getCardVideo(card).preload = "metadata";
    }
  }

  let warmObserver = null;
  function observeCard(card) {
    if (typeof IntersectionObserver !== "function") {
      warmCard(card);
      return;
    }
    warmObserver ||= new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        warmObserver.unobserve(entry.target);
        warmCard(entry.target);
      }
    }, { rootMargin: "200px" });
    warmObserver.observe(card);
  }

  /**
   * Slides the neighbours aside so the open card has room for its wide picture.
   * Only transforms change: the row keeps its width, so Jellyfin's scroller never has to measure again.
   */
  function makeRoom(card, byKeyboard) {
    const row = card.parentElement;
    if (getComputedStyle(row).direction === "rtl") return; // shortcut: right-to-left cards open without a slide, mirror the maths if an RTL title language is added
    const width = card.offsetWidth;
    const extra = card.querySelector(".studio-hub-stage").offsetWidth - width;
    const frame = row.parentElement.getBoundingClientRect();
    const style = getComputedStyle(row.parentElement);
    const frameLeft = frame.left + parseFloat(style.paddingLeft);
    const frameRight = frame.right - parseFloat(style.paddingRight);

    const seen = card.getBoundingClientRect().left;
    const rest = seen - new DOMMatrix(getComputedStyle(card).transform).e; // its place in the closed row
    // Open under the pointer, or to both sides for the keyboard because Jellyfin centres the focused card.
    // Either way stay on the screen.
    const ideal = byKeyboard ? rest - extra / 2 : seen;
    const wanted = Math.max(frameLeft, Math.min(ideal, frameRight - extra - width));
    const before = Math.max(-extra, Math.min(wanted - rest, Math.max(0, frameLeft - rest)));

    const cards = Array.from(row.querySelectorAll(".studio-hub-card"));
    const index = cards.indexOf(card);
    cards.forEach((c, i) => c.style.setProperty("--hub-shift", `${Math.round(i > index ? before + extra : before)}px`));
  }

  /**
   * Centres the focused card. Jellyfin only does it on TV, and there it counts the slide of makeRoom;
   * on desktop it even cancels the browser's own scroll, so a card past the edge would stay out of sight.
   */
  function scrollToCard(card) {
    const row = card.parentElement;
    const scroller = row.parentElement;
    if (getComputedStyle(row).direction === "rtl") {
      scroller.toCenter?.(card);
      return;
    }
    const style = getComputedStyle(scroller);
    const visible = scroller.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const shift = new DOMMatrix(getComputedStyle(card).transform).e;
    const left = card.getBoundingClientRect().left - shift - row.getBoundingClientRect().left;
    scroller.scrollToPosition?.(left + (card.offsetWidth - visible) / 2);
  }

  function showCard(card, byKeyboard) {
    if (openCard === card || !card.isConnected || isPlaybackActive) return;
    closeCard(true);
    openCard = card;
    warmCard(card);
    card.classList.add("is-open");
    card.parentElement.classList.add("has-open");
    makeRoom(card, byKeyboard);
    const video = getCardVideo(card);
    if (video) playVideo(video);
  }

  function closeCard(keepRoom) {
    clearTimeout(openTimer);
    clearTimeout(settleTimer);
    if (!openCard) return;
    const card = openCard;
    openCard = null;
    card.classList.remove("is-open", "is-playing");
    const video = card.querySelector(".studio-hub-video");
    if (video) {
      video.pause();
      if (video.readyState) video.currentTime = 0;
    }
    const row = card.parentElement;
    if (!row || keepRoom) return;
    row.classList.remove("has-open");
    row.querySelectorAll(".studio-hub-card").forEach((c) => c.style.removeProperty("--hub-shift"));
  }

  /** Mouse, keyboard and remote handling for the whole row. */
  function bindRow(row) {
    let downX = 0;
    let downY = 0;

    row.addEventListener("pointerover", (e) => {
      const card = e.target.closest(".studio-hub-card");
      if (!card || e.pointerType === "touch" || e.buttons) return;
      clearTimeout(openTimer);
      // A short wait, so crossing the row does not open every card on the way
      openTimer = setTimeout(() => showCard(card), openCard ? 90 : 160);
    });
    row.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "touch") closeCard();
    });

    row.addEventListener("focusin", (e) => {
      const card = e.target.closest(".studio-hub-card");
      if (!card?.matches(":focus-visible")) return;
      clearTimeout(openTimer);
      // On TV Jellyfin has just started its own scroll, and a second one right away would cut its animation
      if (!document.documentElement.classList.contains("layout-tv")) scrollToCard(card);
      openTimer = setTimeout(() => {
        scrollToCard(card);
        showCard(card, true);
        // Place it again once the scroll is done
        settleTimer = setTimeout(() => card === openCard && makeRoom(card, true), 350);
      }, 160);
    });
    row.addEventListener("focusout", (e) => {
      if (!row.contains(e.relatedTarget)) closeCard();
    });

    row.addEventListener("keydown", (e) => {
      const card = e.target.closest(".studio-hub-card");
      if (!card || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        activateCard(card);
        return;
      }
      const cards = Array.from(row.querySelectorAll(".studio-hub-card"));
      const index = cards.indexOf(card);
      const step = getComputedStyle(row).direction === "rtl" ? -1 : 1;
      const next = {
        ArrowRight: cards[index + step],
        ArrowLeft: cards[index - step],
        Home: cards[0],
        End: cards[cards.length - 1]
      }[e.key];
      if (!next) return; // past either end Jellyfin decides
      e.preventDefault();
      e.stopPropagation();
      next.focus();
    });

    row.addEventListener("dragstart", (e) => e.preventDefault());
    row.addEventListener("pointerdown", (e) => {
      downX = e.clientX;
      downY = e.clientY;
    }, { passive: true });
    row.addEventListener("click", (e) => {
      const card = e.target.closest(".studio-hub-card");
      if (!card) return;
      // A drag that scrolls the row must never count as a click
      const dragged = e.detail && Math.hypot(e.clientX - downX, e.clientY - downY) > 6;
      if (!dragged && (e.ctrlKey || e.metaKey || e.shiftKey)) return; // the browser opens a new tab or window
      e.preventDefault();
      e.stopPropagation();
      if (!dragged) activateCard(card);
    }, { capture: true });
  }

  async function activateCard(card) {
    const { studio, config } = card.studioHub;
    closeCard();
    if (config.clickAction === "modal") {
      openStudioModal(card);
      return;
    }
    const targetUrl = await resolveStudioUrl(studio, config);
    if (window.Emby?.Page?.show) {
      window.Emby.Page.show(targetUrl.replace(/^#\/?/, ""));
    } else {
      window.location.hash = targetUrl;
    }
  }

  /**
   * Builds the logo. Every logo gets about the same area, whatever its proportions,
   * so a wide wordmark and a round badge carry the same weight.
   */
  function createLogo(studio) {
    const wrap = document.createElement("div");
    wrap.className = "studio-hub-logo-wrap";
    const showName = () => {
      const name = document.createElement("div");
      name.className = "studio-hub-title-fallback";
      name.textContent = studio.name;
      wrap.replaceChildren(name);
    };
    const logoUrl = resolveUrl(studio.logoUrl);
    if (!logoUrl) {
      showName();
      return wrap;
    }
    const img = document.createElement("img");
    img.className = "studio-hub-logo";
    img.alt = "";
    img.draggable = false;
    img.onload = () => {
      const ratio = (img.naturalWidth / img.naturalHeight) || 2; // an SVG without a size reports 0
      wrap.style.setProperty("--logo-width", `${Math.round(Math.min(78, 44 * Math.sqrt(ratio)))}%`);
    };
    img.onerror = showName;
    img.src = logoUrl;
    wrap.appendChild(img);
    return wrap;
  }

  /**
   * Builds an interactive studio hub card.
   * @param {Object} studio - Studio configuration object.
   * @param {Object} config - Normalized plugin configuration.
   * @returns {HTMLAnchorElement} The constructed card element.
   */
  function createCard(studio, config) {
    const card = document.createElement("a");
    card.className = `studio-hub-card size-${config.cardSize} mobile-size-${config.mobileCardSize}`;
    card.href = "#"; // the real address follows in warmCard, for "open in new tab"
    card.draggable = false;
    card.setAttribute("aria-label", studio.name);
    if (config.clickAction === "modal") {
      card.setAttribute("role", "button");
      card.setAttribute("aria-haspopup", "dialog");
    }
    card.dataset.studioId = studio.id || "";
    card.innerHTML = `
      <div class="studio-hub-stage">
        <img class="studio-hub-art" alt="" draggable="false">
        <div class="studio-hub-overlay"></div>
        <div class="studio-hub-caption" aria-hidden="true"></div>
      </div>`;
    card.appendChild(createLogo(studio));

    // Only Premiere shows artwork: the other themes are plain tiles and should not download any
    const isPremiere = config.cardDesign === "premiere";
    const stillUrl = getStillUrl(studio);
    if (isPremiere && stillUrl) setArtwork(card, stillUrl);
    card.studioHub = {
      studio,
      config,
      videoUrl: config.hoverVideo ? resolveUrl(studio.videoUrl) : null,
      wantsBackdrop: isPremiere && !stillUrl
    };
    observeCard(card);
    return card;
  }

  // MARK: Studio Catalog Dialog

  // Movies, Series, Close, nothing found, could not load
  const MODAL_TEXTS = {
    en: ["Movies", "Series", "Close", "No titles from this studio in your library yet.", "The library did not answer. Close this window and try again."],
    de: ["Filme", "Serien", "Schließen", "Noch keine Titel dieses Studios in deiner Bibliothek.", "Die Bibliothek antwortet nicht. Schließe das Fenster und versuche es erneut."],
    es: ["Películas", "Series", "Cerrar", "Aún no hay títulos de este estudio en tu biblioteca.", "La biblioteca no responde. Cierra esta ventana e inténtalo de nuevo."],
    fr: ["Films", "Séries", "Fermer", "Aucun titre de ce studio dans ta bibliothèque pour l’instant.", "La bibliothèque ne répond pas. Ferme cette fenêtre et réessaie."],
    it: ["Film", "Serie", "Chiudi", "Nessun titolo di questo studio nella tua libreria.", "La libreria non risponde. Chiudi la finestra e riprova."],
    nl: ["Films", "Series", "Sluiten", "Nog geen titels van deze studio in je bibliotheek.", "De bibliotheek antwoordt niet. Sluit dit venster en probeer het opnieuw."],
    pt: ["Filmes", "Séries", "Fechar", "Ainda não há títulos deste estúdio na sua biblioteca.", "A biblioteca não responde. Feche esta janela e tente novamente."],
    pl: ["Filmy", "Seriale", "Zamknij", "Brak tytułów tej wytwórni w bibliotece.", "Biblioteka nie odpowiada. Zamknij okno i spróbuj ponownie."],
    da: ["Film", "Serier", "Luk", "Ingen titler fra dette studie i dit bibliotek endnu.", "Biblioteket svarer ikke. Luk vinduet, og prøv igen."],
    sv: ["Filmer", "Serier", "Stäng", "Inga titlar från den här studion i ditt bibliotek än.", "Biblioteket svarar inte. Stäng fönstret och försök igen."],
    no: ["Filmer", "Serier", "Lukk", "Ingen titler fra dette studioet i biblioteket ditt ennå.", "Biblioteket svarer ikke. Lukk vinduet og prøv igjen."],
    fi: ["Elokuvat", "Sarjat", "Sulje", "Kirjastossasi ei ole vielä tämän studion nimikkeitä.", "Kirjasto ei vastaa. Sulje ikkuna ja yritä uudelleen."],
    cs: ["Filmy", "Seriály", "Zavřít", "V knihovně zatím nejsou žádné tituly tohoto studia.", "Knihovna neodpovídá. Zavřete okno a zkuste to znovu."],
    sk: ["Filmy", "Seriály", "Zavrieť", "V knižnici zatiaľ nie sú žiadne tituly tohto štúdia.", "Knižnica neodpovedá. Zatvorte okno a skúste to znova."],
    hu: ["Filmek", "Sorozatok", "Bezárás", "Ettől a stúdiótól még nincs cím a könyvtáradban.", "A könyvtár nem válaszol. Zárd be az ablakot, és próbáld újra."],
    tr: ["Filmler", "Diziler", "Kapat", "Kitaplığınızda bu stüdyodan henüz içerik yok.", "Kitaplık yanıt vermiyor. Pencereyi kapatıp tekrar deneyin."],
    ro: ["Filme", "Seriale", "Închide", "Niciun titlu al acestui studio în biblioteca ta.", "Biblioteca nu răspunde. Închide fereastra și încearcă din nou."]
  };
  MODAL_TEXTS.nb = MODAL_TEXTS.nn = MODAL_TEXTS.no;

  let modalOpener = null;

  function closeModal() {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    document.removeEventListener("keydown", onModalKey, true);
    modal.querySelectorAll("video").forEach(releaseVideo);
    modal.removeAttribute("id"); // a new dialog may open during the fade-out
    modal.classList.remove("is-open");
    modal.inert = true;
    if (isPlaybackActive || reducedMotion.matches) modal.remove();
    else setTimeout(() => modal.remove(), 220);
    if (modalOpener?.isConnected && !isPlaybackActive) modalOpener.focus({ preventScroll: true });
    modalOpener = null;
  }

  function onModalKey(e) {
    const modal = document.getElementById(MODAL_ID);
    if (!modal) return;
    // Escape, and the back key of TV remotes (461 on webOS, 10009 on Tizen)
    if (["Escape", "GoBack", "BrowserBack", "Back", "XF86Back"].includes(e.key) || e.keyCode === 461 || e.keyCode === 10009) {
      e.preventDefault();
      e.stopImmediatePropagation();
      closeModal();
      return;
    }

    const stops = Array.from(modal.querySelectorAll("button, a[href]"));
    const index = stops.indexOf(document.activeElement);
    if (e.key === "Tab") {
      e.preventDefault();
      stops[(Math.max(index, 0) + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      return;
    }
    if (!e.key?.startsWith("Arrow")) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    const from = (stops[index] || stops[0]).getBoundingClientRect();
    const vertical = e.key === "ArrowUp" || e.key === "ArrowDown";
    const sign = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    let best = null;
    let bestScore = Infinity;
    for (const stop of stops) {
      const to = stop.getBoundingClientRect();
      const dx = (to.left + to.right - from.left - from.right) / 2;
      const dy = (to.top + to.bottom - from.top - from.bottom) / 2;
      const along = (vertical ? dy : dx) * sign;
      const across = Math.abs(vertical ? dx : dy);
      // Left and right stay on their line, up and down go to the nearest line
      if (along < 4 || (!vertical && across > from.height / 2)) continue;
      const score = vertical ? along * 4 + across : along;
      if (score < bestScore) {
        best = stop;
        bestScore = score;
      }
    }
    best?.focus();
    best?.scrollIntoView({ block: "nearest" });
  }

  /** Fetches the movies or the series of a studio, by studio ID first, then by name and aliases. */
  async function fetchStudioItems(studio, includeItemTypes) {
    const userId = window.ApiClient.getCurrentUserId();
    const found = new Map();
    let failure = null;

    const query = async (filter) => {
      const qs = new URLSearchParams({
        StartIndex: "0",
        Limit: "120",
        Recursive: "true",
        IncludeItemTypes: includeItemTypes,
        SortBy: "DateCreated,SortName",
        SortOrder: "Descending",
        Fields: "ImageTags,PrimaryImageAspectRatio,ProductionYear,Studios",
        ...filter
      });
      try {
        const res = await window.ApiClient.getJSON(window.ApiClient.getUrl(`Users/${userId}/Items?${qs}`));
        for (const item of res?.Items || []) {
          if (item?.Id && !found.has(item.Id)) found.set(item.Id, item);
        }
      } catch (e) {
        failure = e;
        console.warn("🎥Studio Hubs Enhanced: Error fetching items:", filter, e);
      }
    };

    const ids = await resolveStudioSectionIds(studio);
    if (ids.length) await query({ StudioIds: ids.join(",") });
    if (!found.size) {
      for (const term of [studio.name, ...(studio.aliases || [])].filter(Boolean)) await query({ Studios: term });
    }
    if (!found.size && failure) throw failure;
    return Array.from(found.values());
  }

  function createItem(item) {
    const serverId = window.ApiClient?.serverId?.() || "";
    const link = document.createElement("a");
    link.className = "studio-hubs-modal__item";
    link.href = `#/details?id=${item.Id}${serverId ? `&serverId=${serverId}` : ""}`;
    link.addEventListener("click", (e) => {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey) closeModal();
    });

    const poster = document.createElement("div");
    poster.className = "studio-hubs-modal__item-image-wrap";
    if (item.ImageTags?.Primary) {
      const img = document.createElement("img");
      img.className = "studio-hubs-modal__item-image";
      img.alt = "";
      img.loading = "lazy";
      img.src = window.ApiClient.getScaledImageUrl(item.Id, { type: "Primary", tag: item.ImageTags.Primary, maxWidth: getImageWidth(185), quality: 90 });
      poster.appendChild(img);
    }

    const title = document.createElement("div");
    title.className = "studio-hubs-modal__item-title";
    title.textContent = item.Name || "";
    link.append(poster, title);
    if (item.ProductionYear) {
      const year = document.createElement("div");
      year.className = "studio-hubs-modal__item-year";
      year.textContent = item.ProductionYear;
      link.appendChild(year);
    }
    return link;
  }

  /**
   * Opens the studio catalog: a wide picture with the studio's intro, then its movies and series.
   * @param {HTMLElement} card - The studio card that was activated.
   */
  function openStudioModal(card) {
    closeModal();
    const { studio, config, videoUrl } = card.studioHub;
    const [moviesText, seriesText, closeText, emptyText, errorText] = MODAL_TEXTS[getUserLanguage()] || MODAL_TEXTS.en;

    const modal = document.createElement("div");
    modal.id = MODAL_ID;
    modal.className = "studio-hubs-modal";
    modal.innerHTML = `
      <div class="studio-hubs-modal__dialog" role="dialog" aria-modal="true">
        <button type="button" class="studio-hubs-modal__close">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>
        </button>
        <div class="studio-hubs-modal__scroll">
          <div class="studio-hubs-modal__hero">
            <img class="studio-hub-art" alt="">
            <div class="studio-hubs-modal__scrim"></div>
          </div>
          <div class="studio-hubs-modal__body">
            <div class="studio-hubs-modal__grid" aria-hidden="true">${'<div class="studio-hubs-modal__item-image-wrap"></div>'.repeat(6)}</div>
          </div>
        </div>
      </div>`;
    modal.querySelector(".studio-hubs-modal__dialog").setAttribute("aria-label", studio.name);
    const closeBtn = modal.querySelector(".studio-hubs-modal__close");
    closeBtn.setAttribute("aria-label", closeText);
    closeBtn.addEventListener("click", closeModal);
    modal.addEventListener("click", (e) => e.target === modal && closeModal());

    const hero = modal.querySelector(".studio-hubs-modal__hero");
    const art = hero.querySelector(".studio-hub-art");
    hero.appendChild(createLogo(studio));
    const showArt = (url) => {
      if (!url) return;
      art.onload = () => hero.classList.add("has-art");
      art.src = url;
    };
    const stillUrl = getStillUrl(studio);
    if (stillUrl) {
      art.sizes = "(max-width: 767px) 133vw, min(1080px, 92vw)";
      art.srcset = `${stillUrl} 1280w, ${stillUrl.replace(".webp", "-2k.webp")} 2560w`;
    }
    showArt(stillUrl);
    // A title from the library replaces the still as soon as it is known
    fetchStudioTitles(studio).then((items) => {
      const backdrop = modal.isConnected && getBackdropUrl(items, getCoverWidth(hero));
      if (!backdrop) return;
      art.removeAttribute("srcset");
      showArt(backdrop);
    });

    if (videoUrl && !reducedMotion.matches) {
      const video = createVideo(videoUrl, config);
      video.loop = false; // one showing, then the picture stays
      video.addEventListener("playing", () => hero.classList.add("is-playing"));
      video.addEventListener("ended", () => hero.classList.remove("is-playing"));
      art.after(video);
      playVideo(video);
    }

    document.body.appendChild(modal);
    document.addEventListener("keydown", onModalKey, true);
    modalOpener = card;
    modal.getBoundingClientRect(); // start the opening transition from the closed state
    modal.classList.add("is-open");
    closeBtn.focus({ preventScroll: true });

    const body = modal.querySelector(".studio-hubs-modal__body");
    const showText = (text) => {
      const p = document.createElement("p");
      p.className = "studio-hubs-modal__empty";
      p.setAttribute("role", "status");
      p.textContent = text;
      body.replaceChildren(p);
    };
    if (!window.ApiClient?.getCurrentUserId?.()) {
      showText(errorText);
      return;
    }
    Promise.all([fetchStudioItems(studio, "Movie"), fetchStudioItems(studio, "Series")]).then(([movies, series]) => {
      if (!movies.length && !series.length) {
        showText(emptyText);
        return;
      }
      body.replaceChildren();
      for (const [text, items] of [[moviesText, movies], [seriesText, series]]) {
        if (!items.length) continue;
        const heading = document.createElement("h3");
        heading.className = "studio-hubs-modal__section-title";
        heading.textContent = text;
        const grid = document.createElement("div");
        grid.className = "studio-hubs-modal__grid";
        grid.append(...items.map(createItem));
        body.append(heading, grid);
      }
    }, () => showText(errorText));
  }

  // MARK: Render Orchestrator

  const usesNativeSize = (config) => [config.cardSize, config.mobileCardSize].some((s) => s === "library" || s === "native");

  function reloadScroller() {
    const section = document.getElementById(SECTION_ID);
    if (!section || isPlaybackActive) return;
    if (usesNativeSize(cachedConfig)) syncNativeCardDimensions(section);
    section.querySelector(".studio-hubs-native-scroller")?.scroller?.reload?.();
    section.querySelector('[is="emby-scrollbuttons"], .emby-scrollbuttons')?.scrollHandler?.();
    section.querySelector(".studio-hubs-row")?.dispatchEvent(new CustomEvent("itemsloaded", { bubbles: true }));
  }

  function buildSection(section, config) {
    closeCard();
    prewarmedCount = 0;
    section.className = `homeSection theme-${config.cardDesign}`;
    section.classList.toggle("no-section-title", config.hideSectionTitle);
    section.innerHTML = `
      ${config.hideSectionTitle ? "" : `
      <div class="sectionTitleContainer sectionTitleContainer-cards">
        <h2 class="sectionTitle sectionTitle-cards padded-left"></h2>
      </div>`}
      <div is="emby-scroller" class="studio-hubs-native-scroller padded-top-focusscale padded-bottom-focusscale" data-centerfocus="true">
        <div is="emby-itemscontainer" class="itemsContainer scrollSlider focuscontainer-x animatedScrollX studio-hubs-row"></div>
      </div>`;
    const title = section.querySelector(".sectionTitle");
    if (title) title.textContent = getSectionTitle(config);

    const row = section.querySelector(".studio-hubs-row");
    const studios = config.studios.filter((s) => s.isEnabled);
    if (config.randomOrder) {
      for (let i = studios.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [studios[i], studios[j]] = [studios[j], studios[i]];
      }
    } else {
      studios.sort((a, b) => a.order - b.order);
    }

    if (studios.length === 0) {
      row.innerHTML = '<div class="studio-hubs-empty">No active studios configured.</div>';
    } else {
      row.append(...studios.map((studio) => createCard(studio, config)));
    }
    bindRow(row);
  }

  // Main render orchestrator: builds or updates the StudioHubs section on the Jellyfin home screen
  async function renderStudioHubsEnhanced() {
    if (isRendering || isPlaybackActive || !isHomePage()) return;

    if (!getHomeContainer()) {
      if (renderContainerRetryCount < MAX_CONTAINER_RETRIES) {
        renderContainerRetryCount++;
        scheduleRender(800);
      }
      return;
    }
    renderContainerRetryCount = 0;

    isRendering = true;
    try {
      const config = await fetchConfig();
      const container = getHomeContainer(); // the page may have changed meanwhile
      if (isPlaybackActive || !container) return;
      let section = document.getElementById(SECTION_ID);
      if (!config || config.isEnabled === false) {
        section?.remove();
        return;
      }

      const configHash = JSON.stringify([config, getSectionTitle(config)]);
      const needsRebuild = !section ||
        typeof section.querySelector(".studio-hubs-native-scroller")?.scroller?.reload !== "function" ||
        !section.querySelector(".studio-hub-card") ||
        section.renderedConfig !== configHash;

      if (!section) {
        section = document.createElement("div");
        section.id = SECTION_ID;
        // Jellyfin's scroll buttons need a fresh state once their scroll is over
        section.addEventListener("click", (e) => {
          if (e.target.closest?.(".emby-scrollbuttons-button")) setTimeout(reloadScroller, 320);
        });
      }
      if (needsRebuild) {
        section.renderedConfig = configHash;
        buildSection(section, config);
      }

      placeSectionInContainer(container, section, config);

      // Ensure emby-scroller web component initializes properly if polyfill hasn't fired attachedCallback
      const scrollerEl = section.querySelector(".studio-hubs-native-scroller");
      if (scrollerEl && !scrollerEl.scroller && typeof scrollerEl.attachedCallback === "function") {
        try {
          scrollerEl.attachedCallback();
        } catch (e) {
          console.warn("🎥Studio Hubs Enhanced: attachedCallback failed:", e);
        }
      }

      reloadScroller();
      setTimeout(reloadScroller, 100);
      setTimeout(reloadScroller, 350);
    } catch (err) {
      console.error("🎥Studio Hubs Enhanced: Render failed:", err);
    } finally {
      isRendering = false;
    }
  }

  function scheduleRender(delay) {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(renderStudioHubsEnhanced, delay);
  }

  // MARK: Page Watcher
  // While a film plays nothing of this plugin runs: no video, no timer, no dialog, and no observer
  // on the page's content. All that is left is an observer that waits for the player to go away.

  const HOME_PARTS = ".homeSectionsContainer, .sections, .verticalSection, .itemsContainer";
  const contentObserver = new MutationObserver((mutations) => {
    const isRelevant = mutations.some((m) => !m.target.closest?.(`#${SECTION_ID}`) &&
      Array.from(m.addedNodes).some((n) => n.nodeType === 1 && n.id !== SECTION_ID && n.matches(HOME_PARTS)));
    if (!isRelevant) return;

    clearTimeout(mutationTimer);
    mutationTimer = setTimeout(() => {
      const section = document.getElementById(SECTION_ID);
      const container = getHomeContainer();
      if (!section) {
        renderStudioHubsEnhanced();
      } else if (container && cachedConfig) {
        placeSectionInContainer(container, section, cachedConfig);
        reloadScroller();
      }
    }, 250);
  });

  const playerObserver = new MutationObserver(() => refresh());
  let watchedPlayer = null;
  let watchMode = null;
  let recheckTimer = null;

  /**
   * Finds out what Jellyfin shows and starts or stops the plugin accordingly.
   * @param {number} [renderDelay] - Also render the home row after this many milliseconds.
   */
  function refresh(renderDelay) {
    const player = document.querySelector(".videoPlayerContainer, .youtubePlayerContainer");
    const route = /^#!?\/video/.test(window.location.hash); // the player page opens before its <video> exists
    const playing = route || (!!player && !player.classList.contains("hide"));
    const mode = playing ? "film" : isHomePage() ? "home" : "other";

    if (player !== watchedPlayer || watchMode === null) {
      watchedPlayer = player;
      playerObserver.disconnect();
      playerObserver.observe(document.body, { childList: true });
      if (player) playerObserver.observe(player, { attributes: true, attributeFilter: ["class"] });
    }

    if (mode !== watchMode) {
      watchMode = mode;
      isPlaybackActive = playing;
      contentObserver.disconnect();
      if (mode === "home") {
        contentObserver.observe(document.body, { childList: true, subtree: true });
        renderDelay ??= 50;
      } else {
        clearTimeout(renderTimer);
        clearTimeout(mutationTimer);
        closeCard();
        closeModal();
        document.querySelectorAll(`#${SECTION_ID} video`).forEach(releaseVideo);
      }
    }
    if (mode === "home" && renderDelay !== undefined) scheduleRender(renderDelay);

    // The player is gone but the address has not changed yet. Not every browser reports that change, so look again.
    clearTimeout(recheckTimer);
    if (route && !player) recheckTimer = setTimeout(refresh, 1000);
  }

  function start() {
    const onNavigate = () => refresh(50);
    window.addEventListener("hashchange", onNavigate, { passive: true });
    window.addEventListener("popstate", onNavigate, { passive: true });
    window.addEventListener("pageshow", onNavigate, { passive: true });
    window.navigation?.addEventListener("currententrychange", () => refresh());
    document.addEventListener("viewbeforeshow", () => refresh(30), { passive: true });
    document.addEventListener("viewshow", onNavigate, { passive: true });
    window.addEventListener("resize", () => {
      if (isPlaybackActive || !cachedConfig) return;
      closeCard();
      if (usesNativeSize(cachedConfig)) syncNativeCardDimensions();
    }, { passive: true });
    document.addEventListener("visibilitychange", () => document.hidden && closeCard());
    refresh(150);
  }

  if (document.body) start();
  else document.addEventListener("DOMContentLoaded", start, { once: true });
})();
