package fr.mk.systeme

import android.os.Bundle
import android.os.Build
import android.Manifest
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import fr.mk.systeme.data.MkDatabase
import fr.mk.systeme.data.MkRepository
import fr.mk.systeme.notifications.ReminderScheduler
import fr.mk.systeme.settings.SettingsRepository
import fr.mk.systeme.ui.MkApp

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val repository = MkRepository(MkDatabase.get(this).dao())
        ReminderScheduler(this).scheduleAll()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 100)
        setContent { MkApp(repository, SettingsRepository(this)) }
    }
}
