// Browsers cannot schedule reminders while the app is closed.
export const remindersSupported = false;
export const askPermission = async () => false;
export const syncReminders = async () => {};
