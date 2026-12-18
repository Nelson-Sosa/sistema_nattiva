import { useState, useEffect, useRef, useCallback } from "react";
import * as categoryService from "../services/categoryService";
import { useAdminData } from "../context/AdminDataContext";

export function useCategories() {
  const adminData = useAdminData();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(!adminData);
  const mountedRef = useRef(true);

  const load = useCallback(async () => {
    if (adminData) {
      await adminData.reloadCategories();
      return;
    }
    setLoading(true);
    try {
      const data = await categoryService.getCategories();
      if (mountedRef.current) setCategories(data);
    } catch {
      // handled by page
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [adminData]);

  useEffect(() => {
    if (adminData) return;
    mountedRef.current = true;
    load();
    return () => {
      mountedRef.current = false;
    };
  }, [adminData, load]);

  if (adminData) {
    return {
      categories: adminData.categories,
      loading: adminData.categoriesLoading,
      reload: adminData.reloadCategories,
    };
  }

  return { categories, loading, reload: load };
}
