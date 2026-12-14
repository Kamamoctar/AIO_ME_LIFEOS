package fr.mk.systeme.ui.home

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import fr.mk.systeme.data.DailyEntry
import fr.mk.systeme.data.MkRepository
import java.time.LocalDate
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

class HomeViewModel(private val repository: MkRepository) : ViewModel() {
    private val today = LocalDate.now()
    val entry = repository.daily(today).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
    fun update(transform: (DailyEntry) -> DailyEntry) = viewModelScope.launch {
        repository.saveDaily(transform(entry.value ?: DailyEntry(date = today.toString())))
    }
    fun captureIdea(title: String, excitement: String) = viewModelScope.launch { repository.captureIdea(title, excitement) }
    companion object {
        fun factory(repository: MkRepository) = object : ViewModelProvider.Factory {
            @Suppress("UNCHECKED_CAST") override fun <T : ViewModel> create(modelClass: Class<T>) = HomeViewModel(repository) as T
        }
    }
}
