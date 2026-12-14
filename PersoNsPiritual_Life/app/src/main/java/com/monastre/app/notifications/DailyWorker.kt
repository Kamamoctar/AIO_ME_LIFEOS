package com.monastre.app.notifications

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.monastre.app.data.AppDatabase
import com.monastre.app.data.SettingsRepository
import com.monastre.app.engine.DestinyEngine
import com.monastre.app.model.DestinyGrid
import kotlinx.coroutines.flow.first
import kotlinx.serialization.json.Json
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime

class DailyWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val settings = SettingsRepository(applicationContext).settings.first()
        if (!settings.notificationsEnabled) return Result.success()
        val state = AppDatabase.get(applicationContext).dao().loadGridState()
        val raw = state?.json ?: applicationContext.assets.open("grille.json").bufferedReader().use { it.readText() }
        val grid = runCatching { Json { ignoreUnknownKeys = true }.decodeFromString<DestinyGrid>(raw) }.getOrElse { return Result.retry() }
        val engine = DestinyEngine(grid)
        val now = LocalDateTime.now()
        val kind = inputData.getString("kind") ?: "morning"
        when (kind) {
            "morning" -> {
                val profile = engine.evaluate(now.withHour(7), settings.birthDate)
                val actions = profile.traces.take(3).joinToString(" • ") { it.message }
                NotificationHelper.show(applicationContext, NotificationHelper.BRIEFINGS, 100, "${profile.verdict} — ${profile.globalScore}/100", actions, now.toLocalDate().toString())
            }
            "evening" -> {
                val profile = engine.evaluate(now.withHour(18), settings.birthDate)
                NotificationHelper.show(applicationContext, NotificationHelper.BRIEFINGS, 101, "Conseil du soir — ${profile.globalScore}/100", profile.traces.firstOrNull()?.message ?: profile.verdict)
            }
            "alerts" -> dayAlerts(now.toLocalDate(), settings.birthDate, engine, grid)
            "combos" -> {
                val tomorrow = now.toLocalDate().plusDays(1)
                val profile = engine.evaluate(tomorrow.atTime(10, 0), settings.birthDate)
                profile.combos.filter { it.positive }.forEachIndexed { index, combo ->
                    NotificationHelper.show(applicationContext, NotificationHelper.COMBOS, 300 + index, "Demain : ${combo.title} ⭐", combo.explanation, tomorrow.toString())
                }
            }
        }
        return Result.success()
    }

    private fun dayAlerts(date: LocalDate, birthDate: LocalDate?, engine: DestinyEngine, grid: DestinyGrid) {
        val alerts = mapOf(
            2 to "Éviter les dépenses imprévues", 6 to "Bon jour pour les affaires d'argent",
            10 to "Aucun prêt ni emprunt aujourd'hui", 17 to "Jeûne conseillé",
            23 to "Soupe uniquement aujourd'hui", 25 to "Pas de sortie familiale en groupe",
            27 to "Jeûne conseillé", 28 to "Aumône du jour", 30 to "Cadeaux à recevoir sans en jouir"
        )
        alerts[date.dayOfMonth]?.let { NotificationHelper.show(applicationContext, NotificationHelper.ALERTS, 200, "Alerte du jour", it, date.toString()) }
        if (date.dayOfMonth == 1 && date.monthValue in setOf(6, 8, 12)) {
            NotificationHelper.show(applicationContext, NotificationHelper.ALERTS, 201, "Restriction du mois", grid.alimentation.totheme, date.toString())
        }
        val age = birthDate?.let { java.time.Period.between(it, date).years }
        if (birthDate?.monthValue == date.monthValue && birthDate.dayOfMonth == date.dayOfMonth && age in setOf(27, 40, 42, 58, 61, 73)) {
            NotificationHelper.show(applicationContext, NotificationHelper.ALERTS, 202, "Étape de chance", "Vous entrez dans une transition importante à $age ans.", date.toString())
        }
        engine.evaluate(date.atTime(LocalTime.of(7, 5)), birthDate)
    }
}
