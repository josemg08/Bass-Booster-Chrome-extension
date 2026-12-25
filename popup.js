const toggle = document.getElementById('toggle');
const state = document.getElementById('state');
const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

function show(on, error) {
  toggle.setAttribute('aria-checked', on);
  state.textContent = error || (on ? 'On' : 'Off');
  state.className = error ? 'error' : '';
}

toggle.onclick = async () => {
  const on = toggle.getAttribute('aria-checked') !== 'true';
  toggle.disabled = true;
  const tab = await activeTab();
  const reply = await chrome.runtime.sendMessage({ target: 'background', type: on ? 'start' : 'stop', tabId: tab.id });
  if (reply?.ok) show(on);
  else show(false, "Can't boost this tab. Turn off other audio extensions, or try a page playing audio.");
  toggle.disabled = false;
};

// No offscreen document means nothing is boosted, and then nobody answers.
activeTab()
  .then((tab) => chrome.runtime.sendMessage({ target: 'offscreen', type: 'isOn', tabId: tab.id }))
  .then((reply) => show(Boolean(reply?.on)))
  .catch(() => show(false));
