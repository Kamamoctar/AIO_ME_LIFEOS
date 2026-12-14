package com.monastre.app.data

import android.content.Context
import com.monastre.app.model.DestinyGrid
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class DestinyRepository(
    private val context: Context,
    private val dao: MonAstreDao
) {
    private val json = Json { prettyPrint = true; ignoreUnknownKeys = true; encodeDefaults = true }
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val _grid = MutableStateFlow<DestinyGrid?>(null)
    val grid: StateFlow<DestinyGrid?> = _grid.asStateFlow()
    private val _gridText = MutableStateFlow("")
    val gridText: StateFlow<String> = _gridText.asStateFlow()
    private val _additionalRules = MutableStateFlow("")
    val additionalRules: StateFlow<String> = _additionalRules.asStateFlow()

    init { scope.launch { load() } }

    private suspend fun load() {
        val state = dao.loadGridState()
        val raw = state?.json ?: context.assets.open("grille.json").bufferedReader().use { it.readText() }
        val parsed = runCatching { json.decodeFromString<DestinyGrid>(raw) }.getOrElse {
            val fallback = context.assets.open("grille.json").bufferedReader().use { it.readText() }
            json.decodeFromString(fallback)
        }
        _grid.value = parsed
        _gridText.value = json.encodeToString(parsed)
        _additionalRules.value = state?.additionalRules.orEmpty()
    }

    suspend fun saveGrid(raw: String, additional: String): Result<Unit> = runCatching {
        val parsed = json.decodeFromString<DestinyGrid>(raw)
        val normalized = json.encodeToString(parsed)
        dao.saveGridState(GridStateEntity(json = normalized, additionalRules = additional))
        _grid.value = parsed
        _gridText.value = normalized
        _additionalRules.value = additional
    }

    suspend fun resetGrid() {
        val raw = context.assets.open("grille.json").bufferedReader().use { it.readText() }
        saveGrid(raw, _additionalRules.value)
    }

    fun dailyChecklist(date: String) = dao.observeDaily(date)
    suspend fun setDaily(date: String, key: String, label: String, kind: String, checked: Boolean) =
        dao.saveDaily(DailyCheckEntity(date, key, label, kind, checked))

    fun ritualChecklist() = dao.observeRitual()
    suspend fun setRitual(item: String, checked: Boolean) = dao.saveRitual(RitualCheckEntity(item, checked))
}
