package fr.litefoil.tracker;

import android.media.AudioAttributes;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Lite Foil : voix native pour l'appli Android (le WebView Android n'a pas de synthèse vocale).
 * Appelé par la page (plus/voix.js, annonces vocales sur l'eau) sous le nom « TextToSpeech » :
 *   speak({ text, lang, rate, pitch, volume })  dit la phrase avec la voix du téléphone (coupe la précédente)
 *   stop()                                      coupe la parole
 *   status()                                    { ready, failed }
 * Utilise le moteur de voix installé sur le téléphone : rien n'est envoyé sur Internet par ce module.
 */
@CapacitorPlugin(name = "TextToSpeech")
public class LfVoixPlugin extends Plugin {

    private TextToSpeech tts;
    private volatile boolean ready = false;
    private volatile boolean failed = false;
    private PluginCall pending;                       // phrase demandée avant que le moteur soit prêt
    private final Map<String, PluginCall> calls = new ConcurrentHashMap<>();

    @Override
    public void load() {
        init();
    }

    private synchronized void init() {
        if (tts != null) return;
        try {
            tts = new TextToSpeech(getContext().getApplicationContext(), status -> {
                if (status == TextToSpeech.SUCCESS) {
                    try {
                        tts.setAudioAttributes(new AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_ASSISTANCE_NAVIGATION_GUIDANCE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
                    } catch (Exception ignored) {}
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) {}
                        @Override public void onDone(String id) { finish(id, null); }
                        @Override public void onError(String id) { finish(id, "La voix a échoué"); }
                        @Override public void onStop(String id, boolean interrupted) { finish(id, null); }
                    });
                    ready = true;
                    PluginCall p;
                    synchronized (LfVoixPlugin.this) { p = pending; pending = null; }
                    if (p != null) say(p);
                } else {
                    failed = true;
                    PluginCall p;
                    synchronized (LfVoixPlugin.this) { p = pending; pending = null; }
                    if (p != null) p.reject("La voix n'est pas disponible sur cet appareil");
                }
            });
        } catch (Exception e) {
            failed = true;
        }
    }

    private void finish(String id, String err) {
        PluginCall c = calls.remove(id);
        if (c == null) return;
        if (err == null) c.resolve(); else c.reject(err);
    }

    private void flushCalls() {
        List<String> ids = new ArrayList<>(calls.keySet());
        for (String id : ids) finish(id, null);
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        if (text == null || text.trim().isEmpty()) { call.resolve(); return; }
        if (failed || tts == null) { call.reject("La voix n'est pas disponible sur cet appareil"); return; }
        if (!ready) {
            PluginCall old;
            synchronized (this) { old = pending; pending = call; }
            if (old != null) old.resolve();
            return;
        }
        say(call);
    }

    private void say(PluginCall call) {
        try {
            String lang = call.getString("lang", "fr-FR");
            Locale loc = Locale.forLanguageTag(lang == null ? "fr-FR" : lang);
            int r = tts.setLanguage(loc);
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) tts.setLanguage(Locale.getDefault());
            Float rate = call.getFloat("rate", 1.0f);
            Float pitch = call.getFloat("pitch", 1.0f);
            Float volume = call.getFloat("volume", 1.0f);
            tts.setSpeechRate(rate == null ? 1.0f : Math.max(0.5f, Math.min(2.0f, rate)));
            tts.setPitch(pitch == null ? 1.0f : Math.max(0.5f, Math.min(2.0f, pitch)));
            flushCalls();                              // la phrase précédente est coupée (QUEUE_FLUSH)
            String id = UUID.randomUUID().toString();
            Bundle b = new Bundle();
            b.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, volume == null ? 1.0f : Math.max(0f, Math.min(1f, volume)));
            calls.put(id, call);
            int res = tts.speak(call.getString("text", ""), TextToSpeech.QUEUE_FLUSH, b, id);
            if (res != TextToSpeech.SUCCESS) { calls.remove(id); call.reject("La voix a échoué"); }
        } catch (Exception e) {
            call.reject("La voix a échoué");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        try { if (tts != null) tts.stop(); } catch (Exception ignored) {}
        PluginCall p;
        synchronized (this) { p = pending; pending = null; }
        if (p != null) p.resolve();
        flushCalls();
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        JSObject o = new JSObject();
        o.put("ready", ready);
        o.put("failed", failed);
        call.resolve(o);
    }

    @Override
    protected void handleOnDestroy() {
        try { if (tts != null) { tts.stop(); tts.shutdown(); } } catch (Exception ignored) {}
        tts = null; ready = false;
        super.handleOnDestroy();
    }
}
