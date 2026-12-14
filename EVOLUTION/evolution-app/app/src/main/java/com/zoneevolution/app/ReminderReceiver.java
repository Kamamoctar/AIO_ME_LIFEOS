package com.zoneevolution.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;

public class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        SharedPreferences prefs = context.getSharedPreferences("evolution_native", Context.MODE_PRIVATE);
        if (!prefs.getBoolean("enabled", false)) return;
        String actionTitle = prefs.getString("actionTitle", "");
        String message = actionTitle == null || actionTitle.isEmpty()
            ? "Un petit pas suffit pour avancer aujourd’hui."
            : actionTitle;

        MainActivity.createReminderChannel(context);
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent open = PendingIntent.getActivity(context, 2202, openIntent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(context, "evolution_reminder")
            : new Notification.Builder(context);
        builder.setSmallIcon(R.drawable.ic_notification)
            .setContentTitle("Zone d’Évolution")
            .setContentText(message)
            .setStyle(new Notification.BigTextStyle().bigText(message))
            .setAutoCancel(true)
            .setContentIntent(open);
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        manager.notify(2203, builder.build());
        MainActivity.scheduleReminder(
            context,
            prefs.getInt("hour", 19),
            prefs.getInt("minute", 0),
            true,
            actionTitle,
            prefs.getString("days", "1,2,3,4,5,6,7")
        );
    }
}
