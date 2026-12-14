package com.zoneevolution.app;

import android.Manifest;
import android.app.Activity;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Calendar;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final int REQUEST_CREATE_BACKUP = 7301;
    private static final int REQUEST_NOTIFICATIONS = 7302;
    private static final int REQUEST_OPEN_BACKUP = 7303;
    private static final String REMINDER_CHANNEL = "evolution_reminder";
    private WebView webView;
    private String pendingBackup;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(19, 42, 67));
        getWindow().setNavigationBarColor(Color.rgb(19, 42, 67));
        webView = new WebView(this);
        webView.setBackgroundColor(Color.rgb(244, 247, 248));
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(false);
        settings.setBuiltInZoomControls(false);
        settings.setDisplayZoomControls(false);
        settings.setTextZoom(100);
        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient());
        webView.addJavascriptInterface(new NativeBridge(this), "AndroidBridge");
        webView.loadUrl("file:///android_asset/index.html");
        setContentView(webView);
    }

    @Override
    public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (resultCode != RESULT_OK || data == null) return;
        if (requestCode == REQUEST_OPEN_BACKUP) {
            importBackupFile(data.getData());
            return;
        }
        if (requestCode != REQUEST_CREATE_BACKUP || pendingBackup == null) return;
        Uri uri = data.getData();
        if (uri == null) return;
        try {
            OutputStream stream = getContentResolver().openOutputStream(uri);
            if (stream == null) throw new IllegalStateException("Flux indisponible");
            stream.write(pendingBackup.getBytes(StandardCharsets.UTF_8));
            stream.flush();
            stream.close();
            Toast.makeText(this, "Sauvegarde JSON enregistrée", Toast.LENGTH_SHORT).show();
        } catch (Exception error) {
            Toast.makeText(this, "Impossible d’enregistrer la sauvegarde", Toast.LENGTH_LONG).show();
        } finally {
            pendingBackup = null;
        }
    }

    private void createBackupFile(String payload) {
        pendingBackup = payload;
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        intent.putExtra(Intent.EXTRA_TITLE, "zone-evolution-sauvegarde.json");
        startActivityForResult(intent, REQUEST_CREATE_BACKUP);
    }

    private void openBackupFile() {
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType("application/json");
        startActivityForResult(intent, REQUEST_OPEN_BACKUP);
    }

    private void importBackupFile(Uri uri) {
        if (uri == null) return;
        try {
            InputStream stream = getContentResolver().openInputStream(uri);
            if (stream == null) throw new IllegalStateException("Flux indisponible");
            ByteArrayOutputStream output = new ByteArrayOutputStream();
            byte[] buffer = new byte[8192];
            int read;
            while ((read = stream.read(buffer)) != -1) output.write(buffer, 0, read);
            stream.close();
            String payload = new String(output.toByteArray(), StandardCharsets.UTF_8);
            webView.evaluateJavascript("window.receiveNativeImport(" + JSONObject.quote(payload) + ")", null);
        } catch (Exception error) {
            Toast.makeText(this, "Impossible de lire cette sauvegarde", Toast.LENGTH_LONG).show();
        }
    }

    private void configureReminder(int hour, int minute, boolean enabled, String actionTitle, String daysCsv) {
        createReminderChannel(this);
        if (enabled && Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS);
        }
        scheduleReminder(this, hour, minute, enabled, actionTitle, daysCsv);
        Toast.makeText(this, enabled ? "Rappel planifié" : "Rappel désactivé", Toast.LENGTH_SHORT).show();
    }

    public static void createReminderChannel(Context context) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager manager = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        NotificationChannel channel = new NotificationChannel(REMINDER_CHANNEL, "Rappel d’évolution", NotificationManager.IMPORTANCE_DEFAULT);
        channel.setDescription("Rappel de l’action en cours");
        manager.createNotificationChannel(channel);
    }

    public static void scheduleReminder(Context context, int hour, int minute, boolean enabled, String actionTitle, String daysCsv) {
        String normalizedDays = daysCsv == null || daysCsv.isEmpty() ? "1,2,3,4,5,6,7" : daysCsv;
        context.getSharedPreferences("evolution_native", MODE_PRIVATE).edit()
            .putBoolean("enabled", enabled).putInt("hour", hour).putInt("minute", minute)
            .putString("actionTitle", actionTitle == null ? "" : actionTitle)
            .putString("days", normalizedDays).apply();
        Intent intent = new Intent(context, ReminderReceiver.class);
        PendingIntent pending = PendingIntent.getBroadcast(context, 2201, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarm = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        alarm.cancel(pending);
        if (!enabled) return;
        Set<Integer> days = new HashSet<Integer>();
        for (String value : normalizedDays.split(",")) {
            try { days.add(Integer.parseInt(value.trim())); } catch (Exception ignored) {}
        }
        Calendar now = Calendar.getInstance();
        Calendar next = null;
        for (int offset = 0; offset <= 7; offset++) {
            Calendar candidate = (Calendar) now.clone();
            candidate.add(Calendar.DAY_OF_YEAR, offset);
            candidate.set(Calendar.HOUR_OF_DAY, hour);
            candidate.set(Calendar.MINUTE, minute);
            candidate.set(Calendar.SECOND, 0);
            candidate.set(Calendar.MILLISECOND, 0);
            int androidDay = candidate.get(Calendar.DAY_OF_WEEK);
            int isoDay = androidDay == Calendar.SUNDAY ? 7 : androidDay - 1;
            if (days.contains(isoDay) && candidate.getTimeInMillis() > System.currentTimeMillis()) {
                next = candidate;
                break;
            }
        }
        if (next != null) alarm.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), pending);
    }

    public static class NativeBridge {
        private final MainActivity activity;
        NativeBridge(MainActivity activity) { this.activity = activity; }

        @JavascriptInterface
        public String loadState() {
            StateDatabase database = new StateDatabase(activity);
            try {
                String payload = database.loadState();
                return payload == null ? "" : payload;
            } finally {
                database.close();
            }
        }

        @JavascriptInterface
        public void saveState(String payload, String activeTitle, int xp) {
            StateDatabase database = new StateDatabase(activity);
            try { database.saveState(payload); } finally { database.close(); }
            activity.getSharedPreferences("evolution_native", MODE_PRIVATE).edit()
                .putString("widgetTitle", activeTitle == null ? "" : activeTitle)
                .putInt("widgetXp", xp).apply();
            EvolutionWidgetProvider.refreshAll(activity);
        }

        @JavascriptInterface
        public void exportBackup(final String payload) {
            activity.runOnUiThread(new Runnable() { @Override public void run() { activity.createBackupFile(payload); } });
        }

        @JavascriptInterface
        public void openBackupFile() {
            activity.runOnUiThread(new Runnable() { @Override public void run() { activity.openBackupFile(); } });
        }

        @JavascriptInterface
        public void scheduleReminder(final int hour, final int minute, final boolean enabled, final String actionTitle, final String daysCsv) {
            activity.runOnUiThread(new Runnable() { @Override public void run() { activity.configureReminder(hour, minute, enabled, actionTitle, daysCsv); } });
        }

        @JavascriptInterface
        public void shareBackup(final String payload) {
            activity.runOnUiThread(new Runnable() {
                @Override public void run() {
                    Intent intent = new Intent(Intent.ACTION_SEND);
                    intent.setType("application/json");
                    intent.putExtra(Intent.EXTRA_SUBJECT, "Sauvegarde Zone d’Évolution");
                    intent.putExtra(Intent.EXTRA_TEXT, payload);
                    activity.startActivity(Intent.createChooser(intent, "Partager la sauvegarde"));
                }
            });
        }

        @JavascriptInterface
        public void copyBackup(final String payload) {
            activity.runOnUiThread(new Runnable() {
                @Override public void run() {
                    ClipboardManager clipboard = (ClipboardManager) activity.getSystemService(Context.CLIPBOARD_SERVICE);
                    clipboard.setPrimaryClip(ClipData.newPlainText("Sauvegarde Zone d’Évolution", payload));
                    Toast.makeText(activity, "Sauvegarde copiée", Toast.LENGTH_SHORT).show();
                }
            });
        }

        @JavascriptInterface
        public void haptic() {
            activity.runOnUiThread(new Runnable() {
                @Override public void run() {
                    Vibrator vibrator = (Vibrator) activity.getSystemService(Context.VIBRATOR_SERVICE);
                    if (vibrator != null && vibrator.hasVibrator()) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) vibrator.vibrate(VibrationEffect.createOneShot(35, VibrationEffect.DEFAULT_AMPLITUDE));
                        else vibrator.vibrate(35);
                    }
                }
            });
        }
    }
}
