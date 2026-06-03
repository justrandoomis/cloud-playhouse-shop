import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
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
const mapDbProductToProduct = (dbProduct: any): Product => ({
  id: dbProduct.id,
  name: dbProduct.name,
  nameKu: dbProduct.name_ku || dbProduct.name,
  nameEn: dbProduct.name_en || dbProduct.name,
  description: dbProduct.description || '',
  descriptionKu: dbProduct.description_ku || dbProduct.description || '',
  descriptionEn: dbProduct.description_en || dbProduct.description || '',
  price: Number(dbProduct.price),
  cost: Number(dbProduct.cost),
  image: dbProduct.image || '/logo.png',
  images: (dbProduct.images as string[]) || [],
  category: dbProduct.category,
  stock: dbProduct.stock || 0,
  barcode: dbProduct.barcode || '',
  createdAt: new Date(dbProduct.created_at),
  variants: (dbProduct.variants as ProductVariant[]) || [],
  videoUrl: dbProduct.video_url || '',
  dealType: dbProduct.deal_type || null,
  isHidden: dbProduct.is_hidden || false,
  shelfCode: dbProduct.shelf_code || '',
  preorderEnabled: dbProduct.preorder_enabled !== undefined ? dbProduct.preorder_enabled : true,
} as any);

export const useProducts = (adminMode = false) => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = async (adminMode = false) => {
    try {
      setLoading(true);
      
      let data, fetchError;
      
      if (adminMode) {
        // Admin: query base table (includes cost) - requires admin RLS
        const result = await supabase
          .from('products')
          .select('*')
          .order('created_at', { ascending: false });
        data = result.data;
        fetchError = result.error;
      } else {
        // Public: query view (excludes cost)
        const result = await supabase
          .from('products_public' as any)
          .select('*')
          .order('created_at', { ascending: false });
        data = result.data;
        fetchError = result.error;
      }

      if (fetchError) throw fetchError;

      setProducts((data || []).map(mapDbProductToProduct));
      setError(null);
    } catch (err: any) {
      console.error('Error fetching products:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const addProduct = async (product: Omit<Product, 'id' | 'createdAt'> & { barcode?: string }) => {
    try {
      // Generate barcode automatically if not provided
      const barcode = product.barcode || generateBarcode();
      
      const insertData = {
        name: product.name,
        name_ku: (product as any).nameKu || product.name,
        name_en: (product as any).nameEn || product.name,
        description: product.description,
        description_ku: (product as any).descriptionKu || product.description,
        description_en: (product as any).descriptionEn || product.description,
        price: product.price,
        cost: product.cost,
        image: product.image,
        images: product.images || [],
        category: product.category,
        stock: product.stock,
        variants: product.variants || [],
        barcode: barcode,
        video_url: (product as any).videoUrl || null,
        deal_type: (product as any).dealType || null,
        is_hidden: (product as any).isHidden || false,
        shelf_code: (product as any).shelfCode || null,
      };

      const { data, error: insertError } = await supabase
        .from('products')
        .insert(insertData as any)
        .select()
        .single();

      if (insertError) throw insertError;

      const newProduct = mapDbProductToProduct(data);
      setProducts(prev => [newProduct, ...prev]);
      return { success: true, product: newProduct };
    } catch (err: any) {
      console.error('Error adding product:', err);
      toast({ title: 'خطأ', description: 'فشل في إضافة المنتج', variant: 'destructive' });
      return { success: false, error: err.message };
    }
  };

  const updateProduct = async (id: string, updates: Partial<Product>) => {
    try {
      const updateData: any = {};
      if (updates.name !== undefined) updateData.name = updates.name;
      if ((updates as any).nameKu !== undefined) updateData.name_ku = (updates as any).nameKu;
      if ((updates as any).nameEn !== undefined) updateData.name_en = (updates as any).nameEn;
      if (updates.description !== undefined) updateData.description = updates.description;
      if ((updates as any).descriptionKu !== undefined) updateData.description_ku = (updates as any).descriptionKu;
      if ((updates as any).descriptionEn !== undefined) updateData.description_en = (updates as any).descriptionEn;
      if (updates.price !== undefined) updateData.price = updates.price;
      if (updates.cost !== undefined) updateData.cost = updates.cost;
      if (updates.image !== undefined) updateData.image = updates.image;
      if (updates.images !== undefined) updateData.images = updates.images;
      if (updates.category !== undefined) updateData.category = updates.category;
      if (updates.stock !== undefined) updateData.stock = updates.stock;
      if (updates.variants !== undefined) updateData.variants = updates.variants;
      if ((updates as any).barcode !== undefined) updateData.barcode = (updates as any).barcode;
      if ((updates as any).videoUrl !== undefined) updateData.video_url = (updates as any).videoUrl || null;
      if ((updates as any).dealType !== undefined) updateData.deal_type = (updates as any).dealType || null;
      if ((updates as any).isHidden !== undefined) updateData.is_hidden = (updates as any).isHidden;
      if ((updates as any).shelfCode !== undefined) updateData.shelf_code = (updates as any).shelfCode || null;
      if ((updates as any).preorderEnabled !== undefined) updateData.preorder_enabled = (updates as any).preorderEnabled;

      const { error: updateError } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', id);

      if (updateError) throw updateError;

      setProducts(prev => prev.map(p => 
        p.id === id ? { ...p, ...updates } : p
      ));
      return { success: true };
    } catch (err: any) {
      console.error('Error updating product:', err);
      toast({ title: 'خطأ', description: 'فشل في تحديث المنتج', variant: 'destructive' });
      return { success: false, error: err.message };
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
    } catch (err: any) {
      console.error('Error deleting product:', err);
      toast({ title: 'خطأ', description: 'فشل في حذف المنتج', variant: 'destructive' });
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchProducts(adminMode);
  }, [adminMode]);

  return { 
    products, 
    loading, 
    error, 
    refetch: fetchProducts, 
    addProduct, 
    updateProduct, 
    deleteProduct 
  };
};
