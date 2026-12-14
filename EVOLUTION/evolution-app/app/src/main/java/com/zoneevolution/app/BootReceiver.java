package com.zoneevolution.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (!Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction())) return;
        SharedPreferences prefs = context.getSharedPreferences("evolution_native", Context.MODE_PRIVATE);
        boolean enabled = prefs.getBoolean("enabled", false);
        if (!enabled) return;
        MainActivity.scheduleReminder(context, prefs.getInt("hour", 19), prefs.getInt("minute", 0), true, prefs.getString("actionTitle", ""), prefs.getString("days", "1,2,3,4,5,6,7"));
    }
}
