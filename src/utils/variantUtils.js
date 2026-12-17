/**
 * Genera un SKU para una variante basado en el SKU base del producto
 * @param {string} baseSku - SKU base del producto (ej: "REM-0001")
 * @param {string} size - Talle (ej: "M")
 * @param {string} color - Color (ej: "Negro")
 * @returns {string} SKU de la variante (ej: "REM-0001-M-NEG")
 */
export function generateVariantSku(baseSku, size, color) {
  if (!baseSku) {
    return `${size}-${getColorCode(color)}`;
  }
  
  const colorCode = getColorCode(color);
  return `${baseSku}-${size}-${colorCode}`;
}

/**
 * Obtiene un código de 3 letras para un color
 */
function getColorCode(color) {
  const codes = {
    "Negro": "NEG",
    "Blanco": "BLA",
    "Gris": "GRI",
    "Rojo": "ROJ",
    "Azul": "AZU",
    "Verde": "VER",
    "Amarillo": "AMA",
    "Rosa": "ROS",
    "Naranja": "NAR",
    "Morado": "MOR",
    "Beige": "BEI",
    "Marrón": "MAR",
  };
  
  return codes[color] || color.substring(0, 3).toUpperCase();
}

/**
 * Calcula el stock total de todas las variantes
 */
export function calculateTotalStock(variants) {
  if (!variants || !Array.isArray(variants)) return 0;
  return variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0);
}

/**
 * Valida que las variantes cumplan con las reglas del negocio
 */
export function validateVariants(variants) {
  if (!variants || !Array.isArray(variants)) {
    return "Las variantes deben ser un arreglo";
  }

  if (variants.length === 0) {
    return "Debes agregar al menos una variante (talle y color)";
  }

  // Validar que cada variante tenga talle y color
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    
    if (!v.size || !v.color) {
      return `La variante ${i + 1} debe tener talle y color`;
    }

    if (v.stock === undefined || v.stock === null || v.stock < 0) {
      return `La variante ${v.size}-${v.color} tiene un stock inválido`;
    }
  }

  // Verificar combinaciones duplicadas
  const combinations = new Set();
  for (const v of variants) {
    const key = `${v.size}-${v.color}`;
    if (combinations.has(key)) {
      return `Hay variantes duplicadas: ${v.size} - ${v.color}`;
    }
    combinations.add(key);
  }

  return null;
}

/**
 * Busca una variante por su ID
 */
export function findVariantById(variants, variantId) {
  if (!variants || !Array.isArray(variants)) return null;
  return variants.find(v => v.id === variantId);
}

/**
 * Busca una variante por talle y color
 */
export function findVariantByAttributes(variants, size, color) {
  if (!variants || !Array.isArray(variants)) return null;
  return variants.find(v => v.size === size && v.color === color);
}

/**
 * Verifica si un producto tiene stock disponible en alguna variante
 */
export function hasAvailableStock(variants) {
  if (!variants || !Array.isArray(variants)) return false;
  return variants.some(v => v.stock > 0);
}

/**
 * Obtiene todas las tallas únicas de las variantes
 */
export function getUniqueSizes(variants) {
  if (!variants || !Array.isArray(variants)) return [];
  const sizes = variants.map(v => v.size);
  return [...new Set(sizes)];
}

/**
 * Obtiene todos los colores únicos de las variantes
 */
export function getUniqueColors(variants) {
  if (!variants || !Array.isArray(variants)) return [];
  const colors = variants.map(v => v.color);
  return [...new Set(colors)];
}

/**
 * Filtra variantes que tengan stock disponible
 */
export function getVariantsWithStock(variants) {
  if (!variants || !Array.isArray(variants)) return [];
  return variants.filter(v => v.stock > 0);
}

/**
 * Formatea el nombre de una variante para mostrar
 */
export function formatVariantName(variant) {
  return `${variant.size} - ${variant.color}`;
}
