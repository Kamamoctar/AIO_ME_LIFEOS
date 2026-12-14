package fr.mk.systeme.ui

import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp

/** A short, offline first-run guide; no account or permission is needed to use the journal. */
@Composable fun OnboardingScreen(onFinish: () -> Unit) {
    var page by rememberSaveable { mutableIntStateOf(0) }
    val pages = listOf(
        "Bienvenue dans Système MK" to "Une application privée, locale et conçue pour la constance.",
        "Une seule priorité" to "Chaque matin, choisissez la chose essentielle puis avancez par quatre blocs.",
        "Protéger votre attention" to "Capturez vos idées : elles resteront verrouillées jusqu’au prochain mois. Trois projets maximum."
    )
    Scaffold { padding -> Column(Modifier.fillMaxSize().padding(padding).padding(28.dp), verticalArrangement = Arrangement.Center, horizontalAlignment = Alignment.CenterHorizontally) {
        Text("${page + 1}/3", color = MaterialTheme.colorScheme.primary)
        Spacer(Modifier.height(24.dp)); Text(pages[page].first, style = MaterialTheme.typography.headlineMedium, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center); Spacer(Modifier.height(16.dp)); Text(pages[page].second, style = MaterialTheme.typography.bodyLarge, textAlign = TextAlign.Center); Spacer(Modifier.height(38.dp))
        Button(onClick = { if (page < 2) page++ else onFinish() }) { Text(if (page < 2) "Continuer" else "Commencer") }
    } }
}
