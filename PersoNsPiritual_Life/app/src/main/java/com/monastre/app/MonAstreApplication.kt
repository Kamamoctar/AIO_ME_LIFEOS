package com.monastre.app

import android.app.Application
import com.monastre.app.data.AppDatabase
import com.monastre.app.data.DestinyRepository
import com.monastre.app.data.SettingsRepository
import com.monastre.app.notifications.NotificationHelper
import com.monastre.app.notifications.ReminderScheduler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

class MonAstreApplication : Application() {
    val database by lazy { AppDatabase.get(this) }
    val destinyRepository by lazy { DestinyRepository(this, database.dao()) }
    val settingsRepository by lazy { SettingsRepository(this) }

    override fun onCreate() {
        super.onCreate()
        NotificationHelper.createChannels(this)
        CoroutineScope(SupervisorJob() + Dispatchers.Default).launch {
            val settings = settingsRepository.settings.first()
            ReminderScheduler.scheduleAll(this@MonAstreApplication, settings)
        }
    }
}

