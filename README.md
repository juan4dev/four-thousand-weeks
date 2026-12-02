# Cuatro mil semanas

Un tablero personal, pensado primero para el móvil. Una casilla por semana, sin rachas ni cuenta atrás.

## Desarrollo

Requiere Node.js 24.

```sh
npm ci
npm test
python3 -m http.server 8000 --directory dist
```

Para compilar sin ejecutar las pruebas: `npm run build`.

## Cómo funciona

- Se puede partir de una fecha de nacimiento o una edad aproximada. La configuración muestra una preselección y solo la guarda al confirmar.
- Solo el primer relleno se anima. Cinco segundos equivalen al tablero completo; la animación respeta la preferencia de movimiento reducido.
- Después se marcan semanas completas de una en una. El paso del tiempo, por sí solo, no modifica las marcas.
- El estado se guarda en el navegador. No hay cuentas, analítica ni peticiones de red para guardar el tablero.

## Publicación y mantenimiento

Los pull requests ejecutan las pruebas y compilan la aplicación. La rama `main` publica el resultado probado si GitHub Pages tiene seleccionado **Settings → Pages → Source → GitHub Actions**. El repositorio conserva el historial del prototipo anterior. Dependabot abre propuestas semanales agrupadas para npm y GitHub Actions. Las actualizaciones se verifican antes de integrar; las mayores requieren revisión.
