package fr.mk.systeme.data

import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.flow.Flow

class MkRepository(private val dao: MkDao) {
    fun daily(date: LocalDate) = dao.daily(date.toString())
    suspend fun saveDaily(entry: DailyEntry) = dao.saveDaily(entry)
    fun ideas(): Flow<List<Idea>> = dao.ideas()
    suspend fun captureIdea(title: String, excitement: String) {
        val unlock = YearMonth.now().plusMonths(1).atDay(1).toString()
        dao.insertIdea(Idea(title = title.trim(), excitement = excitement.trim(), unlockDate = unlock))
    }
    suspend fun refreshIdeaLocks() = dao.unlockIdeas(LocalDate.now().toString())
    suspend fun decideIdea(id: Long, status: IdeaStatus) = dao.updateIdeaStatus(id, status)
    /** The only path from an idea to a project: it enforces the three-project rule. */
    suspend fun launchIdea(idea: Idea): Boolean {
        if (dao.activeProjectCount() >= 3) return false
        dao.insertProject(Project(name = idea.title))
        dao.updateIdeaStatus(idea.id, IdeaStatus.LAUNCHED)
        return true
    }
    suspend fun deleteIdea(id: Long) = dao.deleteIdea(id)
    fun activeProjects() = dao.activeProjects()
    fun pastProjects() = dao.pastProjects()
    suspend fun addProject(name: String): Boolean {
        if (dao.activeProjectCount() >= 3) return false
        dao.insertProject(Project(name = name)); return true
    }
    suspend fun saveProject(project: Project) = dao.saveProject(project)
    fun contract() = dao.contract()
    suspend fun saveContract(contract: SaturnContract) = dao.saveContract(contract)
    fun weeklyReviews() = dao.weeklyReviews()
    suspend fun saveWeekly(review: WeeklyReview) = dao.insertWeekly(review)
    fun monthlyReviews() = dao.monthlyReviews()
    suspend fun saveMonthly(review: MonthlyReview) = dao.insertMonthly(review)
    suspend fun exportEntries() = dao.allDaily()
}
