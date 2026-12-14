package com.monastre.app

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AutoAwesome
import androidx.compose.material.icons.filled.CalendarMonth
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.HealthAndSafety
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.MoreHoriz
import androidx.compose.material.icons.filled.Notifications
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Schedule
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Spa
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Divider
import androidx.compose.material3.ElevatedCard
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.monastre.app.engine.DayProfile
import com.monastre.app.engine.Domain
import com.monastre.app.model.DestinyGrid
import com.monastre.app.ui.MainUiState
import com.monastre.app.ui.MonAstreViewModel
import com.monastre.app.ui.theme.DeepRed
import com.monastre.app.ui.theme.DestinyGold
import com.monastre.app.ui.theme.DestinyPink
import com.monastre.app.ui.theme.MonAstreTheme
import com.monastre.app.ui.theme.SkyBlue
import java.time.DayOfWeek
import java.time.Duration
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.YearMonth
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            val vm: MonAstreViewModel = viewModel()
            val state by vm.state.collectAsState()
            MonAstreTheme(darkTheme = state.settings.darkMode) {
                MonAstreRoot(state, vm)
            }
        }
    }
}

private data class Destination(val route: String, val label: String, val icon: androidx.compose.ui.graphics.vector.ImageVector)

@Composable
private fun MonAstreRoot(state: MainUiState, vm: MonAstreViewModel) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val nav = rememberNavController()
    val snack = remember { SnackbarHostState() }
    var explainNotifications by rememberSaveable {
        mutableStateOf(Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED)
    }
    val permissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    val importLauncher = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        uri?.let { runCatching { context.contentResolver.openInputStream(it)?.bufferedReader()?.use { reader -> reader.readText() } }.getOrNull()?.let(vm::importGrid) }
    }
    val exportLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        uri?.let { context.contentResolver.openOutputStream(it)?.bufferedWriter()?.use { writer -> writer.write(state.gridText) } }
    }
    val icsLauncher = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/calendar")) { uri ->
        uri?.let { context.contentResolver.openOutputStream(it)?.bufferedWriter()?.use { writer -> writer.write(buildIcs(state.grid)) } }
    }
    state.status?.let { message -> LaunchedEffect(message) { snack.showSnackbar(message); vm.clearStatus() } }

    if (explainNotifications) {
        AlertDialog(
            onDismissRequest = { explainNotifications = false },
            icon = { Icon(Icons.Default.Notifications, null) },
            title = { Text("Des rappels vraiment utiles") },
            text = { Text("Mon Astre utilise les notifications uniquement pour vos briefings, prières, alertes et Super Combos. Rien n'est envoyé hors du téléphone.") },
            confirmButton = { TextButton(onClick = {
                explainNotifications = false
                if (Build.VERSION.SDK_INT >= 33) permissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }) { Text("Autoriser") } },
            dismissButton = { TextButton(onClick = { explainNotifications = false }) { Text("Plus tard") } }
        )
    }

    val primary = listOf(
        Destination("today", "Aujourd'hui", Icons.Default.Home),
        Destination("calendar", "Calendrier", Icons.Default.CalendarMonth),
        Destination("planner", "Planifier", Icons.Default.AutoAwesome),
        Destination("spiritual", "Spirituel", Icons.Default.Spa),
        Destination("more", "Plus", Icons.Default.MoreHoriz)
    )
    val current by nav.currentBackStackEntryAsState()
    val route = current?.destination?.route ?: "today"
    Scaffold(
        topBar = { TopAppBar(title = { Column { Text("Mon Astre", fontWeight = FontWeight.Bold); Text("Guide spirituel — une boussole, pas un verdict.", style = MaterialTheme.typography.labelSmall) } }) },
        snackbarHost = { SnackbarHost(snack) },
        bottomBar = {
            NavigationBar {
                primary.forEach { destination ->
                    NavigationBarItem(
                        selected = route == destination.route || (route in setOf("health", "relations", "settings") && destination.route == "more"),
                        onClick = { nav.navigate(destination.route) { launchSingleTop = true; restoreState = true; popUpTo("today") { saveState = true } } },
                        icon = { Icon(destination.icon, destination.label) },
                        label = { Text(destination.label, maxLines = 1, style = MaterialTheme.typography.labelSmall) }
                    )
                }
            }
        }
    ) { padding ->
        if (state.grid == null) Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) { CircularProgressIndicator() }
        else NavHost(nav, startDestination = "today", modifier = Modifier.padding(padding)) {
            composable("today") { TodayScreen(state, vm) }
            composable("calendar") { CalendarScreen(state, vm) }
            composable("planner") { PlannerScreen(state, vm) }
            composable("spiritual") { SpiritualScreen(state, vm) }
            composable("more") { MoreScreen(nav) }
            composable("health") { HealthScreen(state.grid!!, state.selectedDate) }
            composable("relations") { RelationsScreen(state.grid!!) }
            composable("settings") {
                SettingsScreen(
                    state = state,
                    vm = vm,
                    onImport = { importLauncher.launch(arrayOf("application/json", "text/plain")) },
                    onExport = { exportLauncher.launch("mon-astre-grille.json") },
                    onExportIcs = { icsLauncher.launch("mon-astre-prieres.ics") },
                    onBattery = { openSetting(context, Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS) },
                    onExactAlarm = { openSetting(context, Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM) }
                )
            }
        }
    }
}

@Composable
private fun TodayScreen(state: MainUiState, vm: MonAstreViewModel) {
    val profile = state.profile ?: return
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(18.dp)) {
                ScoreRing(profile.globalScore)
                Column(Modifier.weight(1f)) {
                    Text(profile.verdict, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    Text(profile.dateTime.toLocalDate().format(DateTimeFormatter.ofPattern("EEEE d MMMM", Locale.FRENCH)).replaceFirstChar { it.uppercase() })
                    profile.activeChanceStage?.let { Text("Étape de chance active : ${it.first}–${it.last} ans", color = MaterialTheme.colorScheme.tertiary) }
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                VerdictCard("MATIN", state.morning, Modifier.weight(1f))
                VerdictCard("SOIR", state.evening, Modifier.weight(1f))
            }
        }
        if (profile.combos.isNotEmpty()) item {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                profile.combos.forEach { combo ->
                    Card(colors = CardDefaults.cardColors(containerColor = if (combo.positive) DestinyGold.copy(alpha = .35f) else DeepRed.copy(alpha = .22f))) {
                        Column(Modifier.padding(14.dp)) { Text(if (combo.positive) "⭐ ${combo.title}" else "🔴 ${combo.title}", fontWeight = FontWeight.Bold); Text(combo.explanation) }
                    }
                }
            }
        }
        item { SectionTitle("Scores par domaine") }
        items(profile.domainScores.toList()) { (domain, score) -> DomainScore(domain.label, score) }
        item { SectionTitle("FAIRE / ÉVITER") }
        items(profile.traces.take(6)) { trace ->
            val kind = if (trace.impacts.values.sum() >= 0) "FAIRE" else "ÉVITER"
            val key = "${trace.source}-${trace.message}".hashCode().toString()
            val checked = state.checklist.firstOrNull { it.key == key }?.checked ?: false
            Row(Modifier.fillMaxWidth().clickable { vm.setDaily(key, trace.message, kind, !checked) }, verticalAlignment = Alignment.CenterVertically) {
                Checkbox(checked, onCheckedChange = { vm.setDaily(key, trace.message, kind, it) })
                Column { Text("$kind — ${trace.message}"); Text("Source : ${trace.source}", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.secondary) }
            }
        }
        item {
            val difficult = profile.globalScore < 45
            AdviceCard(
                "Symboles du jour",
                if (profile.globalScore >= 75) "Couleurs : rose, bleu ciel et marron." else if (difficult) "Parfums : Muskou, Zanfran ou Mawaradi." else "Gardez une couleur du destin près de vous."
            )
        }
        item { SectionTitle("Règles actives et traçabilité") }
        items(profile.traces) { TraceCard(it.source, it.message) }
    }
}

@Composable private fun ScoreRing(score: Int) {
    val animated by animateFloatAsState(score / 100f, label = "score")
    Box(Modifier.size(126.dp), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            drawArc(Color.LightGray.copy(alpha = .35f), -90f, 360f, false, style = Stroke(12.dp.toPx(), cap = StrokeCap.Round))
            drawArc(if (score >= 70) DestinyPink else if (score >= 40) SkyBlue else DeepRed, -90f, 360f * animated, false, style = Stroke(12.dp.toPx(), cap = StrokeCap.Round))
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) { Text("$score", style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Black); Text("/100") }
    }
}

@Composable private fun VerdictCard(label: String, profile: DayProfile?, modifier: Modifier = Modifier) {
    ElevatedCard(modifier) { Column(Modifier.padding(14.dp)) { Text(label, style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.secondary); Text("${profile?.globalScore ?: 0}/100", fontWeight = FontWeight.Bold); Text(profile?.verdict.orEmpty(), style = MaterialTheme.typography.bodySmall) } }
}

@Composable private fun DomainScore(label: String, score: Int) {
    Column(Modifier.fillMaxWidth()) {
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) { Text(label); Text("$score", fontWeight = FontWeight.Bold) }
        Box(Modifier.fillMaxWidth().height(8.dp).background(Color.LightGray.copy(alpha = .35f), CircleShape)) {
            Box(Modifier.fillMaxWidth(score / 100f).height(8.dp).background(if (score >= 70) DestinyPink else if (score < 40) DeepRed else SkyBlue, CircleShape))
        }
    }
}

@Composable
private fun CalendarScreen(state: MainUiState, vm: MonAstreViewModel) {
    var month by rememberSaveable { mutableStateOf(YearMonth.from(state.selectedDate).toString()) }
    val yearMonth = YearMonth.parse(month)
    val grid = state.grid ?: return
    val engine = remember(grid) { com.monastre.app.engine.DestinyEngine(grid) }
    val days = remember(yearMonth, state.settings.birthDate, grid) {
        val blanks = yearMonth.atDay(1).dayOfWeek.value - 1
        List<LocalDate?>(blanks) { null } + (1..yearMonth.lengthOfMonth()).map { yearMonth.atDay(it) }
    }
    Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) {
            IconButton(onClick = { month = yearMonth.minusMonths(1).toString() }) { Icon(Icons.Default.ChevronLeft, "Mois précédent") }
            Text(yearMonth.format(DateTimeFormatter.ofPattern("MMMM yyyy", Locale.FRENCH)).replaceFirstChar { it.uppercase() }, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
            IconButton(onClick = { month = yearMonth.plusMonths(1).toString() }) { Icon(Icons.Default.ChevronRight, "Mois suivant") }
        }
        Row(Modifier.fillMaxWidth()) { listOf("L", "M", "M", "J", "V", "S", "D").forEach { Text(it, Modifier.weight(1f), textAlign = TextAlign.Center, fontWeight = FontWeight.Bold) } }
        LazyVerticalGrid(columns = GridCells.Fixed(7), modifier = Modifier.height((((days.size + 6) / 7) * 54).dp), userScrollEnabled = false) {
            items(days) { date ->
                if (date == null) Spacer(Modifier.size(52.dp)) else {
                    val score = engine.evaluate(date.atTime(10, 0), state.settings.birthDate).globalScore
                    val color = when { score >= 80 -> DestinyPink; score >= 60 -> DestinyGold; score < 40 -> DeepRed; else -> Color.Gray.copy(alpha = .35f) }
                    Box(Modifier.padding(3.dp).size(46.dp).background(color, CircleShape).clickable { vm.selectDate(date) }, contentAlignment = Alignment.Center) {
                        Text(date.dayOfMonth.toString(), color = if (score < 40) Color.White else Color.Black, fontWeight = if (date == state.selectedDate) FontWeight.Black else FontWeight.Normal)
                    }
                }
            }
        }
        Text("Courbe du mois", fontWeight = FontWeight.Bold)
        MonthCurve((1..yearMonth.lengthOfMonth()).map { engine.evaluate(yearMonth.atDay(it).atTime(10, 0), state.settings.birthDate).globalScore })
        state.profile?.let { p ->
            SectionTitle("${p.dateTime.toLocalDate().format(DateTimeFormatter.ofPattern("d MMMM", Locale.FRENCH))} — ${p.globalScore}/100")
            p.traces.forEach { TraceCard(it.source, it.message) }
        }
    }
}

@Composable private fun MonthCurve(scores: List<Int>) {
    Canvas(Modifier.fillMaxWidth().height(120.dp).background(MaterialTheme.colorScheme.secondaryContainer.copy(alpha = .35f), RoundedCornerShape(16.dp)).padding(12.dp)) {
        if (scores.size < 2) return@Canvas
        val step = size.width / (scores.size - 1)
        scores.zipWithNext().forEachIndexed { i, pair ->
            drawLine(DestinyPink, Offset(i * step, size.height * (1 - pair.first / 100f)), Offset((i + 1) * step, size.height * (1 - pair.second / 100f)), strokeWidth = 4.dp.toPx(), cap = StrokeCap.Round)
        }
    }
}

@Composable
private fun PlannerScreen(state: MainUiState, vm: MonAstreViewModel) {
    val intents = listOf("Investir", "Prêter", "Emprunter", "Signer", "Voyager loin", "Rendre visite à une autorité", "Décision importante", "Réconciliation", "Cérémonie")
    var selected by rememberSaveable { mutableStateOf(intents.first()) }
    var results by remember { mutableStateOf(vm.scan(selected)) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item { Text("Planificateur d'intention", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold); Text("Analyse locale des 45 prochains jours") }
        items(intents.chunked(3)) { row ->
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { row.forEach { intent -> AssistChip(onClick = { selected = intent; results = vm.scan(intent) }, label = { Text(intent) }, leadingIcon = if (selected == intent) ({ Icon(Icons.Default.CheckCircle, null, Modifier.size(18.dp)) }) else null) } }
        }
        item { Button(onClick = { results = vm.scan(selected) }, modifier = Modifier.fillMaxWidth()) { Text("Scanner pour : $selected") } }
        item { SectionTitle("Meilleures dates") }
        items(results.take(5)) { PlannerResult(it, best = true) }
        item { SectionTitle("Dates à éviter") }
        items(results.takeLast(5).reversed()) { PlannerResult(it, best = false) }
    }
}

@Composable private fun PlannerResult(profile: DayProfile, best: Boolean) {
    Card(colors = CardDefaults.cardColors(containerColor = if (best) DestinyGold.copy(alpha = .22f) else DeepRed.copy(alpha = .12f))) {
        Column(Modifier.padding(14.dp)) {
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(profile.dateTime.toLocalDate().format(DateTimeFormatter.ofPattern("EEE d MMM", Locale.FRENCH)).replaceFirstChar { it.uppercase() }, fontWeight = FontWeight.Bold)
                Text("${profile.globalScore}/100", fontWeight = FontWeight.Black)
            }
            profile.traces.take(2).forEach { Text("• ${it.message}", style = MaterialTheme.typography.bodySmall) }
            profile.hardBlocks.takeIf { it.isNotEmpty() }?.let { Text("Interdiction prioritaire : ${it.joinToString()}", color = MaterialTheme.colorScheme.error, fontWeight = FontWeight.Bold) }
        }
    }
}

@Composable
private fun SpiritualScreen(state: MainUiState, vm: MonAstreViewModel) {
    val grid = state.grid ?: return
    val now = LocalDateTime.now()
    var next = now.toLocalDate().atTime(16, 0)
    while (next.dayOfWeek != DayOfWeek.FRIDAY || !next.isAfter(now)) next = next.plusDays(1)
    val remaining = Duration.between(now, next)
    val checked = state.ritual.associate { it.item to it.checked }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item { AdviceCard("Prochain vendredi 16 h", "Dans ${remaining.toDays()} j ${remaining.toHours() % 24} h — prière et créneau du sacrifice réunis.") }
        item { SectionTitle("Prières hebdomadaires") }
        items(grid.spirituel.prieresHebdomadaires) { prayer -> TraceCard("${prayer.jour.replaceFirstChar { it.uppercase() }} • ${prayer.heure ?: state.settings.mondayPrayer}", prayer.texte) }
        item { SectionTitle("Sacrifice annuel") ; Text(grid.spirituel.sacrificeAnnuel.quand) }
        items(grid.spirituel.sacrificeAnnuel.elements) { element ->
            Row(Modifier.fillMaxWidth().clickable { vm.setRitual(element, !(checked[element] ?: false)) }, verticalAlignment = Alignment.CenterVertically) {
                Checkbox(checked[element] ?: false, onCheckedChange = { vm.setRitual(element, it) }); Text(element)
            }
        }
        item {
            val done = grid.spirituel.sacrificeAnnuel.elements.count { checked[it] == true }
            Text("Progression : $done / ${grid.spirituel.sacrificeAnnuel.elements.size}", fontWeight = FontWeight.Bold)
        }
        item { AdviceCard("Rythmes du mois", "Jeûnes : ${grid.spirituel.jeunes.joinToString()} • Veillées : ${grid.spirituel.veilles.joinToString()} • Aumônes : ${grid.spirituel.aumones.joinToString()}") }
    }
}

@Composable private fun MoreScreen(nav: NavHostController) {
    Column(Modifier.fillMaxSize().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Tous les espaces", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        MoreCard(Icons.Default.HealthAndSafety, "Santé & Alimentation", "Règles permanentes, saisonnières et vigilances") { nav.navigate("health") }
        MoreCard(Icons.Default.People, "Relations", "Compatibilité, entourage et territoire") { nav.navigate("relations") }
        MoreCard(Icons.Default.Settings, "Réglages", "Naissance, rappels, grille JSON et exports") { nav.navigate("settings") }
    }
}

@Composable private fun MoreCard(icon: androidx.compose.ui.graphics.vector.ImageVector, title: String, subtitle: String, click: () -> Unit) {
    ElevatedCard(Modifier.fillMaxWidth().clickable(onClick = click)) { Row(Modifier.padding(18.dp), verticalAlignment = Alignment.CenterVertically) { Icon(icon, null, Modifier.size(34.dp)); Spacer(Modifier.width(16.dp)); Column { Text(title, fontWeight = FontWeight.Bold); Text(subtitle, style = MaterialTheme.typography.bodySmall) } } }
}

@Composable private fun HealthScreen(grid: DestinyGrid, selectedDate: LocalDate) {
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item { Text("Santé & Alimentation", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold) }
        item { AdviceCard("Rappels permanents", grid.alimentation.reglesPermanentes.joinToString(" • ")) }
        item { AdviceCard("Tothème", grid.alimentation.totheme) }
        item { AdviceCard("Vendredi, samedi, dimanche", grid.alimentation.venSamDim) }
        if (selectedDate.dayOfMonth == 23) item { Card(colors = CardDefaults.cardColors(containerColor = DeepRed.copy(alpha = .18f))) { Text("Jour 23 : soupe uniquement — vigilance ventre.", Modifier.padding(16.dp), fontWeight = FontWeight.Bold) } }
        item { AdviceCard("Apaisement", grid.alimentation.apaisement) }
        item { AdviceCard("Vigilances", grid.alimentation.vigilances.joinToString(" • ")) }
    }
}

@Composable private fun RelationsScreen(grid: DestinyGrid) {
    var sign by rememberSaveable { mutableStateOf("") }
    val compatible = grid.relations.mariage.signesFavorables.any { it.equals(sign.trim(), ignoreCase = true) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { Text("Relations", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold) }
        item { OutlinedTextField(sign, { sign = it }, label = { Text("Signe à vérifier") }, modifier = Modifier.fillMaxWidth()) }
        if (sign.isNotBlank()) item { AdviceCard("Compatibilité", if (compatible) "$sign fait partie des signes favorables." else "$sign n'est pas dans la liste favorable ; cela invite au discernement, pas à un verdict.") }
        item { AdviceCard("Mariage", "Signes favorables : ${grid.relations.mariage.signesFavorables.joinToString()}\nProfil : ${grid.relations.mariage.ideal}") }
        item { AdviceCard("Prudence amicale", grid.relations.amitiesAVerifier) }
        item { AdviceCard("Entourage", grid.relations.ennemis) }
        item { AdviceCard("Territoire", grid.relations.territoire) }
        item { AdviceCard("Argent & proches", grid.relations.argent) }
    }
}

@Composable
private fun SettingsScreen(
    state: MainUiState,
    vm: MonAstreViewModel,
    onImport: () -> Unit,
    onExport: () -> Unit,
    onExportIcs: () -> Unit,
    onBattery: () -> Unit,
    onExactAlarm: () -> Unit
) {
    var birth by remember(state.settings.birthDate) { mutableStateOf(state.settings.birthDate?.toString().orEmpty()) }
    var monday by remember(state.settings.mondayPrayer) { mutableStateOf(state.settings.mondayPrayer) }
    var morning by remember(state.settings.morningBriefing) { mutableStateOf(state.settings.morningBriefing) }
    var evening by remember(state.settings.eveningBriefing) { mutableStateOf(state.settings.eveningBriefing) }
    var raw by remember(state.gridText) { mutableStateOf(TextFieldValue(state.gridText)) }
    var additional by remember(state.additionalRules) { mutableStateOf(state.additionalRules) }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { Text("Réglages", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold); Text("Toutes les données restent sur cet appareil.") }
        item {
            OutlinedTextField(birth, { birth = it }, label = { Text("Date de naissance (AAAA-MM-JJ)") }, modifier = Modifier.fillMaxWidth())
            FilledTonalButton(onClick = { vm.setBirthDate(runCatching { LocalDate.parse(birth) }.getOrNull()) }, modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) { Text("Enregistrer la naissance") }
        }
        item {
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) { Text("Mode sombre"); Switch(state.settings.darkMode, vm::setDarkMode) }
            Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.SpaceBetween) { Text("Notifications"); Switch(state.settings.notificationsEnabled, vm::setNotifications) }
        }
        item { SectionTitle("Horaires") }
        item {
            OutlinedTextField(monday, { monday = it }, label = { Text("Prière lundi (HH:mm)") }, modifier = Modifier.fillMaxWidth())
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(morning, { morning = it }, label = { Text("Matin") }, modifier = Modifier.weight(1f))
                OutlinedTextField(evening, { evening = it }, label = { Text("Soir") }, modifier = Modifier.weight(1f))
            }
            Button(onClick = { vm.setTimes(monday, morning, evening) }, modifier = Modifier.fillMaxWidth().padding(top = 6.dp)) { Text("Reprogrammer les rappels") }
        }
        item { OutlinedButton(onClick = onExactAlarm, modifier = Modifier.fillMaxWidth()) { Icon(Icons.Default.Schedule, null); Spacer(Modifier.width(8.dp)); Text("Autoriser les alarmes exactes") } }
        item { OutlinedButton(onClick = onBattery, modifier = Modifier.fillMaxWidth()) { Text("Fiabiliser : exemption batterie") } }
        item { SectionTitle("Grille éditable") }
        item { OutlinedTextField(raw, { raw = it }, label = { Text("grille.json") }, modifier = Modifier.fillMaxWidth().height(320.dp), textStyle = MaterialTheme.typography.bodySmall) }
        item { OutlinedTextField(additional, { additional = it }, label = { Text("Règles additionnelles libres") }, modifier = Modifier.fillMaxWidth(), minLines = 3) }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = { vm.saveGrid(raw.text, additional) }, modifier = Modifier.weight(1f)) { Text("Enregistrer") }
                OutlinedButton(onClick = vm::resetGrid, modifier = Modifier.weight(1f)) { Text("Restaurer") }
            }
        }
        item { Divider() }
        item { Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) { OutlinedButton(onClick = onImport, modifier = Modifier.weight(1f)) { Text("Importer JSON") }; OutlinedButton(onClick = onExport, modifier = Modifier.weight(1f)) { Text("Exporter JSON") } } }
        item { OutlinedButton(onClick = onExportIcs, modifier = Modifier.fillMaxWidth()) { Text("Exporter les prières (.ics)") } }
    }
}

@Composable private fun SectionTitle(text: String) { Text(text, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary) }

@Composable private fun TraceCard(source: String, message: String) {
    Card(Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = .55f))) {
        Column(Modifier.padding(12.dp)) { Text(message); Text("Source : $source", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.secondary) }
    }
}

@Composable private fun AdviceCard(title: String, message: String) {
    ElevatedCard(Modifier.fillMaxWidth()) { Column(Modifier.padding(16.dp)) { Text(title, fontWeight = FontWeight.Bold); Spacer(Modifier.height(4.dp)); Text(message) } }
}

private fun openSetting(context: android.content.Context, action: String) {
    val intent = Intent(action, Uri.parse("package:${context.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    runCatching { context.startActivity(intent) }.recoverCatching { context.startActivity(Intent(Settings.ACTION_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}

private fun buildIcs(grid: DestinyGrid?): String {
    if (grid == null) return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n"
    val dayCodes = mapOf("lundi" to "MO", "mardi" to "TU", "mercredi" to "WE", "jeudi" to "TH", "vendredi" to "FR")
    val events = grid.spirituel.prieresHebdomadaires.joinToString("") { prayer ->
        val time = (prayer.heure ?: "07:00").replace(":", "") + "00"
        val code = dayCodes[prayer.jour] ?: "MO"
        "BEGIN:VEVENT\r\nUID:monastre-${prayer.jour}@local\r\nDTSTART:20260907T$time\r\nRRULE:FREQ=WEEKLY;BYDAY=$code\r\nSUMMARY:${prayer.texte.replace("\n", " ")}\r\nDESCRIPTION:Mon Astre — rappel local\r\nEND:VEVENT\r\n"
    }
    return "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Mon Astre//FR\r\n$events\u001bEND:VCALENDAR\r\n".replace("\u001b", "")
}
