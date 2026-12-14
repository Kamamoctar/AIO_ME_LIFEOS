package fr.mk.systeme.notifications

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import java.util.Calendar

class ReminderScheduler(private val context: Context) {
    private val alarms = context.getSystemService(AlarmManager::class.java)
    fun scheduleAll() {
        scheduleDaily(1, 5, 45, "Rituel MK — pas de téléphone avant la fin ☀️")
        scheduleDaily(2, 21, 15, "Journal + Priorité de demain 🌙")
        scheduleWeekly(3, Calendar.SUNDAY, 18, 0, "Bilan hebdo MK 📊")
        scheduleMonthly(4, 9, 0, "Bilan mensuel MK 🗓️")
        scheduleMonthly(5, 9, 5, "Tri des idées du mois 📦")
    }
    private fun pending(id: Int, text: String): PendingIntent = PendingIntent.getBroadcast(context, id,
        Intent(context, ReminderReceiver::class.java).putExtra("id", id).putExtra("text", text), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    private fun scheduleDaily(id: Int, h: Int, m: Int, text: String) = schedule(id, h, m, text, null, null)
    private fun scheduleWeekly(id: Int, day: Int, h: Int, m: Int, text: String) = schedule(id, h, m, text, day, null)
    private fun scheduleMonthly(id: Int, h: Int, m: Int, text: String) = schedule(id, h, m, text, null, 1)
    private fun schedule(id: Int, h: Int, m: Int, text: String, weekday: Int?, dayOfMonth: Int?) {
        val cal = Calendar.getInstance().apply { set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0)
            weekday?.let { set(Calendar.DAY_OF_WEEK, it) }; dayOfMonth?.let { set(Calendar.DAY_OF_MONTH, it) }
            if (timeInMillis <= System.currentTimeMillis()) { if (dayOfMonth != null) add(Calendar.MONTH, 1) else add(Calendar.DAY_OF_YEAR, if (weekday != null) 7 else 1) }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cal.timeInMillis, pending(id, text))
    }
}
