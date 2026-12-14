package fr.mk.systeme.data

import androidx.room.Entity
import androidx.room.PrimaryKey

/** One record per calendar day: the heart of the offline journal. */
@Entity(tableName = "daily_entries")
data class DailyEntry(
    @PrimaryKey val date: String,
    val priority: String = "",
    val block1Done: Boolean = false,
    val block2Done: Boolean = false,
    val block3Done: Boolean = false,
    val block4Done: Boolean = false,
    val intuition1: String = "",
    val intuition2: String = "",
    val intuition3: String = "",
    val energy: Int = 5,
    val morningChecks: String = "0000",
    val eveningChecks: String = "0000",
    val headJournal: String = "",
    val heartJournal: String = "",
    val mindDump: String = ""
)

@Entity(tableName = "ideas")
data class Idea(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val title: String,
    val excitement: String = "",
    val createdAt: Long = System.currentTimeMillis(),
    /** yyyy-MM-dd: start of the following month, when it may be launched. */
    val unlockDate: String,
    val status: IdeaStatus = IdeaStatus.LOCKED
)
enum class IdeaStatus { LOCKED, AVAILABLE, LAUNCHED, KEPT }

@Entity(tableName = "projects")
data class Project(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val progress: Int = 0,
    val nextStep: String = "",
    val state: ProjectState = ProjectState.ACTIVE,
    val createdAt: Long = System.currentTimeMillis(),
    val finishedAt: Long? = null
)
enum class ProjectState { ACTIVE, COMPLETED, ABANDONED }

@Entity(tableName = "saturn_contract")
data class SaturnContract(
    @PrimaryKey val id: Int = 1,
    val engagement1: String = "",
    val engagement2: String = "",
    val engagement3: String = "",
    val engagement4: String = "",
    val engagement5: String = "",
    val signedAt: Long? = null,
    /** Stored as SVG-like path points only; no image or cloud upload. */
    val signaturePath: String = ""
)

@Entity(tableName = "saturn_reviews")
data class SaturnReview(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val month: String,
    val answer: String,
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "weekly_reviews")
data class WeeklyReview(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val weekOf: String,
    val priorityPercent: Int,
    val distractions: String,
    val adjustment: String,
    val averageEnergy: Int,
    val satisfaction: Int,
    val celebration: String
)

@Entity(tableName = "monthly_reviews")
data class MonthlyReview(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val month: String,
    val projectProgress: String,
    val financialGoalPercent: Int,
    val keyRelationships: String,
    val notes: String
)
