export interface E2EScenarioSpec {
  id: string;
  title: string;
  requirements: string[];
  steps: string[];
  expectedResult: string;
}

export const E2E_SCENARIOS: E2EScenarioSpec[] = [
  {
    id: 'E2E-01',
    title: 'Carga inicial del catálogo con 20 SKU',
    requirements: ['RF06', 'RF07', 'CP06'],
    steps: ['Abrir URL de la aplicación', 'Esperar carga del catálogo'],
    expectedResult: 'Se muestran exactamente 20 tarjetas de producto (SKU001 a SKU020).',
  },
  {
    id: 'E2E-02',
    title: 'Búsqueda por SKU exacto, nombre y material',
    requirements: ['RF04', 'CP04'],
    steps: [
      'Escribir SKU009 en la barra de búsqueda',
      'Limpiar y buscar "fique"',
      'Limpiar y buscar "acero inoxidable"',
    ],
    expectedResult:
      'SKU009 retorna únicamente SKU009; fique retorna SKU002, SKU003 y SKU009; acero inoxidable retorna SKU007 en modo AND.',
  },
  {
    id: 'E2E-03',
    title: 'Separación entre sugerencias Trie y tarjetas de producto',
    requirements: ['RF04', 'RNF01', 'RNF04'],
    steps: ['Escribir "rasc"', 'Navegar con flecha abajo y presionar Enter'],
    expectedResult:
      'Aparece el panel listbox de sugerencias Trie separado de la grilla de productos; Enter completa el texto y actualiza resultados.',
  },
  {
    id: 'E2E-04',
    title: 'Filtros combinados AND/OR y restablecer filtros',
    requirements: ['RF05', 'CP05'],
    steps: [
      'Seleccionar categoría DESCANSO',
      'Ingresar precio mínimo 100000 y máximo 160000',
      'Presionar Restablecer filtros',
    ],
    expectedResult: 'Muestra SKU008, SKU010 y SKU011; tras restablecer vuelve a mostrar los 20 SKU.',
  },
  {
    id: 'E2E-05',
    title: 'Detalle de producto y recomendaciones relacionadas',
    requirements: ['RF08', 'CP07'],
    steps: ['Hacer clic en Ver detalle sobre SKU008', 'Verificar bloque de productos relacionados'],
    expectedResult:
      'Se abre el modal accesible con descripción ampliada y bloque independiente de RecommendationEngine sin repetir SKU008.',
  },
  {
    id: 'E2E-06',
    title: 'Login, logout y protección de pedido (RF03 / CP03)',
    requirements: ['RF01', 'RF02', 'RF03', 'CP01', 'CP02', 'CP03'],
    steps: [
      'Intentar abrir carrito sin sesión',
      'Iniciar sesión con cuenta de prueba en Supabase Auth',
      'Cerrar sesión',
    ],
    expectedResult: 'Sin sesión solicita autenticación; con sesión muestra nombre/correo y permite gestionar carrito.',
  },
  {
    id: 'E2E-07',
    title: 'Carrito, validación de stock y totales',
    requirements: ['RF09', 'RF10', 'RF11', 'RF12', 'RF13', 'CP08', 'CP09', 'CP10', 'CP11'],
    steps: [
      'Agregar cantidad válida al carrito',
      'Intentar agregar cantidad superior al stock',
      'Modificar cantidad y retirar ítem',
    ],
    expectedResult:
      'El backend rechaza exceso de stock con mensaje claro; subtotales y total se recalculan en cada cambio.',
  },
  {
    id: 'E2E-08',
    title: 'Responsive en escritorio (1280px) y móvil (390px)',
    requirements: ['RNF02', 'CP12'],
    steps: ['Probar viewport 1280x800', 'Cambiar a viewport 390x844 y abrir menú hamburguesa'],
    expectedResult: 'Sin desbordamiento horizontal y navegación operativa en ambos viewports.',
  },
];
