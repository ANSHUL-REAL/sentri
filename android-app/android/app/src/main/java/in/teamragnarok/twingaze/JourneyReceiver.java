package in.teamragnarok.twingaze;

import android.app.*;
import android.content.*;
import android.os.Build;

public class JourneyReceiver extends BroadcastReceiver {
    static final String OPEN="in.teamragnarok.sentri.JOURNEY_REMINDER";
    static final int ID = 7086;
    static final String CHANNEL = "sentri_journeys";
    static SharedPreferences prefs(Context c) { return c.getSharedPreferences("journey",0); }
    static PendingIntent pending(Context c) {
        return PendingIntent.getBroadcast(c, ID, new Intent(c, JourneyReceiver.class),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
    static boolean exact(Context c) {
        return Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
    }
    static void schedule(Context c, long due) {
        AlarmManager alarms=c.getSystemService(AlarmManager.class);
        if(exact(c)) {
            try { alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,due,pending(c));return; }
            catch(SecurityException ignored) { /* Android can revoke access during scheduling. */ }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, due, pending(c));
    }
    static void restore(Context c) {
        long due = prefs(c).getLong("due",0);
        if (due>System.currentTimeMillis() || (due>0 && prefs(c).getLong("notified",0)!=due)) schedule(c, due);
    }
    static NotificationManager manager(Context c) {
        NotificationManager m = c.getSystemService(NotificationManager.class);
        if(Build.VERSION.SDK_INT>=26) m.createNotificationChannel(new NotificationChannel(CHANNEL,"Journey reminders",NotificationManager.IMPORTANCE_HIGH));
        return m;
    }
    @Override public void onReceive(Context c, Intent intent) {
        synchronized (JourneyReceiver.class) {
        long due = prefs(c).getLong("due",0);
        if (due<=0 || prefs(c).getLong("notified",0)==due) return;
        if (due>System.currentTimeMillis()) { schedule(c,due); return; }
        NotificationManager m=manager(c);
        if(!m.areNotificationsEnabled()) return;
        PendingIntent open=PendingIntent.getActivity(c,ID,new Intent(c,MainActivity.class).setAction(OPEN).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_IMMUTABLE);
        m.notify(ID,new androidx.core.app.NotificationCompat.Builder(c,CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_twingaze).setContentTitle("Time to check in")
            .setContentText("Open Sentri to finish your journey or extend your timer.")
            .setPriority(1).setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).setContentIntent(open).build());
        prefs(c).edit().putLong("notified",due).apply();
        }
    }
}
