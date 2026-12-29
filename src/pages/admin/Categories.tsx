import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Cloud, GripVertical, ArrowUp, ArrowDown } from 'lucide-react';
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
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface Category {
  id: string;
  name: string;
  icon: string | null;
  sort_order: number;
}

const Categories = () => {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({ name: '', icon: '' });

  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });
    
    if (error) {
      toast({ title: 'خطأ في تحميل الأقسام', variant: 'destructive' });
    } else {
      setCategories(data || []);
    }
    setIsLoading(false);
  }, [toast]);

  useEffect(() => {
    void fetchCategories();
  }, [fetchCategories]);

  const handleSubmit = async () => {
    if (!formData.name.trim()) {
      toast({ title: 'يرجى إدخال اسم القسم', variant: 'destructive' });
      return;
    }

    if (editingCategory) {
      const { error } = await supabase
        .from('categories')
        .update({ name: formData.name, icon: formData.icon || null })
        .eq('id', editingCategory.id);

      if (error) {
        toast({ title: 'خطأ في تحديث القسم', variant: 'destructive' });
      } else {
        toast({ title: 'تم تحديث القسم' });
        fetchCategories();
      }
    } else {
      const maxOrder = Math.max(...categories.map(c => c.sort_order), -1);
      const { error } = await supabase
        .from('categories')
        .insert({ name: formData.name, icon: formData.icon || null, sort_order: maxOrder + 1 });

      if (error) {
        toast({ title: 'خطأ في إضافة القسم', variant: 'destructive' });
      } else {
        toast({ title: 'تم إضافة القسم' });
        fetchCategories();
      }
    }

    setIsDialogOpen(false);
    setFormData({ name: '', icon: '' });
    setEditingCategory(null);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) {
      toast({ title: 'خطأ في حذف القسم', variant: 'destructive' });
    } else {
      toast({ title: 'تم حذف القسم' });
      fetchCategories();
    }
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const newCategories = [...categories];
    const temp = newCategories[index].sort_order;
    newCategories[index].sort_order = newCategories[index - 1].sort_order;
    newCategories[index - 1].sort_order = temp;

    await Promise.all([
      supabase.from('categories').update({ sort_order: newCategories[index].sort_order }).eq('id', newCategories[index].id),
      supabase.from('categories').update({ sort_order: newCategories[index - 1].sort_order }).eq('id', newCategories[index - 1].id),
    ]);
    fetchCategories();
  };

  const handleMoveDown = async (index: number) => {
    if (index === categories.length - 1) return;
    const newCategories = [...categories];
    const temp = newCategories[index].sort_order;
    newCategories[index].sort_order = newCategories[index + 1].sort_order;
    newCategories[index + 1].sort_order = temp;

    await Promise.all([
      supabase.from('categories').update({ sort_order: newCategories[index].sort_order }).eq('id', newCategories[index].id),
      supabase.from('categories').update({ sort_order: newCategories[index + 1].sort_order }).eq('id', newCategories[index + 1].id),
    ]);
    fetchCategories();
  };

  const openAddDialog = () => {
    setEditingCategory(null);
    setFormData({ name: '', icon: '' });
    setIsDialogOpen(true);
  };

  const openEditDialog = (category: Category) => {
    setEditingCategory(category);
    setFormData({ name: category.name, icon: category.icon || '' });
    setIsDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Cloud size={48} className="text-primary animate-pulse" />
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="admin-heading flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center mb-6">
        <div className="flex items-center gap-3">
          <div 
            className="p-3 bg-primary/10"
            style={{ borderRadius: '60% 40% 60% 40% / 50% 60% 40% 50%' }}
          >
            <Cloud size={24} className="text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">إدارة الأقسام</h1>
            <p className="text-sm text-muted-foreground">{categories.length} قسم</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openAddDialog} className="gap-2" style={{ borderRadius: '20px' }}>
              <Plus size={18} />
              إضافة قسم
            </Button>
          </DialogTrigger>
          <DialogContent data-admin-dialog="" dir="rtl" lang="ar" style={{ borderRadius: '25px' }}>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Cloud size={20} className="text-primary fill-primary/20" />
                {editingCategory ? 'تعديل القسم' : 'إضافة قسم جديد'}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label>اسم القسم *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="أدخل اسم القسم"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                />
              </div>
              <div>
                <Label>اسم الأيقونة (اختياري)</Label>
                <Input
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="مثال: Baby, Gamepad, Puzzle"
                  className="mt-1"
                  style={{ borderRadius: '15px' }}
                  dir="ltr"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  أسماء الأيقونات من Lucide Icons
                </p>
              </div>
              <Button onClick={handleSubmit} className="w-full" style={{ borderRadius: '20px' }}>
                {editingCategory ? 'حفظ التعديلات' : 'إضافة القسم'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Categories List */}
      <div className="space-y-3">
        {categories.map((category, index) => (
          <Card key={category.id} style={{ borderRadius: '20px' }}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="flex flex-col gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleMoveUp(index)}
                  disabled={index === 0}
                >
                  <ArrowUp size={14} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleMoveDown(index)}
                  disabled={index === categories.length - 1}
                >
                  <ArrowDown size={14} />
                </Button>
              </div>

              <div 
                className="p-3 bg-primary/10"
                style={{ borderRadius: '50%' }}
              >
                <Cloud size={20} className="text-primary" />
              </div>

              <div className="flex-1">
                <h3 className="font-bold text-foreground">{category.name}</h3>
                {category.icon && (
                  <p className="text-xs text-muted-foreground">أيقونة: {category.icon}</p>
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEditDialog(category)}
                  style={{ borderRadius: '15px' }}
                >
                  <Pencil size={14} />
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
                      <AlertDialogTitle>حذف القسم</AlertDialogTitle>
                      <AlertDialogDescription>
                        هل أنت متأكد من حذف "{category.name}"؟
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel style={{ borderRadius: '15px' }}>إلغاء</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(category.id)}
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

      {categories.length === 0 && (
        <div className="admin-empty text-center py-12">
          <Cloud size={64} className="text-muted-foreground mx-auto mb-4 opacity-50" />
          <p className="text-muted-foreground">لا توجد أقسام</p>
        </div>
      )}
    </div>
  );
};

export default Categories;
