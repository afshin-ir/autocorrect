let preferredWordsPromise;
let defaultRulesPromise;
let ruleStatePromise;

const pageStates = new Map();

function getActionApi() {
  return browser.action || browser.browserAction;
}

async function updateTabIndicator(tabId) {
  const action = getActionApi();
  if (!action || typeof tabId !== "number") return;
  const state = pageStates.get(tabId) || { hasEditable: false, paused: false };
  const paused = state.paused === true;
  const hasEditable = state.hasEditable === true;
  const text = paused ? "×" : hasEditable ? "" : "·";
  const color = paused ? "#c62828" : "#777777";
  const title = paused
    ? "دستورخط: در این وب‌سایت متوقف است"
    : hasEditable
      ? "دستورخط: آمادهٔ تصحیح"
      : "دستورخط: در این صفحه کادر نوشتنِ پشتیبانی‌شده‌ای نیست";
  try {
    await action.setBadgeText({ tabId, text });
    if (text) await action.setBadgeBackgroundColor({ tabId, color });
    await action.setTitle({ tabId, title });
  } catch {
    // The tab may have closed while its toolbar state was being updated.
  }
}

async function getPausedOrigins() {
  const stored = await browser.storage.local.get("pausedSites");
  return stored.pausedSites && typeof stored.pausedSites === "object"
    ? stored.pausedSites
    : {};
}

browser.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === "autocorrect:page-state" && typeof sender.tab?.id === "number") {
    const tabId = sender.tab.id;
    pageStates.set(tabId, {
      hasEditable: message.hasEditable === true,
      paused: message.paused === true
    });
    updateTabIndicator(tabId);
    return Promise.resolve({ ok: true });
  }

  if (message?.type === "autocorrect:set-site-paused" &&
      typeof message.paused === "boolean") {
    const senderUrl = sender.url || sender.tab?.url;
    let origin;
    try {
      const hostname = new URL(senderUrl).hostname.toLowerCase();
      origin = hostname.startsWith("www.") ? hostname.slice(4) : hostname;
    } catch {
      return Promise.reject(new Error("نشانی وب‌سایت معتبر نیست."));
    }
    return getPausedOrigins().then(async (origins) => {
      if (message.paused) origins[origin] = true;
      else delete origins[origin];
      await browser.storage.local.set({ pausedSites: origins });
      return { paused: message.paused };
    });
  }
});

async function refreshTabIndicator(tabId) {
  try {
    const state = await browser.tabs.sendMessage(tabId, { type: "autocorrect:get-pause-state" });
    if (state) {
      pageStates.set(tabId, {
        hasEditable: state.hasEditable === true,
        paused: state.paused === true
      });
    }
  } catch {
    // Restricted pages do not have a content script.
  }
  updateTabIndicator(tabId);
}

if (browser.tabs?.onActivated) {
  browser.tabs.onActivated.addListener(({ tabId }) => refreshTabIndicator(tabId));
}
if (browser.tabs?.onUpdated) {
  browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
    if (changeInfo.status === "loading") {
      pageStates.set(tabId, { hasEditable: false, paused: false });
      updateTabIndicator(tabId);
    } else if (changeInfo.status === "complete") {
      refreshTabIndicator(tabId);
    }
  });
}
if (browser.tabs?.onRemoved) {
  browser.tabs.onRemoved.addListener((tabId) => pageStates.delete(tabId));
}

function pairId(rule) {
  return JSON.stringify([rule.trigger.normalize("NFC"), rule.replace.normalize("NFC")]);
}

function cleanRules(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.filter((rule) => {
    if (!rule || typeof rule.trigger !== "string" || !rule.trigger.trim() ||
        typeof rule.replace !== "string" || rule.replace === "" || seen.has(rule.trigger)) return false;
    seen.add(rule.trigger);
    return true;
  }).map(({ trigger, replace, enabled }) => ({
    trigger, replace, ...(enabled === false ? { enabled: false } : {})
  }));
}

function removeExcludedDefaultRules(rules) {
  return rules.filter((rule) => !(
    (rule?.trigger === "ایدئال" && rule?.replace === "ایده‌آل") ||
    (rule?.trigger === "خطا" && rule?.replace === "ختا") ||
    (rule?.trigger === "برسی" && rule?.replace === "بررسی")
  ));
}

async function loadPreferredWords() {
  if (!preferredWordsPromise) {
    preferredWordsPromise = fetch(browser.runtime.getURL("preferred-words.json"))
      .then((response) => {
        if (!response.ok) throw new Error("خواندن فرهنگ املایی ناموفق بود.");
        return response.json();
      });
  }
  return preferredWordsPromise;
}

async function loadDefaultRules() {
  if (!defaultRulesPromise) {
    defaultRulesPromise = Promise.all([
      fetch(browser.runtime.getURL("dictionary.json")),
      fetch(browser.runtime.getURL("book-variants.json"))
    ]).then(async ([dictionaryResponse, bookResponse]) => {
      if (!dictionaryResponse.ok || !bookResponse.ok) throw new Error("خواندن بانک آغازین ناموفق بود.");
      const [dictionary, book] = await Promise.all([dictionaryResponse.json(), bookResponse.json()]);
      const byTrigger = new Map();
      for (const rule of [...(dictionary.rules || []), ...(book.rules || [])]) {
        if (rule && typeof rule.trigger === "string" && typeof rule.replace === "string" && !byTrigger.has(rule.trigger)) {
          byTrigger.set(rule.trigger, { trigger: rule.trigger, replace: rule.replace });
        }
      }
      if (!byTrigger.has("برّسی")) byTrigger.set("برّسی", { trigger: "برّسی", replace: "بررسی" });
      return removeExcludedDefaultRules([...byTrigger.values()]);
    });
  }
  return defaultRulesPromise;
}

function sanitizeChanges(value) {
  return {
    version: 1,
    added: cleanRules(value?.added).map(({ trigger, replace }) => ({ trigger, replace })),
    removed: cleanRules(value?.removed).map(({ trigger, replace }) => ({ trigger, replace }))
  };
}

async function ensureRuleState() {
  if (!ruleStatePromise) {
    ruleStatePromise = (async () => {
      const [defaults, stored] = await Promise.all([
        loadDefaultRules(),
        browser.storage.local.get(["ruleChanges", "disabledRuleIds", "rules"])
      ]);
      let changes;
      if (stored.ruleChanges && stored.ruleChanges.version === 1) {
        changes = sanitizeChanges(stored.ruleChanges);
      } else {
        changes = { version: 1, added: [], removed: [] };
        if (Array.isArray(stored.rules)) {
          const legacy = cleanRules(stored.rules);
          const legacyByTrigger = new Map(legacy.map((rule) => [rule.trigger, rule]));
          const defaultByTrigger = new Map(defaults.map((rule) => [rule.trigger, rule]));
          for (const rule of defaults) {
            const previous = legacyByTrigger.get(rule.trigger);
            if (!previous || previous.replace !== rule.replace) {
              changes.removed.push({ trigger: rule.trigger, replace: rule.replace });
            }
          }
          for (const rule of legacy) {
            const previousDefault = defaultByTrigger.get(rule.trigger);
            if (!previousDefault || previousDefault.replace !== rule.replace) {
              changes.added.push({ trigger: rule.trigger, replace: rule.replace });
            }
          }
        }
        await browser.storage.local.set({ ruleChanges: changes });
        await browser.storage.local.remove("rules");
      }
      const disabled = Array.isArray(stored.disabledRuleIds)
        ? stored.disabledRuleIds.filter((id) => typeof id === "string")
        : [];
      return { defaults, changes, disabled };
    })().catch((error) => {
      ruleStatePromise = null;
      throw error;
    });
  }
  return ruleStatePromise;
}

function buildEffectiveRules(state) {
  const removed = new Set(state.changes.removed.map(pairId));
  const byTrigger = new Map();
  for (const rule of state.defaults) {
    if (!removed.has(pairId(rule))) byTrigger.set(rule.trigger, rule);
  }
  for (const rule of state.changes.added) byTrigger.set(rule.trigger, rule);
  const disabled = new Set(state.disabled);
  return [...byTrigger.values()].map((rule) => ({
    ...rule,
    enabled: !disabled.has(pairId(rule))
  }));
}

async function getRules() {
  return buildEffectiveRules(await ensureRuleState());
}

async function saveEffectiveRules(value) {
  const state = await ensureRuleState();
  const rules = cleanRules(value);
  const defaultsByTrigger = new Map(state.defaults.map((rule) => [rule.trigger, rule]));
  const effectiveByTrigger = new Map(rules.map((rule) => [rule.trigger, rule]));
  const removed = [];
  for (const rule of state.defaults) {
    const current = effectiveByTrigger.get(rule.trigger);
    if (!current || current.replace !== rule.replace) removed.push({ trigger: rule.trigger, replace: rule.replace });
  }
  const added = rules.filter((rule) => {
    const base = defaultsByTrigger.get(rule.trigger);
    return !base || base.replace !== rule.replace;
  }).map(({ trigger, replace }) => ({ trigger, replace }));
  const disabled = rules.filter((rule) => rule.enabled === false).map(pairId);
  const changes = { version: 1, added, removed };
  await browser.storage.local.set({ ruleChanges: changes, disabledRuleIds: disabled });
  state.changes = changes;
  state.disabled = disabled;
  return buildEffectiveRules(state);
}

async function restoreBackup(data) {
  const state = await ensureRuleState();
  const incomingAdded = cleanRules(data?.added).map(({ trigger, replace }) => ({ trigger, replace }));
  const incomingRemoved = cleanRules(data?.removed).map(({ trigger, replace }) => ({ trigger, replace }));
  const incomingDisabled = cleanRules(data?.disabled).map(pairId);
  const addedByTrigger = new Map(state.changes.added.map((rule) => [rule.trigger, rule]));
  for (const rule of incomingAdded) addedByTrigger.set(rule.trigger, rule);
  const removedById = new Map(state.changes.removed.map((rule) => [pairId(rule), rule]));
  for (const rule of incomingRemoved) removedById.set(pairId(rule), rule);
  const changes = {
    version: 1,
    added: [...addedByTrigger.values()],
    removed: [...removedById.values()]
  };
  const disabled = [...new Set(incomingDisabled)];
  await browser.storage.local.set({ ruleChanges: changes, disabledRuleIds: disabled });
  state.changes = changes;
  state.disabled = disabled;
  return buildEffectiveRules(state);
}

browser.runtime.onMessage.addListener((message) => {
  if (message?.type === "autocorrect:get-rules") return getRules();
  if (message?.type === "autocorrect:get-rule-state") {
    return ensureRuleState().then((state) => ({
      added: state.changes.added,
      removed: state.changes.removed,
      disabled: buildEffectiveRules(state).filter((rule) => !rule.enabled)
        .map(({ trigger, replace }) => ({ trigger, replace }))
    }));
  }
  if (message?.type === "autocorrect:get-preferred-words") return loadPreferredWords();
  if (message?.type === "autocorrect:set-rules" && Array.isArray(message.rules)) {
    return saveEffectiveRules(message.rules);
  }
  if (message?.type === "autocorrect:restore-backup" && message.backup && typeof message.backup === "object") {
    return restoreBackup(message.backup);
  }
  if (message?.type === "autocorrect:reset-rules") {
    ruleStatePromise = null;
    return browser.storage.local.remove(["ruleChanges", "disabledRuleIds", "rules", "bookVariantsVersion"])
      .then(() => getRules());
  }
  return undefined;
});
