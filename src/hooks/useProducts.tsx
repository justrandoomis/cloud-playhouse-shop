import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesUpdate } from '@/integrations/supabase/types';
import { Product, ProductVariant } from '@/types';
import { useToast } from './use-toast';

// Generate a unique barcode
const generateBarcode = () => {
  const prefix = '200'; // Custom prefix for internal products
  const timestamp = Date.now().toString().slice(-9);
  const random = Math.floor(Math.random() * 10);
  return `${prefix}${timestamp}${random}`;
};

// Convert database row to Product type
const mapDbProductToProduct = (dbProduct: Tables<'products'> | Tables<'products_public'>): Product => ({
  id: dbProduct.id,
  name: dbProduct.name || '',
  nameKu: dbProduct.name_ku || dbProduct.name,
  nameEn: dbProduct.name_en || dbProduct.name,
  description: dbProduct.description || '',
  descriptionKu: dbProduct.description_ku || dbProduct.description || '',
  descriptionEn: dbProduct.description_en || dbProduct.description || '',
  price: Number(dbProduct.price),
  cost: 'cost' in dbProduct ? Number(dbProduct.cost) : 0,
  image: dbProduct.image || '/logo.png',
  images: Array.isArray(dbProduct.images) ? dbProduct.images.filter((image): image is string => typeof image === 'string' && !!image) : [],
  category: dbProduct.category ?? '',
  stock: dbProduct.stock || 0,
  barcode: dbProduct.barcode || '',
  createdAt: new Date(dbProduct.created_at),
  variants: Array.isArray(dbProduct.variants) ? dbProduct.variants as unknown as ProductVariant[] : [],
  videoUrl: dbProduct.video_url || '',
  dealType: dbProduct.deal_type === 'choice' || dbProduct.deal_type === 'super_deals' ? dbProduct.deal_type : null,
  isHidden: 'is_hidden' in dbProduct && !!dbProduct.is_hidden,
  shelfCode: 'shelf_code' in dbProduct ? dbProduct.shelf_code || '' : '',
  preorderEnabled: dbProduct.preorder_enabled ?? true,
});

export const useProducts = (adminMode = false) => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      
      const { data, error } = adminMode
        ? await supabase.from('products').select('*').order('created_at', { ascending: false })
        : await supabase.from('products_public').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      setProducts((data || []).map(mapDbProductToProduct));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }, [adminMode]);

  const addProduct = async (product: Omit<Product, 'id' | 'createdAt'> & { barcode?: string }) => {
    try {
      // Generate barcode automatically if not provided
      const barcode = product.barcode || generateBarcode();
      
      const insertData = {
        name: product.name,
        name_ku: product.nameKu || product.name,
        name_en: product.nameEn || product.name,
        description: product.description,
        description_ku: product.descriptionKu || product.description,
        description_en: product.descriptionEn || product.description,
        price: product.price,
        cost: product.cost,
        image: product.image,
        images: product.images || [],
        category: product.category,
        stock: product.stock,
        variants: (product.variants ?? []).map(variant => ({ ...variant })),
        barcode: barcode,
        video_url: product.videoUrl || null,
        deal_type: product.dealType || null,
        is_hidden: product.isHidden || false,
        shelf_code: product.shelfCode || null,
        preorder_enabled: product.preorderEnabled ?? true,
      };

      const { data, error: insertError } = await supabase
        .from('products')
        .insert(insertData)
        .select()
        .single();

      if (insertError) throw insertError;

      const newProduct = mapDbProductToProduct(data);
      setProducts(prev => [newProduct, ...prev]);
      return { success: true, product: newProduct };
    } catch (err) {
      console.error('Error adding product:', err);
      toast({ title: 'خطأ', description: 'فشل في إضافة المنتج', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const updateData: TablesUpdate<'products'> = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.nameKu !== undefined) updateData.name_ku = updates.nameKu;
      if (updates.nameEn !== undefined) updateData.name_en = updates.nameEn;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.descriptionKu !== undefined) updateData.description_ku = updates.descriptionKu;
      if (updates.descriptionEn !== undefined) updateData.description_en = updates.descriptionEn;
      if (updates.price !== undefined) updateData.price = updates.price;
      if (updates.cost !== undefined) updateData.cost = updates.cost;
      if (updates.image !== undefined) updateData.image = updates.image;
      if (updates.images !== undefined) updateData.images = updates.images;
      if (updates.category !== undefined) updateData.category = updates.category;
      if (updates.stock !== undefined) updateData.stock = updates.stock;
      if (updates.variants !== undefined) updateData.variants = updates.variants.map(variant => ({ ...variant }));
      if (updates.barcode !== undefined) updateData.barcode = updates.barcode;
      if (updates.videoUrl !== undefined) updateData.video_url = updates.videoUrl || null;
      if (updates.dealType !== undefined) updateData.deal_type = updates.dealType || null;
      if (updates.isHidden !== undefined) updateData.is_hidden = updates.isHidden;
      if (updates.shelfCode !== undefined) updateData.shelf_code = updates.shelfCode || null;
      if (updates.preorderEnabled !== undefined) updateData.preorder_enabled = updates.preorderEnabled;

      const { error: updateError } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', id);

      if (updateError) throw updateError;

      setProducts(prev => prev.map(p => 
        p.id === id ? { ...p, ...updates } : p
      ));
      return { success: true };
    } catch (err) {
      console.error('Error updating product:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث المنتج', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const { error: deleteError } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setProducts(prev => prev.filter(p => p.id !== id));
      return { success: true };
    } catch (err) {
      console.error('Error deleting product:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف المنتج', variant: 'destructive' });
      return { success: false, error: err instanceof Error ? err.message : String(err) };
    }
  };

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  return { 
    products,
    setProducts,
    loading, 
    error, 
    refetch: fetchProducts, 
    addProduct, 
    updateProduct, 
    deleteProduct 
  };
};
