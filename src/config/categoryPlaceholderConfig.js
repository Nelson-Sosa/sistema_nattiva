import { 
  Shirt,
  Footprints,
  ShoppingBag,
  Glasses,
  Watch,
  Package,
  Wind,
  Users,
  Baby,
  Zap,
} from "lucide-react";

// Mapeo de categorías a íconos y colores
export const CATEGORY_CONFIG = {
  // Ropa superior
  remeras: {
    icon: Shirt,
    gradient: "from-blue-400 to-blue-600",
    color: "#3B82F6",
    name: "Remeras"
  },
  camisas: {
    icon: Shirt,
    gradient: "from-sky-400 to-sky-600",
    color: "#0EA5E9",
    name: "Camisas"
  },
  blusas: {
    icon: Shirt,
    gradient: "from-pink-400 to-pink-600",
    color: "#EC4899",
    name: "Blusas"
  },
  camperas: {
    icon: Wind,
    gradient: "from-orange-400 to-orange-600",
    color: "#F97316",
    name: "Camperas"
  },
  buzos: {
    icon: Shirt,
    gradient: "from-indigo-400 to-indigo-600",
    color: "#6366F1",
    name: "Buzos"
  },
  
  // Ropa inferior
  pantalones: {
    icon: Footprints,
    gradient: "from-purple-400 to-purple-600",
    color: "#8B5CF6",
    name: "Pantalones"
  },
  jeans: {
    icon: Footprints,
    gradient: "from-blue-500 to-blue-700",
    color: "#1D4ED8",
    name: "Jeans"
  },
  shorts: {
    icon: Footprints,
    gradient: "from-cyan-400 to-cyan-600",
    color: "#06B6D4",
    name: "Shorts"
  },
  polleras: {
    icon: Footprints,
    gradient: "from-rose-400 to-rose-600",
    color: "#F43F5E",
    name: "Polleras"
  },
  
  // Vestidos y conjuntos
  vestidos: {
    icon: Shirt,
    gradient: "from-fuchsia-400 to-fuchsia-600",
    color: "#C026D3",
    name: "Vestidos"
  },
  conjuntos: {
    icon: Users,
    gradient: "from-violet-400 to-violet-600",
    color: "#7C3AED",
    name: "Conjuntos"
  },
  
  // Calzado
  zapatillas: {
    icon: Footprints,
    gradient: "from-green-400 to-green-600",
    color: "#10B981",
    name: "Zapatillas"
  },
  zapatos: {
    icon: Footprints,
    gradient: "from-emerald-400 to-emerald-600",
    color: "#059669",
    name: "Zapatos"
  },
  sandalias: {
    icon: Footprints,
    gradient: "from-teal-400 to-teal-600",
    color: "#14B8A6",
    name: "Sandalias"
  },
  calzado: {
    icon: Footprints,
    gradient: "from-green-500 to-green-700",
    color: "#15803D",
    name: "Calzado"
  },
  
  // Accesorios
  accesorios: {
    icon: ShoppingBag,
    gradient: "from-amber-400 to-amber-600",
    color: "#F59E0B",
    name: "Accesorios"
  },
  gorras: {
    icon: ShoppingBag,
    gradient: "from-yellow-400 to-yellow-600",
    color: "#EAB308",
    name: "Gorras"
  },
  sombreros: {
    icon: ShoppingBag,
    gradient: "from-amber-500 to-amber-700",
    color: "#D97706",
    name: "Sombreros"
  },
  lentes: {
    icon: Glasses,
    gradient: "from-slate-400 to-slate-600",
    color: "#475569",
    name: "Lentes"
  },
  relojes: {
    icon: Watch,
    gradient: "from-gray-500 to-gray-700",
    color: "#374151",
    name: "Relojes"
  },
  
  // Deportiva
  deportiva: {
    icon: Zap,
    gradient: "from-lime-400 to-lime-600",
    color: "#84CC16",
    name: "Deportiva"
  },
  
  // Infantil
  infantil: {
    icon: Baby,
    gradient: "from-pink-300 to-pink-500",
    color: "#F472B6",
    name: "Infantil"
  },
  bebes: {
    icon: Baby,
    gradient: "from-pink-200 to-pink-400",
    color: "#FBCFE8",
    name: "Bebés"
  },
  
  // Fallback por defecto
  __default__: {
    icon: Package,
    gradient: "from-gray-400 to-gray-600",
    color: "#6B7280",
    name: "Producto"
  }
};

// Keywords para detección automática
export const CATEGORY_KEYWORDS = {
  remeras: ["remera", "camiseta", "polo", "musculosa", "top"],
  camisas: ["camisa"],
  blusas: ["blusa"],
  camperas: ["campera", "chaqueta", "cazadora", "jacket", "abrigo"],
  buzos: ["buzo", "sudadera", "hoodie", "sweater"],
  pantalones: ["pantalon", "jogger", "babucha"],
  jeans: ["jean", "denim"],
  shorts: ["short", "bermuda"],
  polleras: ["pollera", "falda"],
  vestidos: ["vestido"],
  conjuntos: ["conjunto", "set"],
  zapatillas: ["zapatilla", "sneaker", "deportiva"],
  zapatos: ["zapato", "mocasin"],
  sandalias: ["sandalia", "ojota", "chancla"],
  calzado: ["calzado", "bota"],
  accesorios: ["accesorio", "complemento"],
  gorras: ["gorra", "visera"],
  sombreros: ["sombrero"],
  lentes: ["lente", "anteojos", "gafa"],
  relojes: ["reloj"],
  deportiva: ["deporte", "gym", "fitness", "running"],
  infantil: ["niño", "niña", "infantil", "kid"],
  bebes: ["bebe", "baby"]
};

// Gradientes para fallback dinámico
const FALLBACK_GRADIENTS = [
  "from-gray-400 to-gray-600",
  "from-slate-400 to-slate-600",
  "from-zinc-400 to-zinc-600",
  "from-neutral-400 to-neutral-600",
  "from-stone-400 to-stone-600"
];

// Log de categorías sin mapeo
const unmappedCategories = new Set();

/**
 * Obtiene la configuración de placeholder para una categoría
 * @param {string} categoryId - ID de la categoría
 * @param {string} categoryName - Nombre de la categoría
 * @returns {Object} Configuración con icon, gradient, color, name
 */
export function getCategoryConfig(categoryId, categoryName) {
  // 1. Intentar mapeo directo por ID (normalizado)
  const normalizedId = categoryId?.toLowerCase().trim();
  if (normalizedId && CATEGORY_CONFIG[normalizedId]) {
    return CATEGORY_CONFIG[normalizedId];
  }
  
  // 2. Intentar buscar por nombre exacto (normalizado)
  const normalizedName = categoryName?.toLowerCase().trim();
  if (normalizedName) {
    const exactMatch = Object.entries(CATEGORY_CONFIG).find(
      ([key, config]) => config.name.toLowerCase() === normalizedName
    );
    
    if (exactMatch) {
      return exactMatch[1];
    }
  }
  
  // 3. Buscar por keywords en el nombre
  if (normalizedName) {
    for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
      if (keywords.some(keyword => normalizedName.includes(keyword))) {
        return CATEGORY_CONFIG[category];
      }
    }
  }
  
  // 4. Registrar categoría no mapeada para debugging
  if (categoryName && categoryName !== "Producto") {
    const logEntry = `${categoryName} (${categoryId || "sin-id"})`;
    if (!unmappedCategories.has(logEntry)) {
      unmappedCategories.add(logEntry);
      console.info(`💡 Nueva categoría detectada sin mapeo: "${categoryName}"`);
    }
  }
  
  // 5. Fallback con gradiente dinámico basado en hash del nombre
  const gradientIndex = Math.abs(hashCode(categoryName || "default")) % FALLBACK_GRADIENTS.length;
  
  return {
    icon: Package,
    gradient: FALLBACK_GRADIENTS[gradientIndex],
    color: "#6B7280",
    name: categoryName || "Producto"
  };
}

/**
 * Genera un hash simple para un string
 * @param {string} str - String a hashear
 * @returns {number} Hash numérico
 */
function hashCode(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convertir a 32bit integer
  }
  return hash;
}

/**
 * Obtiene la lista de categorías sin mapeo detectadas
 * @returns {Array<string>} Lista de categorías
 */
export function getUnmappedCategories() {
  return Array.from(unmappedCategories);
}

/**
 * Limpia el log de categorías sin mapeo
 */
export function clearUnmappedCategories() {
  unmappedCategories.clear();
}
