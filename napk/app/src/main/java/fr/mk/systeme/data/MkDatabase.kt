package fr.mk.systeme.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverters

@Database(entities = [DailyEntry::class, Idea::class, Project::class, SaturnContract::class, SaturnReview::class, WeeklyReview::class, MonthlyReview::class], version = 1, exportSchema = true)
@TypeConverters(RoomConverters::class)
abstract class MkDatabase : RoomDatabase() {
    abstract fun dao(): MkDao
    companion object {
        @Volatile private var instance: MkDatabase? = null
        fun get(context: Context): MkDatabase = instance ?: synchronized(this) {
            instance ?: Room.databaseBuilder(context.applicationContext, MkDatabase::class.java, "systeme_mk.db").build().also { instance = it }
        }
    }
}
