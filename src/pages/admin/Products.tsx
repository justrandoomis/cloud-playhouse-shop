import { useState } from 'react';
import { Plus, Pencil, Trash2, Cloud, Search, Package, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useStore } from '@/context/StoreContext';
import { Product, ProductVariant, CATEGORIES } from '@/types';

const Products = () => {
  const { toast } = useToast();
  const { products, setProducts } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    cost: '',
    image: '',
    category: '',
    stock: '',
  });

  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [newVariant, setNewVariant] = useState({
    name: '',
    color: '#3B82F6',
    price: '',
    cost: '',
    stock: '',
  });

  const filteredProducts = products.filter(
    (product) =>
      product.name.includes(searchQuery) ||
      product.category.includes(searchQuery)
  );

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      cost: '',
      image: '',
      category: '',
      stock: '',
    });
    setVariants([]);
    setEditingProduct(null);
  };

  const openAddDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      description: product.description,
      price: product.price.toString(),
      cost: product.cost.toString(),
      image: product.image,
      category: product.category,
      stock: product.stock.toString(),
    });
    setVariants(product.variants || []);
    setIsDialogOpen(true);
  };

  const handleAddVariant = () => {
    if (!newVariant.name || !newVariant.price || !newVariant.cost) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء بيانات اللون',
        variant: 'destructive',
      });
      return;
    }

    const variant: ProductVariant = {
      id: `var_${Date.now()}`,
      name: newVariant.name,
      color: newVariant.color,
      price: parseFloat(newVariant.price),
      cost: parseFloat(newVariant.cost),
      stock: parseInt(newVariant.stock) || 0,
    };

    setVariants((prev) => [...prev, variant]);
    setNewVariant({
      name: '',
      color: '#3B82F6',
      price: '',
      cost: '',
      stock: '',
    });
  };

  const handleRemoveVariant = (variantId: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== variantId));
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.price || !formData.cost || !formData.category) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    const productData: Product = {
      id: editingProduct?.id || `${Date.now()}`,
      name: formData.name,
      description: formData.description,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost),
      image: formData.image || 'https://images.unsplash.com/photo-1558060370-d644479cb6f7?w=400&h=400&fit=crop',
      category: formData.category,
      stock: parseInt(formData.stock) || 0,
      createdAt: editingProduct?.createdAt || new Date(),
      variants: variants.length > 0 ? variants : undefined,
    };

    if (editingProduct) {
      setProducts((prev) =>
        prev.map((p) => (p.id === editingProduct.id ? productData : p))
      );
      toast({ title: 'تم تحديث المنتج بنجاح' });
    } else {
      setProducts((prev) => [productData, ...prev]);
      toast({ title: 'تم إضافة المنتج بنجاح' });
    }

    setIsDialogOpen(false);
    resetForm();
  };

  const handleDelete = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    toast({ title: 'تم حذف المنتج' });
  };

  const profit = (price: number, cost: number) => price - cost;
  const profitPercentage = (price: number, cost: number) =>
    cost > 0 ? ((price - cost) / cost * 100).toFixed(1) : '0';

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="p-3 bg-primary/10"
            style={{
              borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%',
            }}
          >
            <Package size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">إدارة المنتجات</h1>
            <p className="text-sm text-muted-foreground">{products.length} منتج</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={openAddDialog} 
              className="gap-2"
              style={{
                borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%',
              }}
            >
              <Plus size={18} />
              إضافة منتج
            </Button>
          </DialogTrigger>
          <DialogContent 
            className="max-w-2xl max-h-[90vh] overflow-y-auto"
            style={{ borderRadius: '25px' }}
          >
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Cloud size={20} className="text-primary fill-primary/20" />
                {editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <Label htmlFor="name">اسم المنتج *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="أدخل اسم المنتج"
                    className="mt-1"
                    style={{ borderRadius: '15px' }}
                  />
                </div>

                <div className="col-span-2">
                  <Label htmlFor="description">الوصف</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="وصف المنتج"
                    className="mt-1"
                    rows={3}
                    style={{ borderRadius: '15px' }}
                  />
                </div>

                <div>
                  <Label htmlFor="price">سعر البيع (د.ع) *</Label>
                  <Input
                    id="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
                <div>
                  <Label htmlFor="cost">التكلفة (د.ع) *</Label>
                  <Input
                    id="cost"
                    type="number"
                    value={formData.cost}
                    onChange={(e) => setFormData({ ...formData, cost: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              {formData.price && formData.cost && (
                <div 
                  className="bg-success/10 text-success p-3 text-sm"
                  style={{ borderRadius: '15px' }}
                >
                  الربح: {profit(parseFloat(formData.price), parseFloat(formData.cost)).toLocaleString()} د.ع
                  ({profitPercentage(parseFloat(formData.price), parseFloat(formData.cost))}%)
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">القسم *</Label>
                  <Select
                    value={formData.category}
                    onValueChange={(value) => setFormData({ ...formData, category: value })}
                  >
                    <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                      <SelectValue placeholder="اختر القسم" />
                    </SelectTrigger>
                    <SelectContent style={{ borderRadius: '15px' }}>
                      {CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="stock">الكمية المتوفرة</Label>
                  <Input
                    id="stock"
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="image">رابط الصورة</Label>
                <Input
                  id="image"
                  value={formData.image}
                  onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                  placeholder="https://..."
                  className="mt-1"
                  dir="ltr"
                  style={{ borderRadius: '15px' }}
                />
              </div>

              {/* Variants Section */}
              <Card style={{ borderRadius: '20px' }}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Palette size={16} className="text-primary" />
                    الألوان والخيارات (اختياري)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Existing Variants */}
                  {variants.length > 0 && (
                    <div className="space-y-2">
                      {variants.map((variant) => (
                        <div 
                          key={variant.id}
                          className="flex items-center justify-between p-2 bg-muted/50"
                          style={{ borderRadius: '12px' }}
                        >
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-6 h-6 border border-border"
                              style={{ backgroundColor: variant.color, borderRadius: '50%' }}
                            />
                            <span className="font-medium">{variant.name}</span>
                            <span className="text-sm text-muted-foreground">
                              {variant.price.toLocaleString()} د.ع | {variant.stock} قطعة
                            </span>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => handleRemoveVariant(variant.id)}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add New Variant */}
                  <div className="grid grid-cols-5 gap-2 items-end">
                    <div>
                      <Label className="text-xs">الاسم</Label>
                      <Input
                        value={newVariant.name}
                        onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })}
                        placeholder="أحمر"
                        className="mt-1 h-9"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">اللون</Label>
                      <Input
                        type="color"
                        value={newVariant.color}
                        onChange={(e) => setNewVariant({ ...newVariant, color: e.target.value })}
                        className="mt-1 h-9 p-1 cursor-pointer"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">السعر</Label>
                      <Input
                        type="number"
                        value={newVariant.price}
                        onChange={(e) => setNewVariant({ ...newVariant, price: e.target.value })}
                        placeholder="0"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">التكلفة</Label>
                      <Input
                        type="number"
                        value={newVariant.cost}
                        onChange={(e) => setNewVariant({ ...newVariant, cost: e.target.value })}
                        placeholder="0"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">المخزون</Label>
                      <Input
                        type="number"
                        value={newVariant.stock}
                        onChange={(e) => setNewVariant({ ...newVariant, stock: e.target.value })}
                        placeholder="0"
                        className="mt-1 h-9"
                        dir="ltr"
                        style={{ borderRadius: '10px' }}
                      />
                    </div>
                  </div>
                  <Button 
                    type="button"
                    variant="outline" 
                    size="sm"
                    onClick={handleAddVariant}
                    className="w-full gap-1"
                    style={{ borderRadius: '15px' }}
                  >
                    <Plus size={14} />
                    إضافة لون
                  </Button>
                </CardContent>
              </Card>

              <Button 
                onClick={handleSubmit} 
                className="w-full"
                style={{ borderRadius: '20px' }}
              >
                {editingProduct ? 'حفظ التعديلات' : 'إضافة المنتج'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="بحث عن منتج..."
          className="pr-10"
          style={{ borderRadius: '20px' }}
        />
      </div>

      {/* Products Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredProducts.map((product) => (
          <Card 
            key={product.id} 
            className="overflow-hidden"
            style={{ borderRadius: '25px' }}
          >
            <div className="relative">
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-40 object-cover"
              />
              <div 
                className="absolute -bottom-1 left-0 right-0 h-6 bg-card"
                style={{ borderRadius: '100% 100% 0 0 / 100% 100% 0 0' }}
              />
              {product.variants && product.variants.length > 0 && (
                <div className="absolute top-2 left-2 flex gap-1">
                  {product.variants.slice(0, 3).map((v) => (
                    <div 
                      key={v.id}
                      className="w-4 h-4 border-2 border-card shadow"
                      style={{ backgroundColor: v.color, borderRadius: '50%' }}
                    />
                  ))}
                  {product.variants.length > 3 && (
                    <div 
                      className="w-4 h-4 bg-muted text-[8px] flex items-center justify-center font-bold"
                      style={{ borderRadius: '50%' }}
                    >
                      +{product.variants.length - 3}
                    </div>
                  )}
                </div>
              )}
            </div>
            <CardContent className="p-4 -mt-2">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <h3 className="font-bold text-foreground line-clamp-1">{product.name}</h3>
                  <span className="text-xs text-muted-foreground">{product.category}</span>
                </div>
                <span 
                  className="text-xs bg-secondary px-2 py-1"
                  style={{ borderRadius: '20px' }}
                >
                  {product.stock} قطعة
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-sm mb-4">
                <div 
                  className="text-center bg-secondary/50 p-2"
                  style={{ borderRadius: '15px' }}
                >
                  <p className="text-muted-foreground text-xs">التكلفة</p>
                  <p className="font-bold text-xs">{product.cost.toLocaleString()}</p>
                </div>
                <div 
                  className="text-center bg-secondary/50 p-2"
                  style={{ borderRadius: '15px' }}
                >
                  <p className="text-muted-foreground text-xs">البيع</p>
                  <p className="font-bold text-primary text-xs">{product.price.toLocaleString()}</p>
                </div>
                <div 
                  className="text-center bg-success/10 p-2"
                  style={{ borderRadius: '15px' }}
                >
                  <p className="text-muted-foreground text-xs">الربح</p>
                  <p className="font-bold text-success text-xs">{(product.price - product.cost).toLocaleString()}</p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 gap-1"
                  onClick={() => openEditDialog(product)}
                  style={{ borderRadius: '15px' }}
                >
                  <Pencil size={14} />
                  تعديل
                </Button>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="text-destructive hover:text-destructive"
                      style={{ borderRadius: '15px' }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent style={{ borderRadius: '25px' }}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>حذف المنتج</AlertDialogTitle>
                      <AlertDialogDescription>
                        هل أنت متأكد من حذف "{product.name}"؟ لا يمكن التراجع عن هذا الإجراء.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel style={{ borderRadius: '15px' }}>إلغاء</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(product.id)}
                        className="bg-destructive hover:bg-destructive/90"
                        style={{ borderRadius: '15px' }}
                      >
                        حذف
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground">لا توجد منتجات</p>
        </div>
      )}
    </div>
  );
};

export default Products;
