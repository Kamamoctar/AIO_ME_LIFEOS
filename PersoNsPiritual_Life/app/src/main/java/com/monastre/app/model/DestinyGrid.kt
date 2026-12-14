package com.monastre.app.model

import kotlinx.serialization.Serializable

@Serializable
data class DestinyGrid(
    val meta: GridMeta,
    val profil: Profile,
    val semaine: WeekRules,
    val moisFavorables: List<String>,
    val guideDuMois: Map<String, MonthDayRule>,
    val spirituel: Spiritual,
    val alimentation: FoodRules,
    val relations: Relations,
    val symboles: Symbols
)

@Serializable data class GridMeta(val version: Int, val note: String)

@Serializable
data class Profile(
    val signe: String,
    val dateNaissance: String? = null,
    val etapesChance: List<List<Int>>,
    val alertesAge: Map<String, String>,
    val longevite: String,
    val protection: String
)

@Serializable data class WeekRules(
    val favorables: List<String>,
    val variables: List<String>,
    val regleVariable: String
)

@Serializable data class MonthDayRule(val texte: String, val impacts: Map<String, Int> = emptyMap())

@Serializable data class Spiritual(
    val prieresHebdomadaires: List<Prayer>,
    val sacrificeAnnuel: AnnualSacrifice,
    val jeunes: List<Int>,
    val aumones: List<Int>,
    val veilles: List<Int>
)

@Serializable data class Prayer(val jour: String, val heure: String? = null, val texte: String)
@Serializable data class AnnualSacrifice(val quand: String, val elements: List<String>)

@Serializable data class FoodRules(
    val reglesPermanentes: List<String>,
    val totheme: String,
    val venSamDim: String,
    val apaisement: String,
    val vigilances: List<String>
)

@Serializable data class Relations(
    val mariage: Marriage,
    val amitiesAVerifier: String,
    val ennemis: String,
    val territoire: String,
    val argent: String
)

@Serializable data class Marriage(val signesFavorables: List<String>, val ideal: String)
@Serializable data class Symbols(val couleurs: List<String>, val parfums: List<String>)

