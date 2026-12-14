package com.monastre.app.engine

import com.monastre.app.model.DestinyGrid
import java.text.Normalizer
import java.time.DayOfWeek
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.Period
import java.time.format.TextStyle
import java.util.Locale

enum class Domain(val label: String) {
    FINANCE("Finance"), VOYAGES("Voyages"), SOCIAL("Social / Famille"),
    DECISIONS("Décisions"), SPIRITUEL("Spirituel"), SANTE("Santé"), COUPLE("Couple")
}

enum class DayMoment(val label: String) {
    AUBE("Aube"), MATIN("Matin"), MIDI("Midi"), SOIR("Soir"), NUIT("Nuit");

    companion object {
        fun at(time: LocalTime): DayMoment = when {
            time < LocalTime.of(6, 0) -> AUBE
            time < LocalTime.of(12, 0) -> MATIN
            time < LocalTime.of(17, 0) -> MIDI
            time < LocalTime.of(21, 0) -> SOIR
            else -> NUIT
        }
    }
}

data class RuleTrace(
    val source: String,
    val message: String,
    val priority: Int,
    val impacts: Map<String, Int> = emptyMap()
)

data class Combo(val domain: Domain?, val positive: Boolean, val title: String, val explanation: String)

data class DayProfile(
    val dateTime: LocalDateTime,
    val moment: DayMoment,
    val globalScore: Int,
    val domainScores: Map<Domain, Int>,
    val rawImpacts: Map<String, Int>,
    val traces: List<RuleTrace>,
    val combos: List<Combo>,
    val hardBlocks: Set<String>,
    val activeChanceStage: IntRange?
) {
    val verdict: String get() = when (globalScore) {
        in 80..100 -> "Grand jour"
        in 60..79 -> "Favorable"
        in 40..59 -> "Variable — avancer avec discernement"
        else -> "Vigilance renforcée"
    }
}

class DestinyEngine(private val grid: DestinyGrid) {
    private val fr = Locale.FRENCH

    fun evaluate(at: LocalDateTime, birthDate: LocalDate? = null): DayProfile {
        val traces = mutableListOf<RuleTrace>()
        val hardBlocks = mutableSetOf<String>()
        val moment = DayMoment.at(at.toLocalTime())
        val dayName = at.dayOfWeek.getDisplayName(TextStyle.FULL, fr).normalize()
        val monthName = at.month.getDisplayName(TextStyle.FULL, fr).normalize()

        val dayRule = grid.guideDuMois[at.dayOfMonth.toString()]
            ?: grid.guideDuMois["31"]
        if (dayRule != null) {
            val impacts = dayRule.impacts.toMutableMap()
            impacts[when (moment) {
                DayMoment.AUBE, DayMoment.MATIN -> "matin"
                DayMoment.SOIR, DayMoment.NUIT -> "soir"
                else -> "midi"
            }]?.let { impacts["global"] = (impacts["global"] ?: 0) + it }
            traces += RuleTrace("Guide des jours #${at.dayOfMonth}", dayRule.texte, 4, impacts)
        }

        if (at.dayOfMonth in 20..29) {
            traces += RuleTrace("Cycle heureux #20–29", "Période de déclenchement des choses heureuses", 3, mapOf("global" to 1))
        }

        if (grid.semaine.favorables.any { it.normalize() == dayName }) {
            traces += RuleTrace("Jour de semaine — ${dayName.replaceFirstChar { it.uppercase() }}", "Jour favorable", 3,
                mapOf("global" to 2, "finance" to 1, "decisions" to 1))
        } else {
            val impacts = if (moment in listOf(DayMoment.AUBE, DayMoment.MATIN)) {
                mapOf("global" to -2, "finance" to -1)
            } else if (moment in listOf(DayMoment.SOIR, DayMoment.NUIT)) {
                mapOf("global" to 1, "finance" to -1)
            } else mapOf("global" to -1, "finance" to -1)
            traces += RuleTrace("Jour de semaine — ${dayName.replaceFirstChar { it.uppercase() }}", grid.semaine.regleVariable, 3, impacts)
        }

        if (grid.moisFavorables.any { it.normalize() == monthName }) {
            traces += RuleTrace("Mois — ${monthName.replaceFirstChar { it.uppercase() }}", "Mois favorable", 2,
                mapOf("global" to 1, "finance" to 1, "decisions" to 1))
        } else {
            traces += RuleTrace("Mois — ${monthName.replaceFirstChar { it.uppercase() }}", "Mois variable", 2)
        }

        if (at.monthValue in setOf(6, 8, 12)) {
            traces += RuleTrace("Alimentation — tothème", grid.alimentation.totheme, 4, mapOf("sante" to -1))
        }
        if (at.dayOfWeek in setOf(DayOfWeek.FRIDAY, DayOfWeek.SATURDAY, DayOfWeek.SUNDAY)) {
            traces += RuleTrace("Alimentation — fin de semaine", grid.alimentation.venSamDim, 4, mapOf("sante" to -1))
        }

        val age = birthDate?.let { safeAge(it, at.toLocalDate()) }
        val stage = age?.let { currentStage(it) }
        if (stage != null) {
            traces += RuleTrace("Étape de chance ${stage.first}–${stage.last} ans", "Étape de chance active", 1,
                mapOf("global" to 2, "finance" to 1, "social" to 1, "spirituel" to 1))
        }
        if (age != null && age >= 27) {
            traces += RuleTrace("Alerte d'âge — 27 ans", grid.profil.alertesAge["27"] ?: grid.relations.ennemis, 1,
                mapOf("social" to -1))
        }

        if (at.dayOfMonth == 23) {
            traces += RuleTrace("Croisement santé — jour 23 × ventre", "Soupe uniquement : vigilance renforcée pour le ventre", 5,
                mapOf("sante" to -1))
        }
        if (at.dayOfWeek == DayOfWeek.FRIDAY && at.toLocalTime() in LocalTime.of(15, 30)..LocalTime.of(16, 30)) {
            traces += RuleTrace("Bloc rituel unifié — vendredi 16 h", "Prière du vendredi et créneau du sacrifice annuel", 4,
                mapOf("spirituel" to 2))
        }

        when (at.dayOfMonth) {
            10 -> hardBlocks += setOf("preter", "emprunter")
            5 -> hardBlocks += "voyager"
            25 -> hardBlocks += "sortie_familiale"
        }

        val summed = mutableMapOf<String, Int>()
        traces.forEach { trace -> trace.impacts.forEach { (key, value) -> summed[key] = (summed[key] ?: 0) + value } }
        val domainScores = Domain.entries.associateWith { domain ->
            (50 + (summed[domain.name.lowercase()] ?: 0) * 12).coerceIn(0, 100)
        }
        val globalImpact = summed.values.sum()
        val globalScore = (50 + globalImpact * 8).coerceIn(0, 100)
        val combos = buildList {
            Domain.entries.forEach { domain ->
                val impact = summed[domain.name.lowercase()] ?: 0
                if (impact >= 4) add(Combo(domain, true, "Super Combo Chance", "${domain.label} : $impact facteurs favorables cumulés"))
                if (impact <= -3) add(Combo(domain, false, "Convergence Rouge", "${domain.label} : $impact facteurs défavorables cumulés"))
            }
            if ((summed["global"] ?: 0) >= 4) add(Combo(null, true, "Super Combo Chance", "Alignement global exceptionnel"))
            if ((summed["global"] ?: 0) <= -3) add(Combo(null, false, "Convergence Rouge", "Vigilance globale renforcée"))
        }

        return DayProfile(at, moment, globalScore, domainScores, summed, traces.sortedByDescending { it.priority }, combos, hardBlocks, stage)
    }

    fun scan(start: LocalDate, days: Int, intent: String, birthDate: LocalDate?): List<DayProfile> {
        val domain = intentDomain(intent)
        val forbidden = intent.normalize().let { key ->
            when {
                key.contains("preter") -> "preter"
                key.contains("emprunter") -> "emprunter"
                key.contains("voyager") -> "voyager"
                else -> null
            }
        }
        return (0 until days).map { evaluate(start.plusDays(it.toLong()).atTime(10, 0), birthDate) }
            .sortedWith(compareByDescending<DayProfile> {
                if (forbidden != null && forbidden in it.hardBlocks) -1000 else it.domainScores[domain] ?: it.globalScore
            }.thenByDescending { it.globalScore })
    }

    private fun currentStage(age: Int): IntRange? = grid.profil.etapesChance
        .mapNotNull { if (it.size >= 2) it[0]..it[1] else null }
        .firstOrNull { age in it }

    private fun safeAge(birthDate: LocalDate, date: LocalDate): Int =
        if (birthDate.isAfter(date)) 0 else Period.between(birthDate, date).years

    private fun intentDomain(intent: String): Domain {
        val key = intent.normalize()
        return when {
            key.contains("invest") || key.contains("pret") || key.contains("emprunt") -> Domain.FINANCE
            key.contains("voyag") -> Domain.VOYAGES
            key.contains("autorite") || key.contains("visite") -> Domain.SOCIAL
            key.contains("sign") || key.contains("decision") -> Domain.DECISIONS
            key.contains("reconcil") || key.contains("ceremon") -> Domain.SPIRITUEL
            else -> Domain.DECISIONS
        }
    }

    private fun String.normalize(): String = Normalizer.normalize(lowercase(fr), Normalizer.Form.NFD)
        .replace("\\p{M}+".toRegex(), "")
}
