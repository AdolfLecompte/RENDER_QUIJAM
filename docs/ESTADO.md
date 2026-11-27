# Estado del proyecto · Eje Fresco 2034

Última actualización: 2026-11-27. Todo lo de ingeniería, costos y medidas es **estimado y por validar**; no es un diseño ni un presupuesto.

## Qué hay

**Estadio** (`Stadium.tsx`, `geometry.ts`): cuenco en superelipse con el campo de 105 × 70 m bajado 4 m, gradas baja y alta, fachada de lamas blancas con falda roja (u opción hexagonal), cubierta de pétalos abatibles con brazos de concreto y cilindros hidráulicos, torres de acceso hexagonales, y anillo desmontable de 40 módulos sobre la grada alta.

**Anillo y montaje:** dos grúas oruga, una por mitad, 20 tramos cada una. Cada tramo: crece el marco de acero, se abre un panel de la cubierta, la grúa sube el módulo, lo gira y lo baja. Andamios retráctiles (idea del equipo, reducen tiempo, costo y riesgo; la literatura de seguridad también reporta incidentes por sobrecarga y mal montaje, no se afirma que eliminen el riesgo).

**Refrigeración** (`Cooling.tsx`, `Plant.tsx`): central de frío → anillo subterráneo → 12 unidades manejadoras bajo las tribunas → ductos a 7 hileras de plenums → rejillas bajo los asientos y boquillas en la cancha; paneles radiantes y ventiladores arriba; el calor de los chillers va al río. Cada módulo del anillo trae su fan-coil con acoples rápidos.

**Cancha** (`Pitch.tsx`): césped con franjas, marcas FIFA, arcos con red, banderines, bancas técnicas, vallas LED, balón.

**Alrededores** (`Surroundings.tsx`, `Vehicles.tsx`): avenida con estación del Transmetro y buses articulados, parqueaderos con rayas, calles laterales, casas con arco, balcón y rejas, árboles, alumbrado de brazo curvo, central de frío con tanques.

**Piezas** (`Pieces*.tsx`, `pieceKit.tsx`): catálogo a tamaño real con despiece y partes numeradas: UMA, difusor, boquilla, ventilador, chiller, tanque, fan-coil, andamios (tradicional con rosetones, acoples, plataformas y escalera; retráctil), puntal telescópico con cable de viento, grúa, módulo con marco, dado con refuerzo y pernos de anclaje, cilindro con bisagra, válvula y central hidráulica, arco y corte del césped híbrido.

**HUD** (`Hud.tsx`): dock con Inicio, Recorrido, Demo, Partes, Piezas, Buscar, Impacto y Ajustes; puntos de interés; brújula.

**Recorrido** (`tour.ts`): El montaje con grúas se ve una sola vez (paso 2); el paso 3 muestra el anillo armado con la cámara girando. Si el usuario toca la cámara, deja de guiarla hasta el siguiente paso (`follow` hace que la cámara siga a la primera grúa; `rate` y `until` controlan velocidad y tope).

**Impacto** (`Impact.tsx`): escenario editable de presupuesto y retorno, agua (lluvia captada, calor al río) y energía (sol contra consumo del frío). **Todas las cifras de partida son supuestos.**

**VR** (`Vr.tsx`): panel de 5 pestañas (Ir, Recorrido, Partes, Piezas, Ajustes). Con control izquierdo va en la muñeca; con manos flota frente a la cabeza y "Traer el panel" lo recoloca. Palanca izquierda camina, derecha gira 30°. Recorrido guiado con tarjeta, Partes y capas, Piezas en una mesa flotante, 7 puntos de teletransporte, y salir de VR. El Canvas usa una clave fija en VR (`vrMode`) porque remontarlo mata la sesión. `?vrpanel=1&mode=demo` dibuja el panel en el escritorio para revisar el diseño. **No probado en un Quest** (la posición del panel en la muñeca y las alturas de los puntos son a ojo).

## Cómo probar

```bash
npm install
npm run dev            # https://localhost:5173
npm run build
```

Parámetros de URL: `?mode=partes|piezas|recorrido|demo|impacto`, `piece=`, `off=cubierta,fachada`, `cool=1`, `p=0..1` (avance del anillo), `ring=0|1`, `tod=dia|atardecer|noche`, `shadows=0`, `cam=x,y,z&look=x,y,z`, `layers=1`, `hex=1`.
Depuración: `?stats=1` imprime llamadas de dibujo y triángulos; `?debug=1` expone `window.__ui` y `window.__p`; `?cool=1&cooloff=ms` sale de refrigeración tras ese tiempo.
Pruebas con clics: Chrome headless con `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`, `--ignore-certificate-errors` y `playwright-core` apuntando al Chrome del sistema. Con swiftshader hace falta un presupuesto de tiempo alto o esperar varios segundos para que cargue.

## Decisiones y trampas aprendidas

- **Transparencia tras refrigeración:** la causa real era un error `removeChild` al desmontar etiquetas `Html` de drei durante un commit de React. Las etiquetas de puntos de interés quedan siempre montadas y solo ocultas. No desmontar `Html` durante un commit. El estado original de los materiales se guarda en un `WeakMap`, no en `userData`, porque R3F reemplaza `userData` al volver a pintar.
- **Fachada:** se probó una de lamas cruzadas inspirada en un render promocional y el equipo la rechazó; se volvió a la fachada anterior. Las noticias solo confirman paneles de aluminio rojo y blanco, más de 74.000 LED, una cinta LED y una pantalla que pasaría de 2 a 6 m de alto.
- **Tarjeta del recorrido:** va a `bottom: 104` porque el dock tapaba sus botones en pantallas medianas.
- **Cubierta:** los brazos y el anillo-bisagra son fijos; solo giran los pétalos. El equipo rechazó que los brazos se alarguen.
- **Colores:** rojo, azul marino y blanco del estadio; sin verde en la interfaz.
- **Rendimiento medido** (con sombras): 653 llamadas de dibujo y 1,04 millones de triángulos. Ya se bajaron segmentos de ruedas y árboles, y en VR hay foveación y 85 % de resolución.
- `piecesParts.ts` se edita a mano al cambiar las etiquetas `<Tag n={…}>` de las piezas.

## Pendiente

**Antes de presentar**
- Probar la VR en un Quest 3S: locomoción, panel de muñeca (el texto usa una fuente que se baja de internet), rendimiento real y que el panel se vea bien.
- Medir y optimizar: unir geometría estática, bajar detalle de lo lejano, revisar sombras y las 1.100 rejillas del modo refrigeración.
- Escribir `bayAngles()` en `geometry.ts`: reparto de los 40 tramos a igual longitud de arco (hoy usa ángulos iguales; los tramos de los extremos salen más angostos).

**Datos reales que faltan**
- Cifras del modo Impacto: inversión, costo por asiento, boleta, eventos al año, costos de montaje y de operación. Hoy son supuestos del equipo.
- Agua: el límite de temperatura para verter agua tibia (lo fija la autoridad ambiental), la lluvia anual (IDEAM) y la distancia real al río Magdalena, que queda a varios km sin medir. Una tubería tan larga puede ser inviable; la alternativa es enfriar el agua de noche y devolverla a la cisterna.
- Sostenibilidad: estudio solar real de Barranquilla y consumo real del frío.
- Alturas y profundidades de las gradas y rampas; solo se conocen el campo, los 4 m, las tribunas a ~7 m y 60.000-65.000 personas.
- Decisión abierta: ¿el anillo es de un solo uso (2033-35) o reutilizable?

**Modelo y diseño**
- El render promocional muestra cosas que no tenemos: aro de cubierta blanco y ancho, plaza de acceso con rampas y palmeras, foso de jardín oscuro, campo secundario detrás e interior casi todo rojo.
- Alrededores: la ubicación del puente peatonal y la orientación de las calles son aproximadas.
- Niveles y rampas exteriores de concreto de la estructura de 1986, todavía simplificados.
- La cámara del recorrido solo sigue a la primera grúa; la segunda trabaja la otra mitad sin salir en cuadro.
- En el modo caminable las luces de noche alcanzan poco.
- Mostrar en el recorrido el panel de Impacto (hoy es un modo aparte).
