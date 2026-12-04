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

- Introduce tu fecha de nacimiento para ver las semanas completas vividas. Los tableros antiguos creados con una edad aproximada siguen funcionando.
- Solo el primer relleno se anima. Cinco segundos equivalen al tablero completo; la animación respeta la preferencia de movimiento reducido.
- El tablero se pone al día automáticamente a partir de la fecha o edad guardada. «Reiniciar» permite volver a configurarlo.
- El estado se guarda en el navegador. No hay cuentas, analítica ni peticiones de red para guardar el tablero.

## Publicación y mantenimiento

Los pull requests ejecutan las pruebas y compilan la aplicación. La rama `main` publica el resultado probado si GitHub Pages tiene seleccionado **Settings → Pages → Source → GitHub Actions**. El repositorio conserva el historial del prototipo anterior. Dependabot abre propuestas semanales agrupadas para npm y GitHub Actions. Las actualizaciones se verifican antes de integrar; las mayores requieren revisión.

Dependabot revisa npm los lunes a las 09:00 y GitHub Actions a las 09:15 (hora peninsular). Los miércoles a las 10:17, **Merge verified npm patches** integra como máximo un parche de TypeScript de Dependabot, solo si modifica los archivos npm esperados, pasó las pruebas y parte del último commit de `main`. No fuerza la rama ni ejecuta código de la propuesta con permisos de escritura. Después solicita el despliegue de Pages. Los cambios menores, mayores y las actualizaciones de GitHub Actions se revisan a mano.

Para consultar qué se integraría sin modificar el repositorio, ejecuta el workflow manualmente con **apply** desmarcado. Si se protege `main`, el workflow no integra cambios: quedan sujetos a las reglas de la rama.
