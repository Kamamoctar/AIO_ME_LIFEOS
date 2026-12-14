package com.monastre.app.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.monastre.app.MainActivity
import com.monastre.app.R

object NotificationHelper {
    const val BRIEFINGS = "briefings"
    const val PRAYERS = "prayers"
    const val ALERTS = "day_alerts"
    const val COMBOS = "combos"

    fun createChannels(context: Context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannels(
            listOf(
                NotificationChannel(BRIEFINGS, "Briefings", NotificationManager.IMPORTANCE_DEFAULT).apply {
                    description = "Verdicts du matin et conseils du soir"
                },
                NotificationChannel(PRAYERS, "Prières", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "Rappels rituels à heure précise"
                },
                NotificationChannel(ALERTS, "Alertes du jour", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "Prescriptions particulières du calendrier"
                },
                NotificationChannel(COMBOS, "Combos", NotificationManager.IMPORTANCE_HIGH).apply {
                    description = "Alignements rares annoncés la veille"
                }
            )
        )
    }

    fun show(context: Context, channel: String, id: Int, title: String, text: String, date: String? = null) {
        if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val launch = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            date?.let { putExtra("open_date", it) }
        }
        val pending = PendingIntent.getActivity(context, id, launch, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val notification = NotificationCompat.Builder(context, channel)
            .setSmallIcon(R.drawable.ic_launcher)
            .setContentTitle(title)
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .setContentIntent(pending)
            .setAutoCancel(true)
            .setPriority(if (channel == BRIEFINGS) NotificationCompat.PRIORITY_DEFAULT else NotificationCompat.PRIORITY_HIGH)
            .build()
        NotificationManagerCompat.from(context).notify(id, notification)
    }
}

