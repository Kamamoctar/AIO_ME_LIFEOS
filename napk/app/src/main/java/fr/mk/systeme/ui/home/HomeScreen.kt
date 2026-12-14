package fr.mk.systeme.ui.home

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import fr.mk.systeme.data.DailyEntry
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters

@Composable
fun HomeScreen(viewModel: HomeViewModel) {
    val entry by viewModel.entry.collectAsStateWithLifecycle()
    var showCapture by remember { mutableStateOf(false) }
    val day = LocalDate.now()
    Scaffold(floatingActionButton = { FloatingActionButton(onClick = { showCapture = true }) { Icon(Icons.Default.Add, "Capturer une idée") } }) { padding ->
        Column(Modifier.padding(padding).padding(horizontal = 20.dp).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Spacer(Modifier.height(8.dp))
            Text(day.format(DateTimeFormatter.ofLocalizedDate(FormatStyle.FULL)), style = MaterialTheme.typography.titleMedium, color = MaterialTheme.colorScheme.primary)
            Text("Jour ${ChronoUnit.DAYS.between(day.with(TemporalAdjusters.firstDayOfYear()), day) + 1}/365", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold)
            Text("Ma curiosité est un don, ma constance est mon destin.", style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            PriorityCard(entry?.priority.orEmpty()) { text -> viewModel.update { it.copy(priority = text) } }
            Blocks(entry) { updated -> viewModel.update { updated } }
            Intuitions(entry) { updated -> viewModel.update { updated } }
            Energy(entry?.energy ?: 5) { energy -> viewModel.update { it.copy(energy = energy) } }
            Spacer(Modifier.height(84.dp))
        }
    }
    if (showCapture) IdeaCaptureDialog(onDismiss = { showCapture = false }) { title, reason -> viewModel.captureIdea(title, reason); showCapture = false }
}

@Composable private fun PriorityCard(priority: String, onSave: (String) -> Unit) {
    var draft by remember(priority) { mutableStateOf(priority) }
    Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {
        Column(Modifier.padding(18.dp)) {
            Text("PRIORITÉ UNIQUE", style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold)
            OutlinedTextField(draft, { draft = it; onSave(it) }, Modifier.fillMaxWidth(), placeholder = { Text("La seule chose qui compte aujourd’hui") }, singleLine = true)
        }
    }
}
@Composable private fun Blocks(entry: DailyEntry?, onUpdate: (DailyEntry) -> Unit) {
    val current = entry ?: DailyEntry(date = LocalDate.now().toString())
    Card { Column(Modifier.padding(16.dp)) {
        Text("LES 4 BLOCS", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        val blocks = listOf("Bloc 1 · Deep Work" to current.block1Done, "Bloc 2 · Opérations" to current.block2Done, "Bloc 3 · Connexion" to current.block3Done, "Bloc 4 · Exploration" to current.block4Done)
        blocks.forEachIndexed { index, (title, checked) -> Row(verticalAlignment = Alignment.CenterVertically) { Checkbox(checked, { done -> onUpdate(when (index) { 0 -> current.copy(block1Done = done); 1 -> current.copy(block2Done = done); 2 -> current.copy(block3Done = done); else -> current.copy(block4Done = done) }) }); Text(title) } }
    } }
}
@Composable private fun Intuitions(entry: DailyEntry?, onUpdate: (DailyEntry) -> Unit) {
    val current = entry ?: DailyEntry(date = LocalDate.now().toString())
    Card { Column(Modifier.padding(16.dp)) {
        Text("INTUITIONS DU MATIN", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
        listOf(current.intuition1, current.intuition2, current.intuition3).forEachIndexed { index, text ->
            var value by remember(text) { mutableStateOf(text) }
            OutlinedTextField(value, { value = it; onUpdate(when(index) { 0 -> current.copy(intuition1 = it); 1 -> current.copy(intuition2 = it); else -> current.copy(intuition3 = it) }) }, Modifier.fillMaxWidth(), placeholder = { Text("Intuition ${index + 1}") }, singleLine = true)
        }
    } }
}
@Composable private fun Energy(value: Int, onChange: (Int) -> Unit) = Card { Column(Modifier.padding(16.dp)) {
    Text("ÉNERGIE DU JOUR · $value/10", fontWeight = FontWeight.Bold)
    Slider(value.toFloat(), onValueChange = { onChange(it.toInt().coerceIn(1, 10)) }, valueRange = 1f..10f, steps = 8)
} }
@Composable private fun IdeaCaptureDialog(onDismiss: () -> Unit, onSave: (String, String) -> Unit) {
    var title by remember { mutableStateOf("") }; var reason by remember { mutableStateOf("") }
    AlertDialog(onDismissRequest = onDismiss, title = { Text("Capturer une idée") }, text = { Column(verticalArrangement = Arrangement.spacedBy(8.dp)) { OutlinedTextField(title, { title = it }, label = { Text("Idée") }); OutlinedTextField(reason, { reason = it }, label = { Text("Pourquoi elle m’excite") }) } }, confirmButton = { TextButton(enabled = title.isNotBlank(), onClick = { onSave(title, reason) }) { Text("Mettre en boîte") } }, dismissButton = { TextButton(onClick = onDismiss) { Text("Annuler") } })
}
