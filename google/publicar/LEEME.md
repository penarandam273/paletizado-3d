# Actualizar la nube de Paletizado 3D (Apps Script)

Esta versión agrega a la nube: la **biblioteca del agente en Google Drive**, la **IA de la nube** (Gemini con Groq de respaldo) y las **verificaciones en piso** que comparten todos los celulares. Lo que ya funciona sigue igual y la app sigue trabajando sin internet.

1. Abre el proyecto de Apps Script de la nube de Paletizado (el mismo de siempre).
2. Abre `Código.gs`, selecciona todo y pega el contenido de `Codigo.gs` de esta carpeta. Guarda (Ctrl + S).
3. Arriba elige la función **`inicializar`** y toca **Ejecutar**. Google pide permiso nuevo para **Drive** y para **conectarse a servicios externos** (la IA): autoriza con la misma cuenta. Esto crea la carpeta «Paletizado 3D - biblioteca (no borrar)».
4. (Opcional, para la IA de la nube) En **Configuración del proyecto → Propiedades del script** agrega:
   - `GEMINI_KEY`: tu clave de Gemini (sirve la que empieza por «AQ.»).
   - `NUBE_KEY`: tu clave de Groq (respaldo cuando Gemini se agota).
   Sin claves, el agente funciona igual con su biblioteca; solo no usa la IA.
5. **Implementar → Gestionar implementaciones → ✏️ Editar → Versión: Nueva versión → Implementar.** La dirección no cambia, así que la app no necesita nada más.
6. En la app, entra como administrador → pestaña **Agente** → **Enseñar** → **Subir biblioteca a Drive** (una sola vez; después se puede volver a subir cuando cambie).

La pestaña `verificaciones` de la hoja se crea sola la primera vez que alguien marca una posición.
La nube nunca borra archivos de Drive y tiene límites por celular para no gastar la cuota gratis (ver `docs/LIMITES-Y-CUENTA.md`).
