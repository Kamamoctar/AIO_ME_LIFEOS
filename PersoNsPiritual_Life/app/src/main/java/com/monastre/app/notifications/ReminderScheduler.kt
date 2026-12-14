package com.monastre.app.notifications

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.Data
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import com.monastre.app.data.UserSettings
import java.time.DayOfWeek
import java.time.Duration
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId
import java.util.concurrent.TimeUnit

object ReminderScheduler {
    fun scheduleAll(context: Context, settings: UserSettings) {
        schedulePeriodic(context, "morning", parseTime(settings.morningBriefing, LocalTime.of(7, 0)))
        schedulePeriodic(context, "evening", parseTime(settings.eveningBriefing, LocalTime.of(18, 0)))
        schedulePeriodic(context, "alerts", LocalTime.of(7, 5))
        schedulePeriodic(context, "combos", LocalTime.of(20, 0))
        schedulePrayerAlarms(context, settings)
    }

    private fun schedulePeriodic(context: Context, kind: String, time: LocalTime) {
        val now = LocalDateTime.now()
        var next = now.toLocalDate().atTime(time)
        if (!next.isAfter(now)) next = next.plusDays(1)
        val request = PeriodicWorkRequestBuilder<DailyWorker>(24, TimeUnit.HOURS)
            .setInitialDelay(Duration.between(now, next))
            .setInputData(Data.Builder().putString("kind", kind).build())
            .build()
        WorkManager.getInstance(context).enqueueUniquePeriodicWork("mon_astre_$kind", ExistingPeriodicWorkPolicy.UPDATE, request)
    }

    fun schedulePrayerAlarms(context: Context, settings: UserSettings) {
        val monday = parseTime(settings.mondayPrayer, LocalTime.of(6, 45))
        val prayers = listOf(
            Triple(DayOfWeek.MONDAY, monday, "Prière du lundi — 4 rakats + Tousbih"),
            Triple(DayOfWeek.TUESDAY, LocalTime.of(13, 15), "Prière du mardi dans 15 min — 4 rakats"),
            Triple(DayOfWeek.WEDNESDAY, LocalTime.of(23, 45), "Prière de 00 h dans 15 min — 6 rakats"),
            Triple(DayOfWeek.THURSDAY, LocalTime.of(0, 45), "Prière de 01 h dans 15 min — 6 rakats + Nafila + Tousbih"),
            Triple(DayOfWeek.FRIDAY, LocalTime.of(15, 45), "Bloc rituel de 16 h — prière et sacrifice annuel")
        )
        prayers.forEachIndexed { index, (day, time, text) -> scheduleWeekly(context, index, day, time, text) }
    }

    private fun scheduleWeekly(context: Context, id: Int, day: DayOfWeek, time: LocalTime, text: String) {
        val manager = context.getSystemService(AlarmManager::class.java)
        val now = LocalDateTime.now()
        var candidate = now.toLocalDate().atTime(time)
        while (candidate.dayOfWeek != day || !candidate.isAfter(now)) candidate = candidate.plusDays(1)
        val intent = Intent(context, NotificationReceiver::class.java).apply {
            putExtra("id", 500 + id)
            putExtra("title", "Rappel spirituel")
            putExtra("text", text)
        }
        val pending = PendingIntent.getBroadcast(context, 500 + id, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val millis = candidate.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
        val exactAllowed = Build.VERSION.SDK_INT < 31 || manager.canScheduleExactAlarms()
        if (exactAllowed) manager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pending)
        else manager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, millis, pending)
    }

    private fun parseTime(value: String, fallback: LocalTime): LocalTime = runCatching { LocalTime.parse(value) }.getOrDefault(fallback)
}

