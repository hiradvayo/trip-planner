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

// Resolves to a note to show, when there is one.
export async function shareMessage(message) {
  try {
    if (navigator.share) await navigator.share({ text: message });
    else {
      await navigator.clipboard.writeText(message);
      return 'Itinerary copied. Paste it into a message.';
    }
  } catch (e) {
    if (e.name !== 'AbortError') throw e;
  }
  return null;
}
