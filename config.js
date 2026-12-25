// Tune the sound here, then reload the extension in chrome://extensions.
const CONFIG = {
  FREQUENCY_HZ: 800, // everything below about this is boosted (safe: 60 to 1000)
  PRESETS: { Default: 5, High: 10, 'Very High': 20, Insane: 30 }, // dB; above 15 may crackle
  CUSTOM_MAX_DB: 40, // top of the Custom slider
};
