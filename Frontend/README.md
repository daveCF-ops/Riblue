# Frontend RIBLUE

React + Vite. Ejecuta `npm ci`, `npm test` y `npm run dev`. El servidor de desarrollo usa localhost:5173 y un proxy `/api` a 127.0.0.1:3000. La API y MySQL deben estar disponibles; lee el README de la raíz. La capa `src/services/DemoProvider.jsx` conserva el nombre original por compatibilidad pero consume HTTP, no localStorage. `src/services/demo.js` contiene únicamente utilidades de vista. Compilación: `npm run build`.
