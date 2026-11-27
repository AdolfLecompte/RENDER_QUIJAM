# Estadio Metropolitano · Eje Fresco 2034 (QUIJAM)

Visor 3D del Estadio Metropolitano de Barranquilla con el anillo desmontable, la cubierta abatible y el sistema de refrigeración. Funciona en el navegador y en Meta Quest (WebXR).

Stack: React, TypeScript, Vite, Three.js, React Three Fiber, `@react-three/xr`.

## Correr

```bash
npm install
npm run dev -- --host   # https local, necesario para WebXR
npm run build
```

## Qué hay

- **Inicio, Recorrido, Demo, Partes, Piezas, Buscar, Ajustes** en el dock inferior.
- **Recorrido:** 6 pasos guiados. El montaje con grúas se ve una vez; luego el anillo armado con la cámara girando, capas y refrigeración. Si mueves la cámara, deja de guiarla hasta el siguiente paso.
- **Demo:** montaje del anillo con dos grúas, tramo a tramo.
- **Partes:** apagar y prender partes, y abrir el estadio por capas.
- **Piezas:** catálogo a tamaño real de equipos de refrigeración y de montaje.
- **Impacto:** presupuesto, retorno, agua y energía con controles deslizantes (cifras de partida son supuestos).
- **VR:** panel de 5 pestañas (Ir, Recorrido, Partes, Piezas, Ajustes) en la muñeca izquierda o flotando si usas manos; palanca izquierda camina y derecha gira 30°; 8 puntos de teletransporte, recorrido guiado y piezas en una mesa flotante. Sin probar en Quest. `?vrpanel=1&mode=demo` dibuja el panel en el escritorio para revisarlo.
- Pruebas por URL: `?mode=piezas&piece=uma`, `?mode=partes&off=cubierta,fachada`, `?tod=noche`, `?cool=1`.

Todas las alturas y cifras de ingeniería son estimaciones por validar, no un diseño.

Estado, decisiones y pendientes: [`docs/ESTADO.md`](docs/ESTADO.md).
