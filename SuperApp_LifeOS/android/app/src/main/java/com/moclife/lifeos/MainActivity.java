package com.moclife.lifeos;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private static final String LIFEOS_REMINDER_CHANNEL = "lifeos-reminders-v2";

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        createLifeOSReminderChannel();
    }

    private void createLifeOSReminderChannel() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;

        NotificationChannel channel = new NotificationChannel(
            LIFEOS_REMINDER_CHANNEL,
            "Alertes LifeOS",
            NotificationManager.IMPORTANCE_HIGH
        );
        channel.setDescription("Tests, briefing quotidien et horaires de prière");
        channel.enableVibration(true);
        channel.setVibrationPattern(new long[] { 0, 180, 90, 180 });
        channel.enableLights(true);
        channel.setSound(
            Settings.System.DEFAULT_NOTIFICATION_URI,
            new AudioAttributes.Builder()
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .setUsage(AudioAttributes.USAGE_NOTIFICATION)
                .build()
        );

        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(channel);
    }
}
