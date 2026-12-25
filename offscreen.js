// Audio engine: tab audio -> low-shelf filter -> speakers. One entry per boosted tab.
const sessions = new Map();

async function start(tabId, streamId) {
  if (sessions.has(tabId)) return;
  // Capturing mutes the tab, so the stream has to be played back from here.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: streamId } },
  });
  const context = new AudioContext();
  const filter = new BiquadFilterNode(context, {
    type: 'lowshelf', frequency: CONFIG.FREQUENCY_HZ, gain: CONFIG.BOOST_DB,
  });
  context.createMediaStreamSource(stream).connect(filter).connect(context.destination);
  sessions.set(tabId, { stream, context, filter });
  stream.getAudioTracks()[0].onended = () => chrome.runtime.sendMessage({ target: 'background', type: 'stop', tabId });
  await context.resume();
}

async function stop(tabId) {
  const session = sessions.get(tabId);
  if (!session) return;
  sessions.delete(tabId);
  session.stream.getTracks().forEach((track) => track.stop());
  await session.context.close();
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== 'offscreen') return;
  const { type, tabId } = message;
  if (type === 'isOn') {
    sendResponse({ on: sessions.has(tabId) });
  } else {
    const done = type === 'start' ? start(tabId, message.streamId) : stop(tabId);
    done.then(
      () => sendResponse({ ok: true, remaining: sessions.size }),
      (error) => sendResponse({ ok: false, error: error.message }),
    );
    return true;
  }
});
