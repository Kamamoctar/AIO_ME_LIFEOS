package com.zoneevolution.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.widget.RemoteViews;

public class EvolutionWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] appWidgetIds) {
        for (int id : appWidgetIds) updateWidget(context, manager, id);
    }

    public static void refreshAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        ComponentName component = new ComponentName(context, EvolutionWidgetProvider.class);
        int[] ids = manager.getAppWidgetIds(component);
        for (int id : ids) updateWidget(context, manager, id);
    }

    private static void updateWidget(Context context, AppWidgetManager manager, int id) {
        SharedPreferences prefs = context.getSharedPreferences("evolution_native", Context.MODE_PRIVATE);
        String title = prefs.getString("widgetTitle", "Choisis ton changement actuel");
        int xp = prefs.getInt("widgetXp", 0);
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.evolution_widget);
        views.setTextViewText(R.id.widget_action, title == null || title.isEmpty() ? "Choisis ton changement actuel" : title);
        views.setTextViewText(R.id.widget_xp, xp + " XP gagnés");
        Intent intent = new Intent(context, MainActivity.class);
        PendingIntent open = PendingIntent.getActivity(context, 3301, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        views.setOnClickPendingIntent(R.id.widget_root, open);
        manager.updateAppWidget(id, views);
    }
}
