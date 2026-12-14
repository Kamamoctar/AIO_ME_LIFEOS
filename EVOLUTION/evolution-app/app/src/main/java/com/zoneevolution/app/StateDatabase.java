package com.zoneevolution.app;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;

public class StateDatabase extends SQLiteOpenHelper {
    private static final String DATABASE_NAME = "evolution.db";
    private static final int DATABASE_VERSION = 1;

    public StateDatabase(Context context) {
        super(context, DATABASE_NAME, null, DATABASE_VERSION);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE app_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        // Première version du schéma. Les futures migrations seront ajoutées ici.
    }

    public String loadState() {
        Cursor cursor = getReadableDatabase().query("app_state", new String[]{"payload"}, "id = 1", null, null, null, null);
        try {
            return cursor.moveToFirst() ? cursor.getString(0) : null;
        } finally {
            cursor.close();
        }
    }

    public void saveState(String payload) {
        ContentValues values = new ContentValues();
        values.put("id", 1);
        values.put("payload", payload);
        values.put("updated_at", System.currentTimeMillis());
        getWritableDatabase().insertWithOnConflict("app_state", null, values, SQLiteDatabase.CONFLICT_REPLACE);
    }
}
