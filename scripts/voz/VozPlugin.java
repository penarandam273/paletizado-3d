package com.luis.paletizado3d;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import androidx.activity.result.ActivityResult;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Voz del Agente Paletizado: hablar (voz de Android) y escuchar (dictado de Google).
 * Desde la página: Capacitor.registerPlugin('Voz').hablar({ texto }), .callar(), .escuchar(), .disponible().
 * El dictado usa la pantalla de Google (no pide permiso de micrófono a la app).
 */
@CapacitorPlugin(name = "Voz")
public class VozPlugin extends Plugin {
    private TextToSpeech tts;
    private boolean ttsListo = false;
    private final Map<String, PluginCall> hablando = new HashMap<>();
    private int contador = 0;

    @Override
    public void load() {
        tts = new TextToSpeech(getContext(), estado -> {
            if (estado != TextToSpeech.SUCCESS) return;
            int r = tts.setLanguage(new Locale("es", "CO"));
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) r = tts.setLanguage(new Locale("es", "US"));
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) r = tts.setLanguage(new Locale("es"));
            ttsListo = r != TextToSpeech.LANG_MISSING_DATA && r != TextToSpeech.LANG_NOT_SUPPORTED;
            tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { terminar(id, null); }
                @Override public void onError(String id) { terminar(id, "error"); }
                @Override public void onStop(String id, boolean interrumpido) { terminar(id, null); }
            });
        });
    }

    private synchronized void terminar(String id, String error) {
        PluginCall c = hablando.remove(id);
        if (c == null) return;
        JSObject r = new JSObject();
        r.put("ok", error == null);
        c.resolve(r);
    }

    @PluginMethod
    public void disponible(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        boolean dictado = i.resolveActivity(getContext().getPackageManager()) != null;
        JSObject r = new JSObject();
        r.put("voz", tts != null); // el motor de voz existe (puede tardar un momento en quedar listo)
        r.put("dictado", dictado);
        call.resolve(r);
    }

    @PluginMethod
    public void hablar(PluginCall call) {
        String texto = call.getString("texto", "");
        if (!ttsListo || texto == null || texto.trim().isEmpty()) { call.resolve(); return; }
        if (texto.length() > 3900) texto = texto.substring(0, 3900);
        String id = "agente-" + (++contador);
        synchronized (this) { hablando.put(id, call); }
        Bundle p = new Bundle();
        p.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, id);
        if (tts.speak(texto, TextToSpeech.QUEUE_FLUSH, p, id) != TextToSpeech.SUCCESS) terminar(id, "error");
    }

    @PluginMethod
    public void callar(PluginCall call) {
        if (tts != null) tts.stop();
        synchronized (this) {
            for (PluginCall c : hablando.values()) c.resolve();
            hablando.clear();
        }
        call.resolve();
    }

    @PluginMethod
    public void escuchar(PluginCall call) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("idioma", "es-CO"));
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, "Habla con el Agente Paletizado");
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        try {
            startActivityForResult(call, i, "dictadoListo");
        } catch (ActivityNotFoundException e) {
            call.reject("Este celular no tiene dictado por voz de Google.");
        }
    }

    @ActivityCallback
    private void dictadoListo(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        JSObject r = new JSObject();
        String texto = "";
        if (resultado.getData() != null) {
            ArrayList<String> l = resultado.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (l != null && !l.isEmpty()) texto = l.get(0);
        }
        r.put("texto", texto);
        call.resolve(r);
    }

    @Override
    protected void handleOnDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
    }
}
