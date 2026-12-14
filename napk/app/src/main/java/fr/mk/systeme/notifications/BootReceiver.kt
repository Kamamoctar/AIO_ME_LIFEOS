package fr.mk.systeme.notifications

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/** Recreates alarms after restart. Scheduling is centralized in ReminderScheduler. */
class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) { ReminderScheduler(context).scheduleAll() }
}
