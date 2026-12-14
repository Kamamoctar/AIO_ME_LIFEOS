package com.monastre.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val DestinyPink = Color(0xFFF2A7BC)
val SkyBlue = Color(0xFF8ED6FF)
val DestinyBrown = Color(0xFF5C3A3D)
val DestinyGold = Color(0xFFFFCB69)
val DeepRed = Color(0xFF8B2432)

private val LightColors = lightColorScheme(
    primary = DestinyBrown,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFFFD9E2),
    secondary = Color(0xFF28627E),
    secondaryContainer = Color(0xFFC7E9FA),
    tertiary = Color(0xFF775A16),
    tertiaryContainer = Color(0xFFFFE08B),
    background = Color(0xFFFFF8F7),
    surface = Color(0xFFFFF8F7),
    error = DeepRed
)

private val DarkColors = darkColorScheme(
    primary = DestinyPink,
    onPrimary = Color(0xFF4A1223),
    primaryContainer = Color(0xFF633041),
    secondary = SkyBlue,
    secondaryContainer = Color(0xFF164B63),
    tertiary = DestinyGold,
    tertiaryContainer = Color(0xFF594300),
    background = Color(0xFF1A1113),
    surface = Color(0xFF1A1113),
    error = Color(0xFFFFB3B8)
)

@Composable
fun MonAstreTheme(darkTheme: Boolean = isSystemInDarkTheme(), content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = if (darkTheme) DarkColors else LightColors, content = content)
}
