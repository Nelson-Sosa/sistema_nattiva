import { getCategoryConfig } from "../../config/categoryPlaceholderConfig";

/**
 * Componente para mostrar placeholder de productos sin imagen
 * Muestra un ícono y gradiente basado en la categoría del producto
 * 
 * @param {Object} props
 * @param {string} props.categoryId - ID de la categoría
 * @param {string} props.categoryName - Nombre de la categoría
 * @param {string} props.size - Tamaño del placeholder: "sm" | "md" | "lg" | "xl"
 * @param {boolean} props.showBadge - Mostrar badge con nombre de categoría
 * @param {string} props.className - Clases CSS adicionales
 */
export default function CategoryPlaceholder({
  categoryId,
  categoryName,
  size = "md",
  showBadge = false,
  className = ""
}) {
  const config = getCategoryConfig(categoryId, categoryName);
  const Icon = config.icon;
  
  // Tamaños responsivos
  const sizeClasses = {
    sm: {
      container: "h-12 w-12",
      icon: "h-6 w-6",
      badge: "text-[8px] px-1.5 py-0.5"
    },
    md: {
      container: "h-16 w-16 sm:h-20 sm:w-20",
      icon: "h-8 w-8 sm:h-10 sm:w-10",
      badge: "text-[9px] px-2 py-0.5"
    },
    lg: {
      container: "h-24 w-24 sm:h-32 sm:w-32",
      icon: "h-12 w-12 sm:h-16 sm:w-16",
      badge: "text-xs px-2.5 py-1"
    },
    xl: {
      container: "h-48 w-48 sm:h-64 sm:w-64",
      icon: "h-24 w-24 sm:h-32 sm:w-32",
      badge: "text-sm px-3 py-1.5"
    }
  };
  
  const sizes = sizeClasses[size] || sizeClasses.md;
  
  return (
    <div className={`relative flex items-center justify-center rounded-lg ${className}`}>
      {/* Gradiente de fondo */}
      <div
        className={`
          flex items-center justify-center
          bg-gradient-to-br ${config.gradient}
          ${sizes.container}
          rounded-lg
          transition-all duration-300
        `}
      >
        {/* Ícono */}
        <Icon 
          className={`${sizes.icon} text-white drop-shadow-sm`}
          strokeWidth={1.5}
        />
      </div>
      
      {/* Badge de categoría (opcional) */}
      {showBadge && (
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2">
          <span
            className={`
              inline-block rounded-full
              bg-white/90 backdrop-blur-sm
              ${sizes.badge}
              font-semibold text-gray-700
              shadow-sm
              whitespace-nowrap
            `}
          >
            {config.name}
          </span>
        </div>
      )}
    </div>
  );
}
