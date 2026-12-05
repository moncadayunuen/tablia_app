# Tablia

Aplicación de estudio en español con tabla comparativa de dos niveles.

## Desarrollo

Requiere Node.js 22.13 o superior. Desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

La tabla publicada se carga desde `lib/published-table.json`. Todos los visitantes reciben los mismos registros y encabezados. Abre `/editar` para descargar el CSV de la vista publicada.

## Vercel

Importa el repositorio desde su raíz con el preset **Next.js**. Usa `npm run build` y deja el directorio de salida en el valor predeterminado. La aplicación no requiere servicios externos ni variables de entorno para funcionar.

## Funciones

- Una sola página con los capítulos 1 al 15.
- Encabezados agrupados, registros relacionados y casillas de lectura.
- Impresión desde el navegador en A3 horizontal con el título centrado.

## Verificación

```sh
npx tsc --noEmit
npm run test:load
npm run build
```

## Marca

Logotipo e imagen social proporcionados por la usuaria. Paleta: azul noche `#0f1e34`, coral `#ff545e`, blanco y grises azulados. Interfaz en Poppins autoalojada (licencia OFL); tipografía oficial confirmada por la usuaria. El logotipo conserva su archivo original.

### Actualizar los datos publicados

Ejecuta `npm run data:update -- archivo1.csv archivo2.csv` con los archivos fuente en orden. El comando reconstruye la tabla publicada a partir de las cinco familias base y los CSV indicados, con un máximo de 200 filas por archivo. Incluye todos los archivos que deban quedar en el sitio y cada familia principal que sus registros necesiten.

Revisa el cambio en `lib/published-table.json`, guarda ese archivo en Git y despliega la versión actualizada.

### Impresión

Usa **Imprimir** en el navegador y selecciona **Guardar como PDF**. La hoja incluye el título centrado y la tabla, con los colores, la tipografía y los encabezados agrupados de la vista.
