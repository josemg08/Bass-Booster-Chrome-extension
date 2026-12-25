const toggle = document.getElementById('toggle');
const state = document.getElementById('state');
const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

const levels = document.getElementById('levels');
const custom = document.getElementById('custom');
const range = document.getElementById('range');
const settings = { level: 'Default', custom: CONFIG.PRESETS.Default };
const currentDb = () => CONFIG.PRESETS[settings.level] ?? settings.custom;

function showLevel() {
  for (const button of levels.children) button.setAttribute('aria-pressed', button.textContent === settings.level);
  custom.hidden = settings.level !== 'Custom';
  range.value = settings.custom;
  range.style.setProperty('--fill', `${(range.value / range.max) * 100}%`);
  document.getElementById('db').textContent = `+${range.value} dB`;
}

// Remember the choice and apply it at once to whatever is already boosted.
function changeLevel() {
  showLevel();
  chrome.storage.local.set(settings);
  chrome.runtime.sendMessage({ target: 'offscreen', type: 'level', db: currentDb() }).catch(() => {});
}

range.max = CONFIG.CUSTOM_MAX_DB;
document.getElementById('max').textContent = `${CONFIG.CUSTOM_MAX_DB} dB`;
range.oninput = () => { settings.custom = Number(range.value); changeLevel(); };
for (const name of [...Object.keys(CONFIG.PRESETS), 'Custom']) {
  const button = document.createElement('button');
  button.textContent = name;
  button.onclick = () => { settings.level = name; changeLevel(); };
  levels.append(button);
}
const loaded = chrome.storage.local.get(settings).then((saved) => { Object.assign(settings, saved); showLevel(); });

function show(on, error) {
  toggle.setAttribute('aria-checked', on);
  state.textContent = error || (on ? 'On' : 'Off');
  state.className = error ? 'error' : '';
}

toggle.onclick = async () => {
  const on = toggle.getAttribute('aria-checked') !== 'true';
  toggle.disabled = true;
  const tab = await activeTab();
  await loaded;
  const reply = await chrome.runtime.sendMessage({ target: 'background', type: on ? 'start' : 'stop', tabId: tab.id, db: currentDb() });
  if (reply?.ok) show(on);
  else show(false, "Can't boost this tab. Turn off other audio extensions, or try a page playing audio.");
  toggle.disabled = false;
};

// No offscreen document means nothing is boosted, and then nobody answers.
activeTab()
  .then((tab) => chrome.runtime.sendMessage({ target: 'offscreen', type: 'isOn', tabId: tab.id }))
  .then((reply) => show(Boolean(reply?.on)))
  .catch(() => show(false));
