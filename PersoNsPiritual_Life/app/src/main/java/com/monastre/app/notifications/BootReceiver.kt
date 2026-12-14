package com.monastre.app.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import com.monastre.app.data.SettingsRepository
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action !in setOf(Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED, Intent.ACTION_TIMEZONE_CHANGED)) return
        val result = goAsync()
        CoroutineScope(Dispatchers.Default).launch {
            runCatching { ReminderScheduler.scheduleAll(context, SettingsRepository(context).settings.first()) }
            result.finish()
        }
    }
}

