import React, { useState, useEffect } from 'react';
import { MapPin, Plus, Pencil, Trash2, Check, Cloud, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { useAddresses } from '@/hooks/useAddresses';

import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { DeliveryAddress, IRAQI_PROVINCES } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface AddressManagerProps {
  selectable?: boolean;
  selectedId?: string;
  onSelect?: (address: DeliveryAddress | undefined) => void;
}

const AddressManager: React.FC<AddressManagerProps> = ({
  selectable = false,
  selectedId,
  onSelect,
}) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { t } = useLanguage();
  const { 
    addresses, 
    loading, 
    addAddress, 
    updateAddress, 
    deleteAddress, 
    setDefaultAddress,
  } = useAddresses();
  
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<DeliveryAddress | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<DeliveryAddress | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    province: '',
    nearestLandmark: '',
    fullAddress: '',
    isDefault: false,
  });

  // An edited or removed address must not leave a stale copy in checkout.
  useEffect(() => {
    if (!selectable || loading) return;
    const selected = addresses.find(a => a.id === selectedId);
    onSelect?.(selected ?? addresses.find(a => a.isDefault) ?? addresses[0]);
  }, [addresses, loading, selectable, selectedId, onSelect]);

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      province: '',
      nearestLandmark: '',
      fullAddress: '',
      isDefault: false,
    });
    setEditingAddress(null);
  };

  const openAddDialog = () => {
    resetForm();
    setIsDialogOpen(true);
  };

  const openEditDialog = (address: DeliveryAddress) => {
    setEditingAddress(address);
    setFormData({
      name: address.name,
      phone: address.phone,
      province: address.province,
      nearestLandmark: address.nearestLandmark,
      fullAddress: address.fullAddress,
      isDefault: address.isDefault,
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (isSaving) return;
    if (!formData.name.trim() || !formData.phone.trim() || !formData.province || !formData.nearestLandmark.trim()) {
      toast({
        title: t('error'),
        description: t('requiredFields'),
        variant: 'destructive',
      });
      return;
    }

    if (!user) {
      toast({
        title: t('error'),
        description: t('loginToSaveAddress'),
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);

    try {
      let success = false;
      if (editingAddress) {
        success = await updateAddress({
          id: editingAddress.id,
          ...formData,
        });
        if (success) {
          toast({ title: t('addressUpdated') });
        }
      } else {
        const newAddress = await addAddress(formData);
        if (newAddress) {
          success = true;
          toast({ title: t('addressAdded') });
          if (selectable && onSelect) {
            onSelect(newAddress);
          }
        }
      }

      if (success) {
        setIsDialogOpen(false);
        resetForm();
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (addressId: string) => {
    const success = await deleteAddress(addressId);
    if (success) {
      toast({ title: t('addressDeleted') });
    }
  };

  const handleSetDefault = async (addressId: string) => {
    const success = await setDefaultAddress(addressId);
    if (success) {
      toast({ title: t('addressSetDefault') });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!user) {
    return (
      <Card style={{ borderRadius: '20px' }}>
        <CardContent className="py-8 text-center">
          <MapPin size={40} className="text-muted-foreground mx-auto mb-3 opacity-50" />
          <p className="text-muted-foreground">{t('loginToManageAddresses')}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={20} className="text-primary" />
          <h3 className="text-lg font-extrabold">{t('deliveryAddresses')}</h3>
        </div>
        {addresses.length > 0 && <Button
          variant="outline" 
          size="sm" 
          onClick={openAddDialog}
          className="gap-1"
          style={{ borderRadius: '20px' }}
        >
          <Plus size={16} />
          {t('addAddress')}
        </Button>}
      </div>

      {addresses.length === 0 ? (
        <Card style={{ borderRadius: '20px' }}>
          <CardContent className="py-8 text-center">
            <MapPin size={40} className="text-muted-foreground mx-auto mb-3 opacity-50" />
            <p className="text-muted-foreground mb-4">{t('noAddresses')}</p>
            <Button onClick={openAddDialog} style={{ borderRadius: '20px' }}>
              <Plus size={16} className="ml-2" />
              {t('addNewAddress')}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className={`grid gap-3 ${addresses.length > 1 ? 'sm:grid-cols-2' : ''} ${!selectable && addresses.length > 2 ? 'lg:grid-cols-3' : ''}`}>
          {addresses.map((address) => (
            <div
              key={address.id}
              className={`flex flex-col min-w-0 rounded-2xl border transition-colors ${selectable && selectedId === address.id
                ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'bg-background/60'}`}
            >
              <label className={`flex-1 p-4 pb-3 ${selectable ? 'cursor-pointer' : ''}`}>
                <span className="flex items-center flex-wrap gap-2 mb-2">
                  {selectable && (
                    <input
                      type="radio" name="deliveryAddress" className="size-4 accent-primary"
                      aria-label={`${address.name} ${address.province} ${address.nearestLandmark}`}
                      checked={selectedId === address.id}
                      onChange={() => onSelect?.(address)}
                    />
                  )}
                  <span className="font-extrabold break-words min-w-0">{address.name}</span>
                  {address.isDefault && (
                    <span className="ms-auto text-xs font-bold rounded-full bg-primary/10 text-primary px-2 py-1">
                      {t('defaultAddress')}
                    </span>
                  )}
                </span>
                <span className="block text-sm text-muted-foreground break-words"><bdi dir="ltr">{address.phone}</bdi></span>
                <span className="block mt-1 break-words">{address.province} · {address.nearestLandmark}</span>
                {address.fullAddress && <span className="block text-sm text-muted-foreground break-words">{address.fullAddress}</span>}
              </label>
              <div className="mx-3 border-t flex items-center justify-end gap-1 py-1 flex-wrap">
                {!address.isDefault && (
                  <Button variant="ghost" size="sm" className="me-auto px-1.5 gap-1 text-primary"
                    onClick={() => handleSetDefault(address.id)}>
                    <Check size={15} /> {t('setAsDefault')}
                  </Button>
                )}
                <Button variant="ghost" size="icon" className="size-9 rounded-lg"
                  aria-label={t('editAddress')} onClick={() => openEditDialog(address)}>
                  <Pencil size={16} />
                </Button>
                <Button variant="ghost" size="icon" aria-label={t('delete')}
                  className="size-9 rounded-lg text-rose-700 dark:text-rose-300"
                  onClick={() => setPendingRemoval(address)}>
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <AlertDialog open={!!pendingRemoval} onOpenChange={open => { if (!open) setPendingRemoval(null); }}>
        <AlertDialogContent className="rounded-3xl w-[calc(100%-2rem)]">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('declineAddress')}</AlertDialogTitle>
            <AlertDialogDescription className="break-words">
              {pendingRemoval?.name} · {pendingRemoval?.province} · {pendingRemoval?.nearestLandmark}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
            <AlertDialogAction className="bg-rose-700 hover:bg-rose-800 text-white"
              onClick={() => pendingRemoval && handleDelete(pendingRemoval.id)}>
              {t('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent style={{ borderRadius: '25px' }} className="max-w-md w-[calc(100%-2rem)] max-h-[90dvh] overflow-y-auto">
          <DialogHeader className="px-5">
            <DialogTitle className="flex items-center gap-2">
              <Cloud size={20} className="text-primary fill-primary/20" />
              {editingAddress ? t('editAddress') : t('addNewAddress')}
            </DialogTitle>
            <DialogDescription className="sr-only">{t('requiredFields')}</DialogDescription>
          </DialogHeader>

          <form className="space-y-4 [&_input]:text-base [&_input]:h-11" onSubmit={event => { event.preventDefault(); handleSubmit(); }}>
            <div>
              <Label htmlFor="addr-name">{t('fullName')} *</Label>
              <Input
                id="addr-name"
                required
                autoComplete="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder={t('fullName')}
                className="mt-1"
                style={{ borderRadius: '15px' }}
              />
            </div>

            <div>
              <Label htmlFor="addr-phone">{t('phone')} *</Label>
              <Input
                id="addr-phone"
                inputMode="tel"
                required
                autoComplete="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="07xxxxxxxx"
                className="mt-1"
                dir="ltr"
                style={{ borderRadius: '15px' }}
              />
            </div>

            <div>
              <Label htmlFor="addr-province">{t('province')} *</Label>
              <Select
                value={formData.province}
                onValueChange={(value) => setFormData({ ...formData, province: value })}
              >
                <SelectTrigger id="addr-province" className="mt-1" style={{ borderRadius: '15px' }}>
                  <SelectValue placeholder={t('selectProvince')} />
                </SelectTrigger>
                <SelectContent style={{ borderRadius: '15px' }}>
                  {Object.keys(IRAQI_PROVINCES).map((province) => (
                    <SelectItem key={province} value={province}>
                      {province}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="addr-landmark">{t('nearestLandmark')} *</Label>
              <Input
                id="addr-landmark"
                required
                value={formData.nearestLandmark}
                onChange={(e) => setFormData({ ...formData, nearestLandmark: e.target.value })}
                placeholder={t('landmarkExample')}
                className="mt-1"
                style={{ borderRadius: '15px' }}
              />
            </div>

            <div>
              <Label htmlFor="addr-full">{t('detailedAddress')}</Label>
              <Input
                id="addr-full"
                value={formData.fullAddress}
                onChange={(e) => setFormData({ ...formData, fullAddress: e.target.value })}
                placeholder={t('addressDetails')}
                className="mt-1"
                style={{ borderRadius: '15px' }}
              />
            </div>

            <div className="flex items-center gap-2">
              <Checkbox
                id="addr-default"
                checked={formData.isDefault}
                onCheckedChange={(checked) => 
                  setFormData({ ...formData, isDefault: checked as boolean })
                }
              />
              <Label htmlFor="addr-default" className="cursor-pointer">
                {t('setAsDefault')}
              </Label>
            </div>

            <Button 
              type="submit"
              className="w-full h-12 text-base font-bold"
              style={{ borderRadius: '20px' }}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin ml-2" />
                  {t('saving')}
                </>
              ) : (
                editingAddress ? t('saveChanges') : t('saveAddress')
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AddressManager;