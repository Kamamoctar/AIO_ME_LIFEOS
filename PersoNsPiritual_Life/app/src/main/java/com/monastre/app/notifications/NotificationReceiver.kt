package com.monastre.app.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.monastre.app.data.SettingsRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class NotificationReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        NotificationHelper.show(
            context,
            NotificationHelper.PRAYERS,
            intent.getIntExtra("id", 500),
            intent.getStringExtra("title") ?: "Rappel spirituel",
            intent.getStringExtra("text") ?: "Votre temps de prière approche."
        )
        val result = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            runCatching { ReminderScheduler.schedulePrayerAlarms(context, SettingsRepository(context).settings.first()) }
            result.finish()
        }
    }
}

