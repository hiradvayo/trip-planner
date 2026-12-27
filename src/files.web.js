import { tr } from './i18n.js';

export async function saveBackup(name, text) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

export function pickBackup() {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => input.files[0].text().then(resolve, reject);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

// Resolves to a note to show, when there is one. Some browsers offer sharing and then refuse it,
// so copying is the fallback. Throws only if neither works.
export async function shareMessage(message) {
  if (navigator.share) {
    try {
      await navigator.share({ text: message });
      return null;
    } catch (e) {
      if (e.name === 'AbortError') return null; // the user closed the share menu
    }
  }
  await navigator.clipboard.writeText(message);
  return tr('Itinerary copied. Paste it into a message.');
}
