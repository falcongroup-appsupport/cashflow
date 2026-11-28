/**
 * Voice Announcement utility using Web Speech API (window.speechSynthesis).
 * Automatically announces audible alerts when an accountant updates an approved record.
 */

const VOICE_PREF_KEY = "falcon_app_voice_announcement_enabled";

/**
 * Checks if voice announcement alerts are enabled (default: true)
 */
export function isVoiceAnnouncementEnabled() {
  try {
    const val = localStorage.getItem(VOICE_PREF_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

/**
 * Saves user preference for voice announcement alerts
 */
export function setVoiceAnnouncementEnabled(enabled) {
  try {
    localStorage.setItem(VOICE_PREF_KEY, String(enabled));
  } catch (err) {
    console.warn("Failed to save voice announcement preference:", err);
  }
}

let cachedVoice = null;

function getPreferredVoice() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (cachedVoice) return cachedVoice;

  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  // Prioritize natural, fluent English voices (Microsoft Natural, Google English, Siri/Samantha, etc.)
  cachedVoice =
    voices.find((v) => v.lang.startsWith("en") && /natural|google|premium|enhanced/i.test(v.name)) ||
    voices.find((v) => v.lang.startsWith("en") && !/whisper|bad/i.test(v.name)) ||
    voices[0];

  return cachedVoice;
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    getPreferredVoice();
  };
}

/**
 * Speak any text message cleanly through browser speech synthesis.
 * Cancels any ongoing utterance first to prevent overlapping or voice pile-up.
 */
export function speakAnnouncement(text, options = {}) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }

  if (!isVoiceAnnouncementEnabled()) {
    return false;
  }

  try {
    // Cancel previous announcement if one is speaking
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getPreferredVoice();
    if (voice) {
      utterance.voice = voice;
    }
    utterance.rate = options.rate ?? 1.03; // Clear, professional executive pace
    utterance.pitch = options.pitch ?? 1.0;
    utterance.volume = options.volume ?? 1.0;

    window.speechSynthesis.speak(utterance);
    return true;
  } catch (err) {
    console.warn("Voice speech synthesis failed:", err);
    return false;
  }
}

/**
 * Announce an update to an approved record.
 * Formulates a clear, professional spoken sentence.
 */
export function announceApprovedItemUpdate({ module, docNo, company, amount } = {}) {
  const modLabel =
    module === "TT" ? "T T" : module === "CHEQUE" ? "Cheque" : module || "record";

  let msg = "";
  if (docNo && company && !company.startsWith("Company #")) {
    msg = `Alert: Approved ${modLabel} ${docNo} for ${company} has been modified by the accountant.`;
  } else if (docNo) {
    msg = `Alert: Approved ${modLabel} ${docNo} has been modified by the accountant.`;
  } else if (company && !company.startsWith("Company #")) {
    msg = `Alert: Approved ${modLabel} for ${company} has been modified by the accountant.`;
  } else {
    msg = `Alert: An approved ${modLabel} payment has been modified by the accountant.`;
  }

  return speakAnnouncement(msg);
}

/**
 * Announce multiple modified records
 */
export function announceMultipleModifiedItems(count) {
  const msg = `Alert: ${count} approved records have been modified by the accountant.`;
  return speakAnnouncement(msg);
}

/**
 * Test voice announcement sample
 */
export function testVoiceAnnouncement() {
  return speakAnnouncement("Alert: Approved T T payment has been modified by the accountant.");
}
