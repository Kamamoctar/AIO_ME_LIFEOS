package fr.mk.systeme.settings

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore("mk_settings")

data class MkSettings(
    val darkMode: Boolean = true,
    val morningMinutes: Int = 5 * 60 + 45,
    val eveningMinutes: Int = 21 * 60 + 15,
    val onboardingDone: Boolean = false
)
class SettingsRepository(private val context: Context) {
    private object Keys {
        val darkMode = booleanPreferencesKey("dark_mode")
        val morning = intPreferencesKey("morning_minutes")
        val evening = intPreferencesKey("evening_minutes")
        val onboarding = booleanPreferencesKey("onboarding_done")
    }
    val settings: Flow<MkSettings> = context.dataStore.data.map { p ->
        MkSettings(p[Keys.darkMode] ?: true, p[Keys.morning] ?: 345, p[Keys.evening] ?: 1275, p[Keys.onboarding] ?: false)
    }
    suspend fun setDarkMode(value: Boolean) = context.dataStore.edit { it[Keys.darkMode] = value }
    suspend fun completeOnboarding() = context.dataStore.edit { it[Keys.onboarding] = true }
    suspend fun setMorningMinutes(value: Int) = context.dataStore.edit { it[Keys.morning] = value }
    suspend fun setEveningMinutes(value: Int) = context.dataStore.edit { it[Keys.evening] = value }
}
