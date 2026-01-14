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
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useAddresses } from '@/hooks/useAddresses';
import { useDeliveryPrices } from '@/hooks/useDeliveryPrices';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/context/LanguageContext';
import { DeliveryAddress, IRAQI_PROVINCES } from '@/types';
import { useToast } from '@/hooks/use-toast';

interface AddressManagerProps {
  selectable?: boolean;
  selectedId?: string;
  onSelect?: (address: DeliveryAddress) => void;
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
    getDefaultAddress 
  } = useAddresses();
  const { getDeliveryPrice } = useDeliveryPrices();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<DeliveryAddress | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    province: '',
    nearestLandmark: '',
    fullAddress: '',
    isDefault: false,
  });

  // Auto-select default address when addresses load
  useEffect(() => {
    if (selectable && addresses.length > 0 && !selectedId) {
      const defaultAddr = getDefaultAddress();
      if (defaultAddr && onSelect) {
        onSelect(defaultAddr);
      }
    }
  }, [addresses, selectable, selectedId]);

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
    if (!formData.name || !formData.phone || !formData.province) {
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
      if (editingAddress) {
        const success = await updateAddress({
          id: editingAddress.id,
          ...formData,
        });
        if (success) {
          toast({ title: t('addressUpdated') });
        }
      } else {
        const newAddress = await addAddress(formData);
        if (newAddress) {
          toast({ title: t('addressAdded') });
          // Auto-select the new address if selectable
          if (selectable && onSelect) {
            onSelect(newAddress);
          }
        }
      }

      setIsDialogOpen(false);
      resetForm();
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
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={20} className="text-primary" />
          <h3 className="font-bold">{t('deliveryAddresses')}</h3>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={openAddDialog}
          className="gap-1"
          style={{ borderRadius: '20px' }}
        >
          <Plus size={16} />
          {t('addAddress')}
        </Button>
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
        <div className="grid gap-3">
          {addresses.map((address) => (
            <Card 
              key={address.id}
              className={`cursor-pointer transition-all ${
                selectable && selectedId === address.id 
                  ? 'border-primary border-2' 
                  : 'hover:border-primary/50'
              }`}
              style={{ borderRadius: '20px' }}
              onClick={() => selectable && onSelect?.(address)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="font-bold">{address.name}</span>
                      {address.isDefault && (
                        <span 
                          className="text-xs bg-primary/10 text-primary px-2 py-0.5"
                          style={{ borderRadius: '10px' }}
                        >
                          {t('defaultAddress')}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{address.phone}</p>
                    <p className="text-sm mt-1">
                      {address.province} - {address.nearestLandmark}
                    </p>
                    {address.fullAddress && (
                      <p className="text-sm text-muted-foreground mt-1">{address.fullAddress}</p>
                    )}
                    <p className="text-xs text-primary mt-2">
                      {t('deliveryPrice')} {getDeliveryPrice(address.province).toLocaleString()} {t('currency')}
                    </p>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    {selectable && selectedId === address.id && (
                      <Check size={20} className="text-primary ml-2" />
                    )}
                    {!address.isDefault && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetDefault(address.id);
                        }}
                        title={t('setAsDefault')}
                      >
                        <Check size={16} className="text-muted-foreground" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditDialog(address);
                      }}
                    >
                      <Pencil size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(address.id);
                      }}
                    >
                      <Trash2 size={16} />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent style={{ borderRadius: '25px' }} className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cloud size={20} className="text-primary fill-primary/20" />
              {editingAddress ? t('editAddress') : t('addNewAddress')}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="addr-name">{t('fullName')} *</Label>
              <Input
                id="addr-name"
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
                <SelectTrigger className="mt-1" style={{ borderRadius: '15px' }}>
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
              onClick={handleSubmit} 
              className="w-full"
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
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AddressManager;