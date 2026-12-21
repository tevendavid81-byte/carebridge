import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

// Re-schedules all reminders. Returns false if notifications are not allowed.
export async function syncReminders(r, vaccines, t, followUps = []) {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!r.vax && !r.daily && !followUps.length) return true;
    let perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
    if (!perm.granted) return false;
    if (r.vax) {
      for (const v of vaccines) {
        if (v.done || !v.dueDate) continue;
        const at = new Date(v.dueDate + 'T09:00:00');
        at.setDate(at.getDate() - 1);
        if (at > new Date()) await Notifications.scheduleNotificationAsync({ content: { title: t('notif.vaxTitle'), body: t(v.nameKey) }, trigger: { type: 'date', date: at } });
      }
    }
    if (r.daily) await Notifications.scheduleNotificationAsync({ content: { title: 'CareBridge', body: t('notif.dailyBody') }, trigger: { type: 'daily', hour: 9, minute: 0 } });
    for (const n of followUps) {
      const at = new Date(n.followUp + 'T09:00:00');
      if (at > new Date()) await Notifications.scheduleNotificationAsync({ content: { title: t('notif.followTitle'), body: n.text }, trigger: { type: 'date', date: at } });
    }
    return true;
  } catch (e) {
    return false;
  }
}
