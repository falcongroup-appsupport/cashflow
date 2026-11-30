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
    if (window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
    window.speechSynthesis.cancel();

    const doSpeak = () => {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        const utterance = new SpeechSynthesisUtterance(text);
        const voice = getPreferredVoice();
        if (voice) {
          utterance.voice = voice;
        } else {
          const voices = window.speechSynthesis.getVoices();
          if (voices && voices.length > 0) {
            utterance.voice = voices.find((v) => v.lang.startsWith("en")) || voices[0];
          }
        }
        utterance.rate = options.rate ?? 1.0;
        utterance.pitch = options.pitch ?? 1.0;
        utterance.volume = options.volume ?? 1.0;

        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn("SpeechSynthesis.speak failed:", err);
      }
    };

    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) {
      const onVoices = () => {
        window.speechSynthesis.removeEventListener("voiceschanged", onVoices);
        doSpeak();
      };
      window.speechSynthesis.addEventListener("voiceschanged", onVoices, { once: true });
      setTimeout(doSpeak, 120);
    } else {
      setTimeout(doSpeak, 40);
    }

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
 * Announce pending approval items waiting on login or arrival
 */
export function announcePendingApprovals(count) {
  const msg =
    count === 1
      ? "Alert: You have 1 item waiting for approval."
      : `Alert: You have ${count} items waiting for approval.`;
  return speakAnnouncement(msg);
}

/**
 * Announce standing instruction / EMI due today
 */
export function announceEmiDue(count) {
  const msg =
    count === 1
      ? "Alert: Standing instruction payment is due today."
      : `Alert: ${count} standing instruction payments are due today.`;
  return speakAnnouncement(msg);
}

/**
 * Announce SI / Loan Notifications (EMI due today, loan matured today, EMI due soon)
 * Formulates a tailored voice announcement for any user role (Accountant, Admin, Management, Manager).
 */
export function announceSiNotifications(notifications = []) {
  if (!Array.isArray(notifications) || notifications.length === 0) return false;

  const maturedList = notifications.filter(
    (n) => n.type === "maturity_today" || n.isMaturedToday
  );
  const dueTodayList = notifications.filter(
    (n) => n.type === "emi_today" || n.isDueToday
  );
  const dueSoonList = notifications.filter(
    (n) => n.type === "emi_soon" || n.isDueSoon
  );

  let msg = "";

  // 1. Both EMI due today and Loan Matured today
  if (maturedList.length > 0 && dueTodayList.length > 0) {
    msg = "Alert: You have standing instruction payments and vehicle loans maturing today.";
  }
  // 2. Vehicle loans maturing today
  else if (maturedList.length > 0) {
    if (maturedList.length === 1) {
      const name = maturedList[0].loanName || "vehicle loan";
      msg = `Alert: Vehicle loan for ${name} matures today.`;
    } else {
      msg = `Alert: ${maturedList.length} vehicle loans mature today.`;
    }
  }
  // 3. EMI payments due today
  else if (dueTodayList.length > 0) {
    if (dueTodayList.length === 1) {
      const name = dueTodayList[0].loanName || "vehicle loan";
      msg = `Alert: Standing instruction payment for ${name} is due today.`;
    } else {
      msg = `Alert: ${dueTodayList.length} standing instruction payments are due today.`;
    }
  }
  // 4. Upcoming EMI due soon (within 1-5 days)
  else if (dueSoonList.length > 0) {
    if (dueSoonList.length === 1) {
      const item = dueSoonList[0];
      const name = item.loanName || "vehicle loan";
      const days = item.daysPending;
      const daysStr = days === 1 ? "tomorrow" : `in ${days} days`;
      msg = `Notice: Standing instruction payment for ${name} is due ${daysStr}.`;
    } else {
      msg = `Notice: You have ${dueSoonList.length} upcoming standing instruction payments due this week.`;
    }
  }
  // 5. Fallback for any active notifications
  else {
    const count = notifications.length;
    msg =
      count === 1
        ? "Notice: You have 1 active standing instruction notification."
        : `Notice: You have ${count} active standing instruction notifications.`;
  }

  return speakAnnouncement(msg);
}

/**
 * Test voice announcement sample (standing instruction loan alert)
 */
export function testVoiceAnnouncement() {
  return speakAnnouncement("Notice: Standing instruction payment for vehicle loan is due today.");
}
