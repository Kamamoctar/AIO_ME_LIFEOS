package fr.mk.systeme.ui.features

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import fr.mk.systeme.data.*
import fr.mk.systeme.settings.SettingsRepository
import fr.mk.systeme.ui.home.HomeViewModel
import java.time.LocalDate
import java.time.YearMonth
import kotlinx.coroutines.launch

@Composable fun RitualsScreen(home: HomeViewModel) {
    val entry by home.entry.collectAsStateWithLifecycle()
    val day = entry ?: DailyEntry(LocalDate.now().toString())
    ScrollColumn("RITUELS") {
        Text("Une petite coche est une promesse tenue.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        RitualCard("Rituel du matin", listOf("Écriture intuitive (5 min)", "Relire la priorité du jour", "Mouvement physique (20 min)", "Pas de téléphone avant la fin"), day.morningChecks) { home.update { e -> e.copy(morningChecks = it) } }
        RitualCard("Rituel du soir", listOf("Journal Tête + Cœur", "Définir la priorité de demain", "Vider le mental sur papier", "Écrans OFF 30 min avant le coucher"), day.eveningChecks) { home.update { e -> e.copy(eveningChecks = it) } }
        JournalFields(day, home)
    }
}
@Composable private fun RitualCard(title: String, labels: List<String>, checks: String, onChange: (String) -> Unit) = Card { Column(Modifier.padding(16.dp)) {
    Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
    labels.forEachIndexed { index, label -> val checked = checks.getOrNull(index) == '1'; Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(checked, { value -> onChange(checks.padEnd(4, '0').mapIndexed { i, c -> if (i == index) if (value) '1' else '0' else c }.joinToString("")) }); Text(label) } }
} }
@Composable private fun JournalFields(day: DailyEntry, home: HomeViewModel) = Card { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
    Text("JOURNAL DU SOIR", fontWeight = FontWeight.Bold)
    JournalField(day.headJournal, "Tête") { text -> home.update { entry -> entry.copy(headJournal = text) } }
    JournalField(day.heartJournal, "Cœur") { text -> home.update { entry -> entry.copy(heartJournal = text) } }
    JournalField(day.mindDump, "Vider le mental") { text -> home.update { entry -> entry.copy(mindDump = text) } }
} }
@Composable private fun JournalField(initial: String, label: String, update: (String) -> Unit) { var value by remember(initial) { mutableStateOf(initial) }; OutlinedTextField(value, { value = it; update(it) }, Modifier.fillMaxWidth(), label = { Text(label) }, minLines = 2) }

@Composable fun IdeasScreen(repository: MkRepository) {
    val scope = rememberCoroutineScope(); val ideas by repository.ideas().collectAsStateWithLifecycle(emptyList()); var warning by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) { repository.refreshIdeaLocks() }
    ScrollColumn("BOÎTE À IDÉES") {
        AssistChip({}, label = { Text("${ideas.size} idée(s) en attente") })
        Text("Chaque idée reste verrouillée jusqu’au premier jour du mois suivant.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        ideas.forEach { idea -> Card { Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(idea.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
            if (idea.excitement.isNotBlank()) Text(idea.excitement)
            val unlocked = idea.status != IdeaStatus.LOCKED
            Text(if (unlocked) "PRÊTE POUR LE TRI" else "🔒 Verrouillée jusqu’au ${idea.unlockDate}", color = if (unlocked) MaterialTheme.colorScheme.secondary else MaterialTheme.colorScheme.onSurfaceVariant)
            Row { TextButton(enabled = unlocked, onClick = { scope.launch { if (!repository.launchIdea(idea)) warning = true } }) { Text("Lancer cette idée") }; IconButton({ scope.launch { repository.deleteIdea(idea.id) } }) { Icon(Icons.Default.Delete, "Supprimer") } }
        } } }
        if (warning) Text("Les 3 emplacements sont occupés : une idée ne peut pas devenir projet.", color = MaterialTheme.colorScheme.error)
    }
}

@Composable fun ProjectsScreen(repository: MkRepository) {
    val scope = rememberCoroutineScope(); val projects by repository.activeProjects().collectAsStateWithLifecycle(emptyList()); var name by remember { mutableStateOf("") }; var warning by remember { mutableStateOf(false) }
    ScrollColumn("LES 3 PROJETS") {
        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer)) { Text("⛔ ZONE INTERDITE · lancer un 4e projet", Modifier.padding(16.dp), fontWeight = FontWeight.Bold) }
        Text("${projects.size}/3 emplacements actifs", style = MaterialTheme.typography.titleMedium)
        projects.forEach { project -> ProjectCard(project) { scope.launch { repository.saveProject(it) } } }
        OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth(), label = { Text("Nouveau projet") }, singleLine = true)
        Button(enabled = name.isNotBlank(), onClick = { scope.launch { if (repository.addProject(name)) name = "" else warning = true } }) { Text("Ajouter dans un emplacement") }
        if (warning) Text("Règle R1 : un projet doit d’abord sortir. Va au bilan mensuel.", color = MaterialTheme.colorScheme.error)
    }
}
@Composable private fun ProjectCard(project: Project, save: (Project) -> Unit) { var step by remember(project.nextStep) { mutableStateOf(project.nextStep) }; var progress by remember(project.progress) { mutableFloatStateOf(project.progress.toFloat()) }; Card { Column(Modifier.padding(16.dp)) { Text(project.name, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold); Text("Avancement ${progress.toInt()} %"); Slider(progress, { progress = it; save(project.copy(progress = it.toInt(), nextStep = step)) }, valueRange = 0f..100f); OutlinedTextField(step, { step = it; save(project.copy(progress = progress.toInt(), nextStep = it)) }, Modifier.fillMaxWidth(), label = { Text("Prochaine étape") }); TextButton({ save(project.copy(state = ProjectState.COMPLETED, finishedAt = System.currentTimeMillis())) }) { Text("Terminer") } } } }

@Composable fun SaturnScreen(repository: MkRepository) {
    val scope = rememberCoroutineScope(); val contract by repository.contract().collectAsStateWithLifecycle(null); val current = contract ?: SaturnContract(); var fields by remember(current) { mutableStateOf(listOf(current.engagement1, current.engagement2, current.engagement3, current.engagement4, current.engagement5)) }
    ScrollColumn("CONTRAT SATURNE") {
        Text("Cinq engagements pour une décennie.", color = MaterialTheme.colorScheme.onSurfaceVariant)
        fields.forEachIndexed { index, text -> OutlinedTextField(text, { v -> fields = fields.toMutableList().also { it[index] = v } }, Modifier.fillMaxWidth(), label = { Text("Engagement ${index + 1}") }) }
        Button(onClick = { scope.launch { repository.saveContract(SaturnContract(engagement1 = fields[0], engagement2 = fields[1], engagement3 = fields[2], engagement4 = fields[3], engagement5 = fields[4], signedAt = current.signedAt ?: System.currentTimeMillis(), signaturePath = current.signaturePath)) } }) { Text(if (current.signedAt == null) "Signer le contrat" else "Enregistrer") }
        if (current.signedAt != null) Text("Signé. Relisez-le le premier de chaque mois.")
        OutlinedTextField("", {}, Modifier.fillMaxWidth(), label = { Text("Mes actions ce mois-ci m’en rapprochent-elles ?") }, minLines = 3)
    }
}

@Composable fun ReviewsScreen(repository: MkRepository) { ScrollColumn("BILANS") { Text("Le bilan hebdomadaire revient le dimanche. Le bilan mensuel est le seul lieu de sortie d’un projet."); ReviewForm(repository) } }
@Composable private fun ReviewForm(repository: MkRepository) { val scope = rememberCoroutineScope(); var percent by remember { mutableFloatStateOf(50f) }; var distraction by remember { mutableStateOf("") }; var adjustment by remember { mutableStateOf("") }; Card { Column(Modifier.padding(16.dp)) { Text("Bilan hebdomadaire", fontWeight = FontWeight.Bold); Text("Priorités accomplies : ${percent.toInt()}%"); Slider(percent, { percent = it }, valueRange = 0f..100f); JournalField(distraction, "Ce qui m’a dispersé") { distraction = it }; JournalField(adjustment, "Ajustement semaine suivante") { adjustment = it }; Button({ scope.launch { repository.saveWeekly(WeeklyReview(weekOf = LocalDate.now().toString(), priorityPercent = percent.toInt(), distractions = distraction, adjustment = adjustment, averageEnergy = 5, satisfaction = 5, celebration = "")) } }) { Text("Enregistrer le bilan") } } } }

@Composable fun ChallengeScreen(repository: MkRepository) { ScrollColumn("DÉFI 30 JOURS") { Text("Objectif : 21 pages quotidiennes remplies sur 30."); val checked = remember { mutableStateListOf<Boolean>().apply { repeat(30) { add(false) } } }; Text("${checked.count { it }}/30 · 🔥 série à construire", style = MaterialTheme.typography.headlineSmall); Column(verticalArrangement = Arrangement.spacedBy(4.dp)) { (0 until 30).toList().chunked(5).forEach { row -> Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) { row.forEach { i -> FilterChip(checked[i], { checked[i] = !checked[i] }, label = { Text((i + 1).toString()) }) } } } }; LinearProgressIndicator((checked.count { it } / 21f).coerceAtMost(1f), Modifier.fillMaxWidth()); if (checked.count { it } >= 21) Text("🎉 21 jours atteints — constance validée !", color = MaterialTheme.colorScheme.secondary) } }

@Composable fun SettingsScreen(settings: SettingsRepository) { val state by settings.settings.collectAsStateWithLifecycle(initialValue = fr.mk.systeme.settings.MkSettings()); val scope = rememberCoroutineScope(); ScrollColumn("RÉGLAGES") { Row(verticalAlignment = Alignment.CenterVertically) { Text("Mode sombre", Modifier.weight(1f)); Switch(state.darkMode, { scope.launch { settings.setDarkMode(it) } }) }; Text("Rappels : matin 05:45 · soir 21:15", style = MaterialTheme.typography.titleMedium); Text("Les sons personnalisés et l’export JSON/CSV sont prévus dans la prochaine tranche d’intégration.", color = MaterialTheme.colorScheme.onSurfaceVariant) } }

@Composable private fun ScrollColumn(title: String, content: @Composable ColumnScope.() -> Unit) = Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) { Text(title, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold); content() }
