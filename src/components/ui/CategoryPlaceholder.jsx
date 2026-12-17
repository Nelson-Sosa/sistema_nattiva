import { Package } from "lucide-react";

/**
 * Componente para mostrar placeholder de productos sin imagen
 * Muestra un ícono de paquete genérico con gradiente gris
 * 
 * @param {Object} props
 * @param {string} props.size - Tamaño del placeholder: "sm" | "md" | "lg" | "xl"
 * @param {string} props.className - Clases CSS adicionales
 */
export default function CategoryPlaceholder({
  size = "md",
  className = ""
}) {
  // Tamaños responsivos
  const sizeClasses = {
    sm: {
      container: "h-12 w-12",
      icon: "h-6 w-6"
    },
    md: {
      container: "h-16 w-16 sm:h-20 sm:w-20",
      icon: "h-8 w-8 sm:h-10 sm:w-10"
    },
    lg: {
      container: "h-24 w-24 sm:h-32 sm:w-32",
      icon: "h-12 w-12 sm:h-16 sm:w-16"
    },
    xl: {
      container: "h-48 w-48 sm:h-64 sm:w-64",
      icon: "h-24 w-24 sm:h-32 sm:w-32"
    }
  };
  
  const sizes = sizeClasses[size] || sizeClasses.md;
  
  return (
    <div className={`relative flex items-center justify-center rounded-lg ${className}`}>
      {/* Gradiente gris de fondo */}
      <div
        className={`
          flex items-center justify-center
          bg-gradient-to-br from-gray-400 to-gray-600
          ${sizes.container}
          rounded-lg
          transition-all duration-300
        `}
      >
        {/* Ícono de paquete */}
        <Package 
          className={`${sizes.icon} text-white drop-shadow-sm`}
          strokeWidth={1.5}
        />
      </div>
    </div>
  );
}
