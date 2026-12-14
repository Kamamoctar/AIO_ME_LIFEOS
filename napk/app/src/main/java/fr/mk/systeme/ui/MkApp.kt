package fr.mk.systeme.ui

import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.Assignment
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import fr.mk.systeme.data.MkRepository
import fr.mk.systeme.settings.SettingsRepository
import fr.mk.systeme.ui.features.*
import fr.mk.systeme.ui.home.HomeScreen
import fr.mk.systeme.ui.home.HomeViewModel
import fr.mk.systeme.ui.theme.SystemeMKTheme
import kotlinx.coroutines.launch

private enum class Destination(val label: String) { TODAY("Aujourd’hui"), RITUALS("Rituels"), IDEAS("Idées"), PROJECTS("Projets"), SATURN("Saturne"), REVIEWS("Bilans"), CHALLENGE("Défi"), SETTINGS("Réglages") }
@OptIn(ExperimentalMaterial3Api::class)
@Composable fun MkApp(repository: MkRepository, settingsRepository: SettingsRepository) {
    val settings by settingsRepository.settings.collectAsStateWithLifecycle(initialValue = fr.mk.systeme.settings.MkSettings())
    val scope = rememberCoroutineScope()
    var destination by rememberSaveable { mutableStateOf(Destination.TODAY) }
    val home: HomeViewModel = viewModel(factory = HomeViewModel.factory(repository))
    SystemeMKTheme(settings.darkMode) {
        if (!settings.onboardingDone) { OnboardingScreen { scope.launch { settingsRepository.completeOnboarding() } }; return@SystemeMKTheme }
        Scaffold(topBar = { var open by remember { mutableStateOf(false) }; CenterAlignedTopAppBar(title = { Text("SYSTÈME MK") }, actions = { IconButton({ open = true }) { Icon(Icons.Default.MoreVert, "Plus") }; DropdownMenu(open, { open = false }) { listOf(Destination.SATURN, Destination.REVIEWS, Destination.CHALLENGE, Destination.SETTINGS).forEach { d -> DropdownMenuItem({ Text(d.label) }, onClick = { destination = d; open = false }) } } }) }, bottomBar = {
            NavigationBar { listOf(Destination.TODAY to Icons.Default.Home, Destination.RITUALS to Icons.Default.CheckCircle, Destination.IDEAS to Icons.Default.Lightbulb, Destination.PROJECTS to Icons.AutoMirrored.Filled.Assignment).forEach { (d, icon) -> NavigationBarItem(destination == d, { destination = d }, { Icon(icon, d.label) }, label = { Text(d.label) }) } }
        }) { padding ->
            Surface(Modifier.padding(padding)) { when (destination) {
                Destination.TODAY -> HomeScreen(home)
                Destination.RITUALS -> RitualsScreen(home)
                Destination.IDEAS -> IdeasScreen(repository)
                Destination.PROJECTS -> ProjectsScreen(repository)
                Destination.SATURN -> SaturnScreen(repository)
                Destination.REVIEWS -> ReviewsScreen(repository)
                Destination.CHALLENGE -> ChallengeScreen(repository)
                Destination.SETTINGS -> SettingsScreen(settingsRepository)
            } }
        }
    }
}
