import { useState } from 'react';
import { Plus, Pencil, Trash2, Cloud, Search, Package, Palette, ChevronDown, ChevronUp, Filter, CheckCircle, XCircle, Grid3X3, List, EyeOff, Eye, MapPin, Package2 } from 'lucide-react';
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
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useProducts } from '@/hooks/useProducts';
import { useCategories } from '@/hooks/useCategories';
import { useTranslation } from '@/hooks/useTranslation';
import { Product, ProductVariant } from '@/types';
import ImageUploader from '@/components/ImageUploader';
import VariantImageUploader from '@/components/VariantImageUploader';
import BundlesManager from '@/components/admin/BundlesManager';
import VideoUploader from '@/components/VideoUploader';
import { Switch } from '@/components/ui/switch';

interface ProductImage {
  id: string;
  url: string;
  isMain: boolean;
}

const Products = () => {
  const { toast } = useToast();
  const { products, loading, addProduct, updateProduct, deleteProduct } = useProducts(true);
  const { categories } = useCategories();
  const { translateProductFields, translating } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [bundlesOpen, setBundlesOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  
  // Filters
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [stockFilter, setStockFilter] = useState<'all' | 'available' | 'out'>('all');

  // Category names from database
  const categoryNames = categories.map(c => c.name);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    cost: '',
    category: '',
    stock: '',
    barcode: '',
    videoUrl: '',
    dealType: '' as '' | 'super_deals' | 'choice',
    shelfCode: '',
    isHidden: false,
    preorderEnabled: true,
  });

  const [savingProduct, setSavingProduct] = useState(false);
  const [productImages, setProductImages] = useState<ProductImage[]>([]);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [showVariants, setShowVariants] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [newVariant, setNewVariant] = useState({
    name: '',
    color: '#3B82F6',
    price: '',
    cost: '',
    stock: '',
    image: '',
  });
  const [newOption, setNewOption] = useState({
    name: '',
    size: '',
    price: '',
    cost: '',
    stock: '',
    image: '',
  });

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.includes(searchQuery) || product.category.includes(searchQuery);
    const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(product.category);
    const matchesStock = stockFilter === 'all' || 
      (stockFilter === 'available' && product.stock > 0) ||
      (stockFilter === 'out' && product.stock === 0);
    return matchesSearch && matchesCategory && matchesStock;
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: '',
      cost: '',
      category: '',
      stock: '',
      barcode: '',
      videoUrl: '',
      dealType: '',
      shelfCode: '',
      isHidden: false,
      preorderEnabled: true,
    });
    setProductImages([]);
    setVariants([]);
    setShowVariants(false);
    setShowOptions(false);
    setNewVariant({ name: '', color: '#3B82F6', price: '', cost: '', stock: '', image: '' });
    setNewOption({ name: '', size: '', price: '', cost: '', stock: '', image: '' });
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
      category: product.category,
      stock: product.stock.toString(),
      barcode: product.barcode || '',
      videoUrl: product.videoUrl || '',
      dealType: product.dealType || '',
      shelfCode: product.shelfCode || '',
      isHidden: product.isHidden || false,
      preorderEnabled: product.preorderEnabled !== undefined ? product.preorderEnabled : true,
    });
    const images = [...new Set([product.image, ...(product.images ?? [])].filter(Boolean))];
    setProductImages(images.map((url, index) => ({ id: 'existing-' + index, url, isMain: index === 0 })));
    setVariants(product.variants || []);
    setShowVariants(!!product.variants?.some(variant => !!variant.color));
    setShowOptions(!!product.variants?.some(variant => !variant.color));
    setIsDialogOpen(true);
  };

  const handleAddVariant = async () => {
    if (!newVariant.name.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم اللون',
        variant: 'destructive',
      });
      return;
    }

    // Translate variant name
    toast({ title: 'جاري ترجمة اسم اللون...' });
    const translations = await translateProductFields(newVariant.name, '');

    const variant: ProductVariant = {
      id: `var_${Date.now()}`,
      name: newVariant.name,
      nameKu: translations?.nameKu || newVariant.name,
      nameEn: translations?.nameEn || newVariant.name,
      color: newVariant.color,
      image: newVariant.image || undefined,
      price: newVariant.price ? parseFloat(newVariant.price) : parseFloat(formData.price) || 0,
      cost: newVariant.cost ? parseFloat(newVariant.cost) : parseFloat(formData.cost) || 0,
      stock: newVariant.stock ? Number(newVariant.stock) : parseInt(formData.stock) || 0,
    };

    setVariants((prev) => [...prev, variant]);
    setNewVariant({ name: '', color: '#3B82F6', price: '', cost: '', stock: '', image: '' });
    toast({ title: 'تم إضافة اللون بنجاح' });
  };

  const handleAddOption = async () => {
    if (!newOption.name.trim()) {
      toast({
        title: 'خطأ',
        description: 'يرجى إدخال اسم الخيار',
        variant: 'destructive',
      });
      return;
    }

    // Translate option name
    toast({ title: 'جاري ترجمة اسم الخيار...' });
    const translations = await translateProductFields(newOption.name, '');

    const variant: ProductVariant = {
      id: `opt_${Date.now()}`,
      name: newOption.name,
      nameKu: translations?.nameKu || newOption.name,
      nameEn: translations?.nameEn || newOption.name,
      size: newOption.size || undefined,
      image: newOption.image || undefined,
      price: newOption.price ? parseFloat(newOption.price) : parseFloat(formData.price) || 0,
      cost: newOption.cost ? parseFloat(newOption.cost) : parseFloat(formData.cost) || 0,
      stock: newOption.stock ? Number(newOption.stock) : parseInt(formData.stock) || 0,
    };

    setVariants((prev) => [...prev, variant]);
    setNewOption({ name: '', size: '', price: '', cost: '', stock: '', image: '' });
    toast({ title: 'تم إضافة الخيار بنجاح' });
  };

  const handleRemoveVariant = (variantId: string) => {
    setVariants((prev) => prev.filter((v) => v.id !== variantId));
  };

  const handleSubmit = async () => {
    if (savingProduct) return;
    if (variants.some(variant => !Number.isSafeInteger(variant.stock) || variant.stock < 0 ||
        !Number.isFinite(variant.price) || variant.price < 0 || Number(variant.cost) < 0)) {
      toast({ title: 'تحقق من أسعار الخيارات وكمياتها', variant: 'destructive' });
      return;
    }
    if (!formData.name.trim() || !formData.price.trim() || !formData.cost.trim() ||
        [formData.price, formData.cost, formData.stock].some(value => !Number.isFinite(Number(value)) || Number(value) < 0) ||
        !Number.isSafeInteger(Number(formData.stock))) {
      toast({ title: 'تحقق من الاسم والسعر والتكلفة والكمية', variant: 'destructive' });
      return;
    }
    setSavingProduct(true);
    try {
      await saveProduct();
    } finally {
      setSavingProduct(false);
    }
  };

  const saveProduct = async () => {
    if (!formData.name || !formData.price || !formData.cost || !formData.category) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    const mainImage = productImages.find(img => img.isMain)?.url || 
                      productImages[0]?.url || 
                      '/logo.png';

    // Only translate if name or description changed (or adding new product)
    const nameChanged = !editingProduct || formData.name !== editingProduct.name;
    const descChanged = !editingProduct || formData.description !== (editingProduct.description || '');
    
    let translations: Awaited<ReturnType<typeof translateProductFields>> = null;
    if (nameChanged || descChanged) {
      toast({ title: 'جاري ترجمة النصوص...' });
      translations = await translateProductFields(formData.name, formData.description);
    }

    const productData = {
      name: formData.name,
      nameKu: translations?.nameKu || editingProduct?.nameKu || formData.name,
      nameEn: translations?.nameEn || editingProduct?.nameEn || formData.name,
      description: formData.description,
      descriptionKu: translations?.descriptionKu || editingProduct?.descriptionKu || formData.description,
      descriptionEn: translations?.descriptionEn || editingProduct?.descriptionEn || formData.description,
      price: parseFloat(formData.price),
      cost: parseFloat(formData.cost),
      image: mainImage,
      images: productImages.map(img => img.url),
      category: formData.category,
      stock: Number(formData.stock),
      variants,
      preorderEnabled: formData.preorderEnabled,
      barcode: formData.barcode || undefined,
      videoUrl: formData.videoUrl || null,
      dealType: formData.dealType || null,
      shelfCode: formData.shelfCode || null,
      isHidden: formData.isHidden,
    };

    if (editingProduct) {
      const result = await updateProduct(editingProduct.id, productData);
      if (result.success) {
        toast({ title: 'تم تحديث المنتج بنجاح' });
        setIsDialogOpen(false);
        resetForm();
      }
    } else {
      const result = await addProduct(productData);
      if (result.success) {
        toast({ title: 'تم إضافة المنتج بنجاح' });
        setIsDialogOpen(false);
        resetForm();
      }
    }
  };

  const handleDelete = async (productId: string) => {
    const result = await deleteProduct(productId);
    if (result.success) {
      toast({ title: 'تم حذف المنتج' });
    }
  };

  const profit = (price: number, cost: number) => price - cost;
  const profitPercentage = (price: number, cost: number) =>
    cost > 0 ? ((price - cost) / cost * 100).toFixed(1) : '0';

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category) 
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const clearFilters = () => {
    setSelectedCategories([]);
    setStockFilter('all');
    setSearchQuery('');
  };

  const activeFiltersCount = selectedCategories.length + (stockFilter !== 'all' ? 1 : 0);

  return (
    <div>
      {/* Header */}
      <div className="admin-heading flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <Package size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">إدارة المنتجات</h1>
            <p className="text-sm text-muted-foreground">{filteredProducts.length} من {products.length} منتج</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setBundlesOpen(true)}
            className="gap-2"
            style={{ borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%' }}
          >
            <Package2 size={18} />
            إضافة بندل
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button 
              onClick={openAddDialog} 
              className="gap-2"
              style={{ borderRadius: '50% 50% 50% 50% / 40% 40% 40% 40%' }}
            >
              <Plus size={18} />
              إضافة منتج
            </Button>
          </DialogTrigger>
          <DialogContent data-admin-dialog="" dir="rtl" lang="ar"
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
              {/* Basic Info */}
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
                      {categoryNames.map((cat) => (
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

              {/* Deal Type */}
              <div>
                <Label>قسم العروض (اختياري)</Label>
                <Select
                  value={formData.dealType || 'none'}
                  onValueChange={(value) => setFormData({ ...formData, dealType: value === 'none' ? '' : value as 'super_deals' | 'choice' })}
                >
                  <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
                    <SelectValue placeholder="بدون عرض" />
                  </SelectTrigger>
                  <SelectContent style={{ borderRadius: '15px' }}>
                    <SelectItem value="none">بدون عرض</SelectItem>
                    <SelectItem value="super_deals">🔥 Super Deals</SelectItem>
                    <SelectItem value="choice">⭐ Choice</SelectItem>
                  </SelectContent>
                </Select>
               </div>

              {/* Shelf Code */}
              <div>
                <Label htmlFor="shelfCode" className="flex items-center gap-2">
                  <MapPin size={14} className="text-primary" />
                  رمز الرف (للوصول السريع)
                </Label>
                <div className="flex gap-2 mt-1">
                  <Select
                    value={formData.shelfCode || '__none__'}
                    onValueChange={(value) => setFormData({ ...formData, shelfCode: value === '__none__' ? '' : value })}
                  >
                    <SelectTrigger className="flex-1" style={{ borderRadius: '15px' }}>
                      <SelectValue placeholder="اختر رف" />
                    </SelectTrigger>
                    <SelectContent style={{ borderRadius: '15px' }}>
                      <SelectItem value="__none__">بدون رف</SelectItem>
                      {(() => {
                        const shelves = new Set<string>();
                        products.forEach((p) => { if (p.shelfCode?.trim()) shelves.add(p.shelfCode.trim()); });
                        return Array.from(shelves).sort().map(s => (
                          <SelectItem key={s} value={s}>📍 رف {s}</SelectItem>
                        ));
                      })()}
                    </SelectContent>
                  </Select>
                  <Input
                    value={formData.shelfCode}
                    onChange={(e) => setFormData({ ...formData, shelfCode: e.target.value.toUpperCase() })}
                    placeholder="أو أدخل رمز جديد"
                    className="w-40"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              {/* Hide Product Toggle */}
              <div className="flex items-center justify-between p-3 bg-muted/50" style={{ borderRadius: '15px' }}>
                <div>
                  <Label className="flex items-center gap-2 cursor-pointer">
                    <EyeOff size={14} className="text-warning" />
                    إخفاء المنتج عن المستخدمين
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">المنتج لن يظهر في المتجر لكن يبقى محفوظاً</p>
                </div>
                <Switch
                  aria-label="إخفاء المنتج عن المستخدمين"
                  checked={formData.isHidden}
                  onCheckedChange={(checked) => setFormData({ ...formData, isHidden: checked })}
                />
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-muted/50 p-3">
                <Label htmlFor="allow-preorder">السماح بالطلب المسبق عند نفاد المخزون</Label>
                <Switch id="allow-preorder" checked={formData.preorderEnabled}
                  onCheckedChange={preorderEnabled => setFormData({ ...formData, preorderEnabled })} />
              </div>

              {editingProduct && editingProduct.barcode && (
                <div>
                  <Label htmlFor="barcode">الباركود (تلقائي)</Label>
                  <Input
                    id="barcode"
                    value={formData.barcode}
                    readOnly
                    className="mt-1 bg-muted"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              )}

              {/* Video Upload or URL */}
              <div>
                <Label>فيديو المنتج</Label>
                <VideoUploader
                  value={formData.videoUrl}
                  onChange={(url) => setFormData({ ...formData, videoUrl: url })}
                />
                <div className="mt-2">
                  <Label htmlFor="videoUrl" className="text-xs text-muted-foreground">أو الصق رابط فيديو (يوتيوب / فيسبوك / انستغرام)</Label>
                  <Input
                    id="videoUrl"
                    value={formData.videoUrl}
                    onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                    placeholder="https://youtube.com/... أو https://facebook.com/..."
                    className="mt-1"
                    dir="ltr"
                    style={{ borderRadius: '15px' }}
                  />
                </div>
              </div>

              {/* Image Upload - No limit */}
              <div>
                <Label>صور المنتج (بدون حد)</Label>
                <div className="mt-2">
                  <ImageUploader
                    images={productImages}
                    onImagesChange={setProductImages}
                  />
                </div>
              </div>

              {/* Colors Section - Toggle */}
              <Collapsible open={showVariants} onOpenChange={setShowVariants}>
                <Card style={{ borderRadius: '20px' }}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors pb-3">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Palette size={16} className="text-primary" />
                          الألوان (اختياري)
                        </div>
                        {showVariants ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-4 pt-0">
                      {variants.filter(v => v.color).length > 0 && (
                        <div className="space-y-2">
                          {variants.filter(v => v.color).map((variant) => (
                            <div 
                              key={variant.id}
                              className="flex items-center justify-between p-2 bg-muted/50"
                              style={{ borderRadius: '12px' }}
                            >
                              <div className="flex items-center gap-3">
                                {variant.image ? (
                                  <img 
                                    src={variant.image} 
                                    alt={variant.name}
                                    className="w-8 h-8 rounded-lg object-cover border border-border"
                                  />
                                ) : (
                                  <div 
                                    className="w-6 h-6 border border-border"
                                    style={{ backgroundColor: variant.color, borderRadius: '50%' }}
                                  />
                                )}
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

                      <div className="grid grid-cols-5 gap-2 items-end">
                        <div>
                          <Label className="text-xs">الاسم *</Label>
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
                            placeholder="اختياري"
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
                            placeholder="اختياري"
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
                            placeholder="اختياري"
                            className="mt-1 h-9"
                            dir="ltr"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                      </div>
                      
                      {/* Image uploader for variant */}
                      <div className="flex items-center gap-3">
                        <Label className="text-xs">صورة اللون:</Label>
                        <VariantImageUploader
                          imageUrl={newVariant.image}
                          onImageChange={(url) => setNewVariant({ ...newVariant, image: url })}
                        />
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
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              {/* Options Section - Toggle */}
              <Collapsible open={showOptions} onOpenChange={setShowOptions}>
                <Card style={{ borderRadius: '20px' }}>
                  <CollapsibleTrigger asChild>
                    <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors pb-3">
                      <CardTitle className="text-sm flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Package size={16} className="text-primary" />
                          الخيارات / المقاسات (اختياري)
                        </div>
                        {showOptions ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </CardTitle>
                    </CardHeader>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <CardContent className="space-y-4 pt-0">
                      {variants.filter(v => !v.color).length > 0 && (
                        <div className="space-y-2">
                          {variants.filter(v => !v.color).map((variant) => (
                            <div 
                              key={variant.id}
                              className="flex items-center justify-between p-2 bg-muted/50"
                              style={{ borderRadius: '12px' }}
                            >
                              <div className="flex items-center gap-3">
                                {variant.image && (
                                  <img 
                                    src={variant.image} 
                                    alt={variant.name}
                                    className="w-8 h-8 rounded-lg object-cover"
                                  />
                                )}
                                <span className="font-medium">{variant.name}</span>
                                {variant.size && (
                                  <span className="text-xs bg-secondary px-2 py-0.5 rounded-full">
                                    {variant.size}
                                  </span>
                                )}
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

                      <div className="grid grid-cols-5 gap-2 items-end">
                        <div>
                          <Label className="text-xs">الاسم *</Label>
                          <Input
                            value={newOption.name}
                            onChange={(e) => setNewOption({ ...newOption, name: e.target.value })}
                            placeholder="صغير"
                            className="mt-1 h-9"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">المقاس</Label>
                          <Input
                            value={newOption.size}
                            onChange={(e) => setNewOption({ ...newOption, size: e.target.value })}
                            placeholder="S, M, L"
                            className="mt-1 h-9"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">السعر</Label>
                          <Input
                            type="number"
                            value={newOption.price}
                            onChange={(e) => setNewOption({ ...newOption, price: e.target.value })}
                            placeholder="اختياري"
                            className="mt-1 h-9"
                            dir="ltr"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">التكلفة</Label>
                          <Input
                            type="number"
                            value={newOption.cost}
                            onChange={(e) => setNewOption({ ...newOption, cost: e.target.value })}
                            placeholder="اختياري"
                            className="mt-1 h-9"
                            dir="ltr"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">المخزون</Label>
                          <Input
                            type="number"
                            value={newOption.stock}
                            onChange={(e) => setNewOption({ ...newOption, stock: e.target.value })}
                            placeholder="اختياري"
                            className="mt-1 h-9"
                            dir="ltr"
                            style={{ borderRadius: '10px' }}
                          />
                        </div>
                      </div>
                      
                      {/* Image uploader for option */}
                      <div className="flex items-center gap-3">
                        <Label className="text-xs">صورة الخيار (اختياري):</Label>
                        <VariantImageUploader
                          imageUrl={newOption.image}
                          onImageChange={(url) => setNewOption({ ...newOption, image: url })}
                        />
                      </div>
                      
                      <Button 
                        type="button"
                        variant="outline" 
                        size="sm"
                        onClick={handleAddOption}
                        className="w-full gap-1"
                        style={{ borderRadius: '15px' }}
                      >
                        <Plus size={14} />
                        إضافة خيار
                      </Button>
                    </CardContent>
                  </CollapsibleContent>
                </Card>
              </Collapsible>

              <Button 
                disabled={savingProduct || translating}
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
      </div>

      <BundlesManager open={bundlesOpen} onOpenChange={setBundlesOpen} products={products} />


      {/* Search & Filters */}
      <Card className="mb-6" style={{ borderRadius: '20px' }}>
        <CardContent className="p-4">
          <div className="flex flex-col xl:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="بحث عن منتج..." placeholder="بحث عن منتج..."
                className="pr-10"
                style={{ borderRadius: '15px' }}
              />
            </div>

            {/* Filter Controls */}
            <div className="flex flex-wrap gap-2 items-center">
              {/* Category Filter */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="gap-2" style={{ borderRadius: '15px' }}>
                    <Filter size={16} />
                    الأقسام
                    {selectedCategories.length > 0 && (
                      <Badge variant="secondary" className="mr-1 h-5 px-1.5">
                        {selectedCategories.length}
                      </Badge>
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56" style={{ borderRadius: '15px' }}>
                  <DropdownMenuLabel>
                    <div className="flex items-center gap-2">
                      <Search size={14} />
                      <span>اختر الأقسام</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {categoryNames.map((cat) => (
                    <DropdownMenuCheckboxItem
                      key={cat}
                      checked={selectedCategories.includes(cat)}
                      onCheckedChange={() => toggleCategory(cat)}
                    >
                      {cat}
                    </DropdownMenuCheckboxItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              {/* Stock Filter */}
              <div className="flex gap-1 bg-muted p-1" style={{ borderRadius: '15px' }}>
                <Button
                  variant={stockFilter === 'all' ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-pressed={stockFilter === 'all'} onClick={() => setStockFilter('all')}
                  className="h-8 px-3"
                  style={{ borderRadius: '12px' }}
                >
                  الكل
                </Button>
                <Button
                  variant={stockFilter === 'available' ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-pressed={stockFilter === 'available'} onClick={() => setStockFilter('available')}
                  className="h-8 px-3 gap-1"
                  style={{ borderRadius: '12px' }}
                >
                  <CheckCircle size={14} className="text-success" />
                  متوفر
                </Button>
                <Button
                  variant={stockFilter === 'out' ? 'secondary' : 'ghost'}
                  size="sm"
                  aria-pressed={stockFilter === 'out'} onClick={() => setStockFilter('out')}
                  className="h-8 px-3 gap-1"
                  style={{ borderRadius: '12px' }}
                >
                  <XCircle size={14} className="text-destructive" />
                  نفذ
                </Button>
              </div>

              {/* View Toggle */}
              <div className="flex gap-1 bg-muted p-1" style={{ borderRadius: '15px' }}>
                <Button
                  variant={viewMode === 'list' ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-label="عرض كقائمة" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}
                  className="h-8 w-8"
                  style={{ borderRadius: '10px' }}
                >
                  <List size={16} />
                </Button>
                <Button
                  variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                  size="icon"
                  aria-label="عرض كشبكة" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}
                  className="h-8 w-8"
                  style={{ borderRadius: '10px' }}
                >
                  <Grid3X3 size={16} />
                </Button>
              </div>

              {/* Clear Filters */}
              {activeFiltersCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-foreground"
                >
                  مسح الفلاتر ({activeFiltersCount})
                </Button>
              )}
            </div>
          </div>

          {/* Active Filters Tags */}
          {selectedCategories.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-border">
              {selectedCategories.map(cat => (
                <Badge 
                  key={cat} 
                  variant="outline" 
                  className="gap-1 cursor-pointer hover:bg-destructive/10"
                  onClick={() => toggleCategory(cat)}
                  style={{ borderRadius: '10px' }}
                >
                  {cat}
                  <XCircle size={12} />
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Products List View */}
      {viewMode === 'list' ? (
        <div className="space-y-3">
          {filteredProducts.map((product) => (
            <Card 
              key={product.id} 
              className={`overflow-hidden hover:shadow-md transition-shadow ${product.isHidden ? 'opacity-60' : ''}`}
              style={{ borderRadius: '20px' }}
            >
              <CardContent className="p-3">
                <div className="flex gap-3">
                  {/* Image */}
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex-shrink-0 overflow-hidden" style={{ borderRadius: '12px' }}>
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                    {product.variants && product.variants.length > 0 && (
                      <div className="absolute bottom-0.5 right-0.5 flex gap-0.5">
                        {product.variants.slice(0, 3).map((v) => (
                          v.color && (
                            <div 
                              key={v.id}
                              className="w-2.5 h-2.5 border border-card shadow"
                              style={{ backgroundColor: v.color, borderRadius: '50%' }}
                            />
                          )
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-foreground text-sm sm:text-base line-clamp-1">{product.name}</h3>
                    <div className="flex flex-wrap items-center gap-1 mt-1">
                      <Badge variant="secondary" className="text-xs" style={{ borderRadius: '8px' }}>
                        {product.category}
                      </Badge>
                      <span className={`text-xs px-1.5 py-0.5 ${product.stock > 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`} style={{ borderRadius: '6px' }}>
                        {product.stock > 0 ? `${product.stock}` : 'نفذ'}
                      </span>
                      {product.isHidden && (
                        <span className="text-xs px-1.5 py-0.5 bg-warning/10 text-warning flex items-center gap-0.5" style={{ borderRadius: '6px' }}>
                          <EyeOff size={10} /> مخفي
                        </span>
                      )}
                      {product.shelfCode && (
                        <span className="text-xs px-1.5 py-0.5 bg-primary/10 text-primary font-mono font-bold" style={{ borderRadius: '6px' }}>
                          📍 {product.shelfCode}
                        </span>
                      )}
                    </div>
                    
                    {/* Prices - Mobile */}
                    <div className="flex items-center gap-2 mt-2 text-xs sm:text-sm">
                      <span className="text-primary font-bold">{product.price.toLocaleString()} د.ع</span>
                      <span className="text-success">+{(product.price - product.cost).toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1 shrink-0">
                    <Button
                      variant="outline"
                      size="icon"
                      className={`h-8 w-8 ${product.isHidden ? 'text-warning' : ''}`}
                      onClick={async () => {
                        const result = await updateProduct(product.id, { isHidden: !product.isHidden });
                        if (result.success) toast({ title: product.isHidden ? 'تم إظهار المنتج' : 'تم إخفاء المنتج' });
                      }}
                      style={{ borderRadius: '10px' }}
                      title={product.isHidden ? 'إظهار المنتج' : 'إخفاء المنتج'}
                    >
                      {product.isHidden ? <Eye size={14} /> : <EyeOff size={14} />}
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => openEditDialog(product)}
                      style={{ borderRadius: '10px' }}
                    >
                      <Pencil size={14} />
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button 
                          variant="outline" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          style={{ borderRadius: '10px' }}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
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
                </div>

                {/* Mobile Prices */}
                <div className="flex sm:hidden gap-2 px-3 pb-3">
                  <div className="flex-1 text-center p-2 bg-muted/50" style={{ borderRadius: '10px' }}>
                    <p className="text-xs text-muted-foreground">التكلفة</p>
                    <p className="font-bold text-xs">{product.cost.toLocaleString()}</p>
                  </div>
                  <div className="flex-1 text-center p-2 bg-muted/50" style={{ borderRadius: '10px' }}>
                    <p className="text-xs text-muted-foreground">البيع</p>
                    <p className="font-bold text-xs text-primary">{product.price.toLocaleString()}</p>
                  </div>
                  <div className="flex-1 text-center p-2 bg-success/10" style={{ borderRadius: '10px' }}>
                    <p className="text-xs text-muted-foreground">الربح</p>
                    <p className="font-bold text-xs text-success">{(product.price - product.cost).toLocaleString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        /* Grid View */
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredProducts.map((product) => (
            <Card 
              key={product.id} 
              className="overflow-hidden"
              style={{ borderRadius: '25px' }}
            >
              <div className="relative aspect-square">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
                <div 
                  className="absolute -bottom-1 left-0 right-0 h-6 bg-card"
                  style={{ borderRadius: '100% 100% 0 0 / 100% 100% 0 0' }}
                />
                {product.variants && product.variants.length > 0 && (
                  <div className="absolute top-2 left-2 flex gap-1">
                    {product.variants.slice(0, 3).map((v) => (
                      v.color && (
                        <div 
                          key={v.id}
                          className="w-4 h-4 border-2 border-card shadow"
                          style={{ backgroundColor: v.color, borderRadius: '50%' }}
                        />
                      )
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
                    className={`text-xs px-2 py-1 ${product.stock > 0 ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}
                    style={{ borderRadius: '20px' }}
                  >
                    {product.stock > 0 ? `${product.stock} قطعة` : 'نفذ'}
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
                    <AlertDialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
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
      )}

      {filteredProducts.length === 0 && (
        <div className="admin-empty text-center py-12">
          <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground">لا توجد منتجات</p>
          {activeFiltersCount > 0 && (
            <Button variant="link" onClick={clearFilters} className="mt-2">
              مسح الفلاتر
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default Products;
