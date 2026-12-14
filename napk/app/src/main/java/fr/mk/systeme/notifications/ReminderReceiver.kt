package fr.mk.systeme.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import fr.mk.systeme.R

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val channel = "mk_reminders"
        val manager = context.getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel(channel, "Rappels Système MK", NotificationManager.IMPORTANCE_DEFAULT))
        val text = intent.getStringExtra("text") ?: "Rappel Système MK"
        manager.notify(intent.getIntExtra("id", 0), NotificationCompat.Builder(context, channel)
            .setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle("Système MK")
            .setContentText(text).setAutoCancel(true).build())
    }
}
