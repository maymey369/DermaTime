# DermaTime — Catálogo de recursos 3D incorporados

Se han incorporado **55 archivos GLB** desde los dos paquetes proporcionados.

## Paquetes y características

| Paquete | Modelos | Triángulos declarados por el autor | Estilo |
|---|---:|---:|---|
| Low Poly Alchemy Market Pack | 27 | 2.590 | Low-poly, flat-shaded |
| Low Poly Egypt Pack | 28 | 2.630 | Low-poly, flat-shaded |
| **Total** | **55** | **5.220** | **Low-poly** |

Los modelos tienen materiales sencillos compartidos y no requieren texturas externas según los README originales. El autor indica escala real en metros y pivote en el centro de la base.

**Expectativa visual:** son recursos low-poly ligeros, apropiados para decoración, utilería, mobiliario y ambientación de un juego estilizado. No son modelos hiperrealistas ni sustituyen el rostro humano protagonista que necesita DermaTime.

## Distribución dentro del proyecto

- `public/models/architecture/`: arcos, pórtico, columnas, losa jeroglífica, vivienda de adobe, escaleras, santuario y pirámide.
- `public/models/furniture/`: mesa de alquimia, armario, biblioteca, estantes, taburete, puesto, barril y letrero.
- `public/models/alchemy/`: caldero, destilador, matraz, mortero, balanza, reloj de arena, bola de cristal y soporte de viales.
- `public/models/ingredients/`: frascos de pociones, hierbas, cristales, libro, pergamino y otros props.
- `public/models/historical/egypt/`: estatuas, vasijas, brasero, sarcófago, palmera, esfinge y demás elementos egipcios.
- `public/models/licenses/`: copias de los README y licencias originales.

## Modelos que siguen faltando

1. `public/models/characters/human_bust.glb`: ninguno de los dos paquetes contiene un rostro o busto humano.
2. `public/models/architecture/egyptian_stone_hall.glb`: el paquete egipcio no incluye una sala completa; incluye componentes arquitectónicos individuales. Se pueden ensamblar en la escena sin fingir que existe un único modelo de sala.

## Nota de integración

Los archivos están copiados al proyecto y sus rutas están registradas en `src/utils/modelLoader.ts`. Esto **no significa que todos ya estén colocados en la escena**. `Direct3DLab.tsx` debe cargar y posicionar cada modelo que se quiera visualizar.

El indicador de estado del rostro se ha corregido para que no afirme que el fallback está activo cuando el GLB externo se haya cargado correctamente.

## Licencia

Se incluyen las licencias originales de ambos paquetes en `public/models/licenses/`. El autor permite utilizar y modificar los modelos dentro de proyectos personales y comerciales, pero prohíbe vender, sublicenciar o redistribuir los archivos de modelos como assets independientes o como otro paquete/biblioteca. Consulta los archivos de licencia incluidos antes de distribuir el juego o el repositorio.
