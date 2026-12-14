package com.monastre.app.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.time.LocalDate

private val Context.settingsDataStore by preferencesDataStore("settings")

data class UserSettings(
    val birthDate: LocalDate? = null,
    val mondayPrayer: String = "06:45",
    val morningBriefing: String = "07:00",
    val eveningBriefing: String = "18:00",
    val notificationsEnabled: Boolean = true,
    val darkMode: Boolean = false,
    val sacrificeAnchor: LocalDate? = null
)

class SettingsRepository(private val context: Context) {
    private object Keys {
        val birth = stringPreferencesKey("birth_date")
        val monday = stringPreferencesKey("monday_prayer")
        val morning = stringPreferencesKey("morning_briefing")
        val evening = stringPreferencesKey("evening_briefing")
        val notifications = booleanPreferencesKey("notifications")
        val dark = booleanPreferencesKey("dark_mode")
        val sacrifice = stringPreferencesKey("sacrifice_anchor")
    }

    val settings: Flow<UserSettings> = context.settingsDataStore.data.map { p ->
        UserSettings(
            birthDate = p[Keys.birth]?.let { runCatching { LocalDate.parse(it) }.getOrNull() },
            mondayPrayer = p[Keys.monday] ?: "06:45",
            morningBriefing = p[Keys.morning] ?: "07:00",
            eveningBriefing = p[Keys.evening] ?: "18:00",
            notificationsEnabled = p[Keys.notifications] ?: true,
            darkMode = p[Keys.dark] ?: false,
            sacrificeAnchor = p[Keys.sacrifice]?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
        )
    }

    suspend fun setBirthDate(value: LocalDate?) = context.settingsDataStore.edit {
        if (value == null) it.remove(Keys.birth) else it[Keys.birth] = value.toString()
    }
    suspend fun setMondayPrayer(value: String) = context.settingsDataStore.edit { it[Keys.monday] = value }
    suspend fun setMorning(value: String) = context.settingsDataStore.edit { it[Keys.morning] = value }
    suspend fun setEvening(value: String) = context.settingsDataStore.edit { it[Keys.evening] = value }
    suspend fun setNotifications(value: Boolean) = context.settingsDataStore.edit { it[Keys.notifications] = value }
    suspend fun setDarkMode(value: Boolean) = context.settingsDataStore.edit { it[Keys.dark] = value }
    suspend fun setSacrificeAnchor(value: LocalDate?) = context.settingsDataStore.edit {
        if (value == null) it.remove(Keys.sacrifice) else it[Keys.sacrifice] = value.toString()
    }
}

