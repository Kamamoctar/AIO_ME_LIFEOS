package com.monastre.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.monastre.app.MonAstreApplication
import com.monastre.app.data.DailyCheckEntity
import com.monastre.app.data.RitualCheckEntity
import com.monastre.app.data.UserSettings
import com.monastre.app.engine.DayProfile
import com.monastre.app.engine.DestinyEngine
import com.monastre.app.model.DestinyGrid
import com.monastre.app.notifications.ReminderScheduler
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.flatMapLatest
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.LocalDateTime

data class MainUiState(
    val grid: DestinyGrid? = null,
    val gridText: String = "",
    val additionalRules: String = "",
    val settings: UserSettings = UserSettings(),
    val selectedDate: LocalDate = LocalDate.now(),
    val profile: DayProfile? = null,
    val morning: DayProfile? = null,
    val evening: DayProfile? = null,
    val checklist: List<DailyCheckEntity> = emptyList(),
    val ritual: List<RitualCheckEntity> = emptyList(),
    val status: String? = null
)

class MonAstreViewModel(application: Application) : AndroidViewModel(application) {
    private val app = application as MonAstreApplication
    private val repo = app.destinyRepository
    private val settingsRepo = app.settingsRepository
    private val selectedDate = MutableStateFlow(LocalDate.now())
    private val status = MutableStateFlow<String?>(null)

    private val daily = selectedDate.flatMapLatest { repo.dailyChecklist(it.toString()) }
    private val ritual = repo.ritualChecklist()

    val state: StateFlow<MainUiState> = combine(
        repo.grid, repo.gridText, repo.additionalRules, settingsRepo.settings,
        selectedDate, daily, ritual, status
    ) { values ->
        val grid = values[0] as DestinyGrid?
        val gridText = values[1] as String
        val additional = values[2] as String
        val settings = values[3] as UserSettings
        val date = values[4] as LocalDate
        @Suppress("UNCHECKED_CAST") val checks = values[5] as List<DailyCheckEntity>
        @Suppress("UNCHECKED_CAST") val rituals = values[6] as List<RitualCheckEntity>
        val message = values[7] as String?
        val engine = grid?.let(::DestinyEngine)
        MainUiState(
            grid = grid,
            gridText = gridText,
            additionalRules = additional,
            settings = settings,
            selectedDate = date,
            profile = engine?.evaluate(date.atTime(LocalDateTime.now().toLocalTime()), settings.birthDate),
            morning = engine?.evaluate(date.atTime(8, 0), settings.birthDate),
            evening = engine?.evaluate(date.atTime(19, 0), settings.birthDate),
            checklist = checks,
            ritual = rituals,
            status = message
        )
    }.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), MainUiState())

    fun selectDate(date: LocalDate) { selectedDate.value = date }
    fun clearStatus() { status.value = null }

    fun setDaily(key: String, label: String, kind: String, checked: Boolean) = viewModelScope.launch {
        repo.setDaily(selectedDate.value.toString(), key, label, kind, checked)
    }

    fun setRitual(item: String, checked: Boolean) = viewModelScope.launch { repo.setRitual(item, checked) }

    fun saveGrid(raw: String, additional: String) = viewModelScope.launch {
        repo.saveGrid(raw, additional).onSuccess { status.value = "Grille enregistrée localement" }
            .onFailure { status.value = "JSON invalide : ${it.message}" }
    }

    fun importGrid(raw: String) = viewModelScope.launch {
        repo.saveGrid(raw, repo.additionalRules.value).onSuccess { status.value = "Grille importée" }
            .onFailure { status.value = "Import refusé : JSON invalide" }
    }

    fun resetGrid() = viewModelScope.launch { repo.resetGrid(); status.value = "Grille d'origine restaurée" }
    fun setBirthDate(value: LocalDate?) = viewModelScope.launch { settingsRepo.setBirthDate(value) }
    fun setDarkMode(value: Boolean) = viewModelScope.launch { settingsRepo.setDarkMode(value) }
    fun setNotifications(value: Boolean) = viewModelScope.launch {
        settingsRepo.setNotifications(value)
        if (value) ReminderScheduler.scheduleAll(app, settingsRepo.settings.stateIn(viewModelScope).value)
    }
    fun setTimes(monday: String, morning: String, evening: String) = viewModelScope.launch {
        settingsRepo.setMondayPrayer(monday)
        settingsRepo.setMorning(morning)
        settingsRepo.setEvening(evening)
        ReminderScheduler.scheduleAll(app, settingsRepo.settings.stateIn(viewModelScope).value.copy(
            mondayPrayer = monday, morningBriefing = morning, eveningBriefing = evening
        ))
        status.value = "Horaires enregistrés et rappels reprogrammés"
    }

    fun scan(intent: String): List<DayProfile> {
        val current = state.value
        return current.grid?.let { DestinyEngine(it).scan(LocalDate.now(), 45, intent, current.settings.birthDate) }.orEmpty()
    }
}

