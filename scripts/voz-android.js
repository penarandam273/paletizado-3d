// Agrega la voz del agente a la APK (complemento nativo «Voz»): hablar y dictado.
// Se corre después de «npx cap add android» y «npx cap sync android» (ver .github/workflows/apk.yml).
import { readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const paquete = resolve(raiz, 'android/app/src/main/java/com/luis/paletizado3d');
const actividad = join(paquete, 'MainActivity.java');
if (!existsSync(actividad)) { console.error('No encontré', actividad, '— corre primero: npx cap add android'); process.exit(1); }

copyFileSync(join(raiz, 'scripts/voz/VozPlugin.java'), join(paquete, 'VozPlugin.java'));

// Registrar el complemento antes de crear la pantalla (así la página lo encuentra desde el inicio)
let a = readFileSync(actividad, 'utf8');
if (!a.includes('VozPlugin')) {
  a = `package com.luis.paletizado3d;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(VozPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
`;
  writeFileSync(actividad, a);
}

// Android 11+: declarar que la app usa el dictado y la voz del sistema
const manifiesto = resolve(raiz, 'android/app/src/main/AndroidManifest.xml');
let m = readFileSync(manifiesto, 'utf8');
if (!m.includes('android.speech.RecognitionService')) {
  m = m.replace('<application', `<queries>
        <intent><action android:name="android.speech.RecognitionService" /></intent>
        <intent><action android:name="android.speech.action.RECOGNIZE_SPEECH" /></intent>
        <intent><action android:name="android.intent.action.TTS_SERVICE" /></intent>
    </queries>

    <application`);
  writeFileSync(manifiesto, m);
}
console.log('Voz del agente lista en la APK (VozPlugin + consultas en el manifiesto).');
