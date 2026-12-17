/**
 * Obtiene los estilos de color para una categoría específica
 * Usado para badges y avatares de productos sin imagen
 * 
 * @param {string} categoryName - Nombre de la categoría
 * @returns {Object} Objeto con bg, text, border
 */
export function getCategoryColor(categoryName) {
  const normalized = (categoryName || "").toLowerCase().trim();
  
  // Mapeo de categorías a colores
  const colorMap = {
    // Jeans - Azul
    jeans: {
      bg: "bg-blue-100",
      text: "text-blue-700",
      border: "border-blue-200"
    },
    
    // Remeras - Verde/Esmeralda
    remeras: {
      bg: "bg-emerald-100",
      text: "text-emerald-700",
      border: "border-emerald-200"
    },
    
    // Vestidos - Violeta
    vestidos: {
      bg: "bg-violet-100",
      text: "text-violet-700",
      border: "border-violet-200"
    },
    
    // Blusas/Tops - Ámbar
    blusas: {
      bg: "bg-amber-100",
      text: "text-amber-700",
      border: "border-amber-200"
    },
    tops: {
      bg: "bg-amber-100",
      text: "text-amber-700",
      border: "border-amber-200"
    },
    
    // Pantalones - Púrpura
    pantalones: {
      bg: "bg-purple-100",
      text: "text-purple-700",
      border: "border-purple-200"
    },
    
    // Camperas/Abrigos - Naranja
    camperas: {
      bg: "bg-orange-100",
      text: "text-orange-700",
      border: "border-orange-200"
    },
    abrigos: {
      bg: "bg-orange-100",
      text: "text-orange-700",
      border: "border-orange-200"
    },
    
    // Shorts - Cyan
    shorts: {
      bg: "bg-cyan-100",
      text: "text-cyan-700",
      border: "border-cyan-200"
    },
    
    // Polleras/Faldas - Rosa
    polleras: {
      bg: "bg-pink-100",
      text: "text-pink-700",
      border: "border-pink-200"
    },
    faldas: {
      bg: "bg-pink-100",
      text: "text-pink-700",
      border: "border-pink-200"
    },
    
    // Conjuntos - Indigo
    conjuntos: {
      bg: "bg-indigo-100",
      text: "text-indigo-700",
      border: "border-indigo-200"
    },
    
    // Accesorios - Amarillo
    accesorios: {
      bg: "bg-yellow-100",
      text: "text-yellow-700",
      border: "border-yellow-200"
    }
  };
  
  // Buscar coincidencia exacta
  if (colorMap[normalized]) {
    return colorMap[normalized];
  }
  
  // Buscar por palabra clave
  for (const [key, colors] of Object.entries(colorMap)) {
    if (normalized.includes(key)) {
      return colors;
    }
  }
  
  // Color por defecto - Gris azulado
  return {
    bg: "bg-slate-100",
    text: "text-slate-700",
    border: "border-slate-200"
  };
}

/**
 * Genera las iniciales de un nombre de producto
 * 
 * @param {string} productName - Nombre del producto
 * @returns {string} Iniciales (máximo 2 caracteres)
 */
export function getProductInitials(productName) {
  if (!productName) return "P";
  
  const words = productName.trim().split(/\s+/).filter(Boolean);
  
  if (words.length === 1) {
    // Una palabra: primera letra
    return words[0].substring(0, 2).toUpperCase();
  }
  
  // Múltiples palabras: primera letra de las dos primeras palabras
  return (words[0][0] + words[1][0]).toUpperCase();
}
