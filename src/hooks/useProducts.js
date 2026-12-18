import { useState, useEffect } from "react";
import * as productService from "../services/productService";
import { useAdminData } from "../context/AdminDataContext";

export function useProducts() {
  const adminData = useAdminData();
  const [fallbackProducts, setFallbackProducts] = useState([]);
  const [fallbackLoading, setFallbackLoading] = useState(!adminData);

  useEffect(() => {
    if (adminData) return;
    setFallbackLoading(true);
    const unsubscribe = productService.subscribeToProducts(
      (data) => {
        setFallbackProducts(data);
        setFallbackLoading(false);
      },
      (error) => {
        console.error("Error al cargar productos:", error);
        setFallbackLoading(false);
      },
    );
    return () => unsubscribe();
  }, [adminData]);

  if (adminData) {
    return {
      products: adminData.products,
      loading: adminData.productsLoading,
      reload: () => {},
    };
  }

  return { products: fallbackProducts, loading: fallbackLoading, reload: () => {} };
}
