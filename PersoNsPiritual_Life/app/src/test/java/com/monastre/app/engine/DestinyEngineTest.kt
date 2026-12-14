package com.monastre.app.engine

import com.monastre.app.model.DestinyGrid
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test
import java.io.File
import java.time.LocalDate
import java.time.LocalDateTime

class DestinyEngineTest {
    private lateinit var engine: DestinyEngine

    @Before
    fun setup() {
        val raw = File("src/main/assets/grille.json").readText()
        engine = DestinyEngine(Json { ignoreUnknownKeys = true }.decodeFromString<DestinyGrid>(raw))
    }

    @Test
    fun `lundi 11 juin en etape de chance produit un super combo finance`() {
        val profile = engine.evaluate(LocalDateTime.of(2029, 6, 11, 10, 0), LocalDate.of(2000, 1, 1))

        assertTrue(profile.globalScore >= 90)
        assertTrue(profile.combos.any { it.positive && it.domain == Domain.FINANCE })
        assertTrue(profile.traces.any { it.source == "Guide des jours #11" })
        val tomorrowAsSeenOnEve = engine.evaluate(LocalDate.of(2029, 6, 10).plusDays(1).atTime(10, 0), LocalDate.of(2000, 1, 1))
        assertTrue(tomorrowAsSeenOnEve.combos.any { it.positive })
    }

    @Test
    fun `mardi 10 aout matin bloque tout pret meme en etape de chance`() {
        val profile = engine.evaluate(LocalDateTime.of(2027, 8, 10, 8, 0), LocalDate.of(2000, 1, 1))

        assertTrue(profile.globalScore <= 30)
        assertTrue("preter" in profile.hardBlocks)
        assertTrue("emprunter" in profile.hardBlocks)
        assertTrue(profile.traces.first().source.contains("Guide des jours #10"))
        assertTrue(profile.traces.any { it.message.contains("prêter ni emprunter") })
    }

    @Test
    fun `vendredi 23 conseille la soupe avec un score mitige`() {
        val profile = engine.evaluate(LocalDateTime.of(2026, 1, 23, 10, 0), LocalDate.of(2000, 1, 1))

        assertTrue(profile.globalScore in 40..69)
        assertTrue(profile.traces.any { it.message.contains("Soupe uniquement", ignoreCase = true) })
        assertTrue(profile.traces.any { it.source.contains("ventre") })
    }

    @Test
    fun `jour 31 et annee bissextile ne plantent pas`() {
        val day31 = engine.evaluate(LocalDateTime.of(2026, 1, 31, 12, 0))
        val leap = engine.evaluate(LocalDateTime.of(2028, 2, 29, 12, 0))

        assertEquals(31, day31.dateTime.dayOfMonth)
        assertEquals(29, leap.dateTime.dayOfMonth)
        assertFalse(day31.traces.isEmpty())
        assertFalse(leap.traces.isEmpty())
    }

    @Test
    fun `vendredi 16h unifie priere et sacrifice`() {
        val profile = engine.evaluate(LocalDateTime.of(2026, 1, 23, 16, 0))
        assertEquals(1, profile.traces.count { it.source.contains("Bloc rituel unifié") })
    }

    @Test
    fun `scan planificateur place le jour 10 en bas pour un emprunt`() {
        val ranked = engine.scan(LocalDate.of(2027, 8, 1), 15, "Emprunter", LocalDate.of(2000, 1, 1))
        assertTrue(ranked.indexOfFirst { it.dateTime.dayOfMonth == 10 } >= ranked.size - 3)
    }
}

