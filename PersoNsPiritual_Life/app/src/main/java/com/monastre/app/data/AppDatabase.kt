package com.monastre.app.data

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "daily_checklist", primaryKeys = ["date", "key"])
data class DailyCheckEntity(
    val date: String,
    val key: String,
    val label: String,
    val kind: String,
    val checked: Boolean
)

@Entity(tableName = "grid_state")
data class GridStateEntity(
    @androidx.room.PrimaryKey val id: Int = 1,
    val json: String,
    val additionalRules: String = ""
)

@Entity(tableName = "ritual_checklist")
data class RitualCheckEntity(
    @androidx.room.PrimaryKey val item: String,
    val checked: Boolean
)

@Dao
interface MonAstreDao {
    @Query("SELECT * FROM daily_checklist WHERE date = :date ORDER BY kind, key")
    fun observeDaily(date: String): Flow<List<DailyCheckEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveDaily(item: DailyCheckEntity)

    @Query("SELECT * FROM grid_state WHERE id = 1")
    suspend fun loadGridState(): GridStateEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveGridState(state: GridStateEntity)

    @Query("SELECT * FROM ritual_checklist ORDER BY item")
    fun observeRitual(): Flow<List<RitualCheckEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveRitual(item: RitualCheckEntity)
}

@Database(
    entities = [DailyCheckEntity::class, GridStateEntity::class, RitualCheckEntity::class],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun dao(): MonAstreDao

    companion object {
        @Volatile private var instance: AppDatabase? = null

        fun get(context: Context): AppDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context, AppDatabase::class.java, "mon-astre.db")
                .fallbackToDestructiveMigration()
                .build().also { instance = it }
        }
    }
}

