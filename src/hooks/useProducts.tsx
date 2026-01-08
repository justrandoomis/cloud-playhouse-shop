import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Product, ProductVariant } from '@/types';
import { useToast } from './use-toast';

// Convert database row to Product type
const mapDbProductToProduct = (dbProduct: any): Product => ({
  id: dbProduct.id,
  name: dbProduct.name,
  description: dbProduct.description || '',
  price: Number(dbProduct.price),
  cost: Number(dbProduct.cost),
  image: dbProduct.image || '/placeholder.svg',
  images: (dbProduct.images as string[]) || [],
  category: dbProduct.category,
  stock: dbProduct.stock || 0,
  createdAt: new Date(dbProduct.created_at),
  variants: (dbProduct.variants as ProductVariant[]) || [],
});

export const useProducts = () => {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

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

  const addProduct = async (product: Omit<Product, 'id' | 'createdAt'>) => {
    try {
      const insertData = {
        name: product.name,
        description: product.description,
        price: product.price,
        cost: product.cost,
        image: product.image,
        images: product.images || [],
        category: product.category,
        stock: product.stock,
        variants: product.variants || [],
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
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.price !== undefined) updateData.price = updates.price;
      if (updates.cost !== undefined) updateData.cost = updates.cost;
      if (updates.image !== undefined) updateData.image = updates.image;
      if (updates.images !== undefined) updateData.images = updates.images;
      if (updates.category !== undefined) updateData.category = updates.category;
      if (updates.stock !== undefined) updateData.stock = updates.stock;
      if (updates.variants !== undefined) updateData.variants = updates.variants;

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
    fetchProducts();
  }, []);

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
