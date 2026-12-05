# Tablia

Aplicación de estudio en español con tabla comparativa de dos niveles.

## Desarrollo

Requiere Node.js 22.13 o superior. Desde la raíz del repositorio:

```sh
npm ci
npm run dev
```

Los registros, encabezados y preferencias se guardan en `localStorage`. Cada navegador empieza con las cinco familias de ejemplo. La página principal muestra la tabla. Abre `/editar` para importar o descargar el CSV de la copia del navegador. Los cambios no se comparten entre visitantes ni entre el sitio publicado y localhost.

## Vercel

Importa el repositorio desde su raíz con el preset **Next.js**. Usa `npm run build` y deja el directorio de salida en el valor predeterminado. La aplicación no requiere servicios externos ni variables de entorno para funcionar.

## Funciones

- Una sola página con las cinco familias iniciales y sus resúmenes.
- Importación CSV con vista previa y validación en el navegador.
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

### Importación semanal CSV

En `/editar`, abre **Importar CSV** y selecciona un archivo UTF-8 (máximo 1,5 MB y 200 filas), revisa la vista previa y confirma. Deja el ID vacío para registros nuevos; conserva el ID para actualizar. Sin ID, la coincidencia se realiza por nombre, clasificación y familia principal. Las celdas vacías conservan el contenido anterior. Las columnas omitidas permanecen intactas.

Los encabezados con `>` crean niveles, por ejemplo `Fuentes del derecho > Escritas > Códigos [casilla]`. Se reutilizan las columnas existentes; una columna convertida en grupo conserva sus datos en **General**. Las columnas nuevas son de texto salvo el sufijo `[casilla]`. Las casillas aceptan Sí/No, true/false, 1/0 o X/✓ para marcar. Se admiten comas, punto y coma y tabulaciones. Incluye `Sistema analizado`; para antecedentes incluye `Familia principal`. Una familia nueva puede aparecer en otra fila del mismo archivo.

La vista previa no escribe datos. La confirmación valida otra vez el CSV y guarda registros y encabezados en una sola escritura en el navegador. Si la tabla cambió desde la revisión, se rechaza la confirmación y se solicita otra vista previa. Los archivos inválidos se rechazan completos.


### Impresión

Usa **Imprimir** en el navegador y selecciona **Guardar como PDF**. La hoja incluye el título centrado y la tabla, con los colores, la tipografía y los encabezados agrupados de la vista.
