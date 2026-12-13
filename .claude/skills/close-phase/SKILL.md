---
name: close-phase
description: Cierra una fase de desarrollo de Fuencode Content Empire verificando y registrando su estado. Úsalo al terminar cualquier fase o entrega importante.
---
# Cerrar una fase

1. Ejecuta `npm run build` y `npm test`. Si algo falla, arréglalo antes de seguir.
2. Lanza el subagente `qa-audit` con el alcance de la fase.
3. Actualiza `PROJECT_STATE.md`: estado, terminado (solo lo verificado), pendiente, errores conocidos, última tarea, próxima tarea, archivos modificados, pruebas ejecutadas.
4. Marca la fase en `ROADMAP.md` y añade la entrada en `CHANGELOG.md`.
5. Commit con mensaje `fase N: …` y PR en borrador.
