package fr.mk.systeme.data

import androidx.room.TypeConverter

class RoomConverters {
    @TypeConverter fun fromIdeaStatus(value: IdeaStatus) = value.name
    @TypeConverter fun toIdeaStatus(value: String) = IdeaStatus.valueOf(value)
    @TypeConverter fun fromProjectState(value: ProjectState) = value.name
    @TypeConverter fun toProjectState(value: String) = ProjectState.valueOf(value)
}
