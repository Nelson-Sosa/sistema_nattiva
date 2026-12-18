import { createContext, useContext, useEffect, useState, useCallback } from "react";
import * as productService from "../services/productService";
import * as categoryService from "../services/categoryService";

const AdminDataContext = createContext(null);

export function AdminDataProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);

  // Una sola suscripción en tiempo real a productos mientras el usuario está en /admin/*
  useEffect(() => {
    const unsubscribe = productService.subscribeToProducts(
      (data) => {
        setProducts(data);
        setProductsLoading(false);
      },
      (error) => {
        console.error("Error al cargar productos:", error);
        setProductsLoading(false);
      },
    );
    return () => unsubscribe();
  }, []);

  const loadCategories = useCallback(async ({ forceRefresh = false } = {}) => {
    try {
      if (forceRefresh) {
        categoryService.invalidateCategoriesCache();
      }
      const data = await categoryService.getCategories();
      setCategories(data);
    } catch {
      // handled by caller if needed
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const reloadCategories = useCallback(
    () => loadCategories({ forceRefresh: true }),
    [loadCategories],
  );

  return (
    <AdminDataContext.Provider
      value={{
        products,
        productsLoading,
        categories,
        categoriesLoading,
        reloadCategories,
      }}
    >
      {children}
    </AdminDataContext.Provider>
  );
}

export function useAdminData() {
  return useContext(AdminDataContext);
}
