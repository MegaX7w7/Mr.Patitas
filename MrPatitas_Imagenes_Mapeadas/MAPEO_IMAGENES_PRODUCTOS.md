# Mr. Patitas — Mapeo de imágenes por SKU

Las imágenes originales venían nombradas I1.png–I20.png, sin etiquetas descriptivas. El mapeo propuesto utiliza la correspondencia numérica I1→SKU001, I2→SKU002, …, I20→SKU020 y la comparación visual con las descripciones del Excel PRODUCTOS(1.xlsx).

**Importante:** esta correspondencia es una inferencia razonable, no una identificación documental proporcionada por el autor de las imágenes. En particular, SKU020 es una imagen genérica de perro/gato y no muestra claramente galletas de salmón. Las fotos tampoco prueban por sí mismas materiales o propiedades técnicas.

| Archivo original | SKU | Nombre según Excel | Qué se observa | Confianza | Observación |
|---|---|---|---|---|---|
| I1.png | SKU001 | Alimento alto en proteína para razas grandes | Perro grande junto a un plato de alimento seco y un empaque. | Alta | La imagen representa alimento para perro; el contenido alto en proteína no puede verificarse visualmente. |
| I2.png | SKU002 | Gimnasio de dos niveles para mascotas | Gato sobre una estructura elevada tipo gimnasio/rascador. | Alta | La estructura se aprecia, pero los materiales descritos en Excel no pueden confirmarse por la foto. |
| I3.png | SKU003 | Rascador desestresante para mascotas | Elemento rascador esférico de sisal/fique montado sobre una base de madera. | Alta | La imagen es compatible con un rascador; el tipo exacto de madera y el grosor del fique no son verificables. |
| I4.png | SKU004 | Cama para perros y gatos de terciopelo | Dos gatos descansando en una cama acolchada morada. | Alta | El uso como cama es claro; la composición textil exacta no puede verificarse visualmente. |
| I5.png | SKU005 | Rampa para perros pequeños de cuatro alturas | Rampa/plataforma inclinada con estructura de soporte de madera. | Alta | La función de rampa es clara; la foto no permite contar ni confirmar las cuatro alturas. |
| I6.png | SKU006 | Cama para perros y gatos de espuma | Cama acolchada negra con bordes elevados. | Media-alta | La imagen muestra una cama; no permite distinguir el tipo de espuma ni confirmar piel de durazno. |
| I7.png | SKU007 | Plato de acero inoxidable antideslizante de 14 cm | Recipientes metálicos para alimento/agua de mascotas. | Media | La foto muestra dos recipientes, mientras Excel describe un plato de 14 cm. Usarla como imagen ilustrativa del tipo de producto. |
| I8.png | SKU008 | Cama para perros de memory foam | Conjunto de camas acolchadas con forma de huella en varios colores. | Media | La imagen representa camas, pero no confirma que sean memory foam ni que estén diseñadas para razas grandes. |
| I9.png | SKU009 | Rascador para gatos | Rascador de cartón con forma de huella, con superficies circulares de sisal/fique. | Alta | La función de rascador para gatos es clara; no se distinguen todos los materiales descritos en Excel. |
| I10.png | SKU010 | Cama para perros de raza grande | Cama rectangular gris, acolchada y con bordes elevados. | Alta | La imagen corresponde claramente a una cama; el tamaño para raza grande debe sustentarse en el registro del producto, no en la foto. |
| I11.png | SKU011 | Cama para perros y gatos de guata de alta densidad | Cama acolchada gris y blanca con interior mullido. | Alta | La cama es visible; densidad de guata y composición textil no se verifican visualmente. |
| I12.png | SKU012 | Cama para perros de raza pequeña | Cama rectangular marrón acolchada con bordes bajos. | Media-alta | La imagen muestra una cama; la talla pequeña debe mantenerse según el Excel. |
| I13.png | SKU013 | Hueso de caucho para perros | Juguete masticable azul con extremos verdes, con forma de hueso. | Alta | La forma y el uso como mordedor son compatibles; no se puede verificar el material exacto. |
| I14.png | SKU014 | Embutido para perros de 500 g | Producto tipo salchicha/embutido en empaque rojo. | Alta | La presentación coincide con el tipo de producto; la composición de carne y verduras proviene del Excel. |
| I15.png | SKU015 | Comedor para gatos de dos puestos | Comedero elevado de madera con dos recipientes de acero inoxidable. | Alta | La imagen coincide visualmente con la descripción del comedor de dos puestos. |
| I16.png | SKU016 | Juguete de caucho antiestrés para masajear encías | Mordedor azul alargado con superficie texturizada y extremos de agarre. | Alta | La textura es visible; la función específica de masaje de encías procede de la descripción del Excel. |
| I17.png | SKU017 | Pelota de caucho compacto con lazo para perros | Pelota azul texturizada unida a una cuerda. | Alta | La imagen coincide directamente con la pelota con lazo. |
| I18.png | SKU018 | Juguete interactivo para gatos con plumas | Varita para gatos con un señuelo de plumas de colores. | Alta | La forma y el uso son claros; que las plumas sean naturales no puede verificarse visualmente. |
| I19.png | SKU019 | Bocadillos para perros y gatos con probióticos y prebióticos | Empaque turquesa de producto para mascotas con imágenes de un perro y un gato. | Media | El empaque sugiere un producto para ambas especies; el contenido de probióticos/prebióticos debe tomarse únicamente del Excel. |
| I20.png | SKU020 | Galletas de salmón para perros y gatos con cuidado dental | Imagen genérica de un gato y un perro junto a un recipiente de alimento. | Baja-media | No se observan galletas, salmón ni una característica dental. Asignación por correspondencia de numeración I20/SKU020; usarla solo como imagen ilustrativa o solicitar una foto más específica. |

## Reglas de integración

1. Mantener SKU001–SKU020 y los datos existentes del catálogo sin cambios.
2. Usar el archivo nombrado con el SKU correspondiente como imagen del producto.
3. No inferir ni modificar precios, stock, categoría, especie, descripción o materiales a partir de la imagen.
4. Conservar los archivos originales; los archivos renombrados son copias para facilitar la integración.
5. Para SKU020, utilizar la imagen solo como ilustración genérica o dejarla marcada para reemplazo si se exige una imagen literal del producto.
6. Generar `alt` descriptivo en función de lo visible y del nombre del producto, sin afirmar atributos no demostrables.
