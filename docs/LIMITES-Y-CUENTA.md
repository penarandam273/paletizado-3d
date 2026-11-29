# ¿Me pueden bloquear la cuenta? Límites gratis y cómo los respeta Paletizado 3D

**Respuesta corta: no.** Los servicios gratis que usa la app tienen *topes de uso*, no castigos. Cuando se llega a un tope, ese servicio responde «espera» o «hoy ya no» y al rato (o al otro día) vuelve a funcionar solo. La app está hecha para no llegar a esos topes y, si llega, sigue funcionando sin internet con su biblioteca.

Cifras revisadas en las páginas oficiales el 29/11/2026.

## Google Apps Script (la nube de la app) — cuenta gmail gratis
| Tope | Valor |
|---|---|
| Conexiones a servicios externos (IA) | 20.000 por día |
| Tiempo por ejecución | 6 minutos |
| Tiempo de activadores automáticos | 90 minutos por día |
| Ejecuciones a la vez | 30 |
| Tamaño de una respuesta externa | 50 MB |
| Tamaño de una propiedad del script | 9 KB |

Si se pasa un tope, el script da un error y se detiene esa vez; los topes son por usuario y se reinician 24 horas después de la primera petición. **No bloquea la cuenta.** Fuente: [Cuotas de Apps Script](https://developers.google.com/apps-script/guides/services/quotas).

## Gemini (la IA de la nube)
Gemini mide peticiones por minuto, tokens por minuto y peticiones por día; los topes diarios se reinician a la medianoche del Pacífico. Si se pasa uno, responde **error 429** («espera y vuelve a intentar»); no es un bloqueo. Los topes exactos de tu clave se ven en AI Studio. Fuente: [Límites de la API de Gemini](https://ai.google.dev/gemini-api/docs/rate-limits).

## GitHub (donde se compila la APK y se publica la página)
El repositorio de Paletizado es **público**: en repositorios públicos, GitHub Actions es **gratis** con los equipos estándar y no gasta minutos. En repositorios privados del plan gratis se incluyen unos 2.000 minutos al mes; si se acaban y no hay tarjeta, solo se pausan las compilaciones hasta el mes siguiente. Fuente: [Cobro de GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions).

## Cómo los respeta la app
- **Sin internet primero:** el agente, la biblioteca local, el diagnóstico, los pedidos de prueba, el recorrido, el 3D y los cálculos funcionan dentro del celular. La nube y la IA solo se usan cuando hay señal y la respuesta local no alcanza.
- **Límites por celular en la nube:** cada celular puede hacer como máximo 6 preguntas a la IA por minuto (120 al día), 30 búsquedas en la biblioteca por minuto, 3 lecciones por minuto y 60 marcas de verificación por minuto. Si alguien se pasa, la nube responde 429 a ese celular y nada más.
- **Caché:** el índice de la biblioteca de Drive se guarda en la caché de la nube; las búsquedas devuelven trozos cortos, no documentos enteros.
- **Respaldo de IA:** si Gemini responde 429, la nube intenta con Groq; si tampoco, el agente contesta con su biblioteca.
- **Nunca borra:** la nube no borra archivos de Drive.
- **Claves seguras:** las claves de Gemini y Groq viven solo en las *Propiedades del script*; nunca van dentro de la app ni en GitHub.

## Lo que sí puede pasar (y qué hacer)
- «La IA está ocupada» (429): esperar un minuto; el agente responde igual con su biblioteca.
- «Hoy ya no hay más preguntas a la IA»: al día siguiente vuelve sola.
- Una compilación en GitHub no arranca: revisar que el repositorio siga público.
