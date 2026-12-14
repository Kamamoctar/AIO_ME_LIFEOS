package fr.mk.systeme.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import kotlinx.coroutines.flow.Flow

@Dao
interface MkDao {
    @Query("SELECT * FROM daily_entries WHERE date = :date") fun daily(date: String): Flow<DailyEntry?>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun saveDaily(entry: DailyEntry)
    @Query("SELECT * FROM daily_entries ORDER BY date DESC") suspend fun allDaily(): List<DailyEntry>

    @Query("SELECT * FROM ideas WHERE status NOT IN ('LAUNCHED') ORDER BY createdAt DESC") fun ideas(): Flow<List<Idea>>
    @Insert suspend fun insertIdea(idea: Idea): Long
    @Query("UPDATE ideas SET status = :status WHERE id = :id") suspend fun updateIdeaStatus(id: Long, status: IdeaStatus)
    @Query("DELETE FROM ideas WHERE id = :id") suspend fun deleteIdea(id: Long)
    @Query("UPDATE ideas SET status = 'AVAILABLE' WHERE unlockDate <= :today AND status = 'LOCKED'") suspend fun unlockIdeas(today: String)

    @Query("SELECT * FROM projects WHERE state = 'ACTIVE' ORDER BY createdAt") fun activeProjects(): Flow<List<Project>>
    @Query("SELECT COUNT(*) FROM projects WHERE state = 'ACTIVE'") suspend fun activeProjectCount(): Int
    @Query("SELECT * FROM projects WHERE state != 'ACTIVE' ORDER BY finishedAt DESC") fun pastProjects(): Flow<List<Project>>
    @Insert suspend fun insertProject(project: Project): Long
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun saveProject(project: Project)

    @Query("SELECT * FROM saturn_contract WHERE id = 1") fun contract(): Flow<SaturnContract?>
    @Insert(onConflict = OnConflictStrategy.REPLACE) suspend fun saveContract(contract: SaturnContract)
    @Insert suspend fun insertSaturnReview(review: SaturnReview)
    @Query("SELECT * FROM weekly_reviews ORDER BY weekOf DESC") fun weeklyReviews(): Flow<List<WeeklyReview>>
    @Insert suspend fun insertWeekly(review: WeeklyReview)
    @Query("SELECT * FROM monthly_reviews ORDER BY month DESC") fun monthlyReviews(): Flow<List<MonthlyReview>>
    @Insert suspend fun insertMonthly(review: MonthlyReview)
}
