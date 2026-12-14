package fr.mk.systeme.ui.theme

import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Ink = Color(0xFF111318)
val Surface = Color(0xFF1B1F27)
val DeepBlue = Color(0xFF88B8FF)
val MKGreen = Color(0xFF92D6A7)
val MKOrange = Color(0xFFFFB77C)

private val dark = darkColorScheme(primary = DeepBlue, secondary = MKGreen, tertiary = MKOrange, background = Ink, surface = Surface)
private val light = lightColorScheme(primary = Color(0xFF275EA5), secondary = Color(0xFF286A40), tertiary = Color(0xFF914E00))
@Composable fun SystemeMKTheme(darkMode: Boolean = true, content: @Composable () -> Unit) = MaterialTheme(colorScheme = if (darkMode) dark else light, content = content)
