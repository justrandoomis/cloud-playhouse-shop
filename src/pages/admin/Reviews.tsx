import { useState } from 'react';
import { Star, Check, X, Trash2, Eye, Gift, Camera, Video, Settings2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAdminReviews, type ProductReview } from '@/hooks/useReviews';

const statusConfig = {
  pending: { label: 'بانتظار المراجعة', color: 'bg-warning/15 text-warning border-warning/30' },
  approved: { label: 'موافق عليه', color: 'bg-success/15 text-success border-success/30' },
  rejected: { label: 'مرفوض', color: 'bg-destructive/15 text-destructive border-destructive/30' },
};

const Reviews = () => {
  const { reviews, loading, rewards, updateReviewStatus, updateReward, deleteReview } = useAdminReviews();
  const [activeTab, setActiveTab] = useState('pending');
  const [previewReview, setPreviewReview] = useState<ProductReview | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [showRewards, setShowRewards] = useState(false);

  const filteredReviews = reviews.filter(r => {
    if (activeTab === 'all') return true;
    return r.status === activeTab;
  });

  const pendingCount = reviews.filter(r => r.status === 'pending').length;

  const handleApprove = async (id: string) => {
    if (!await updateReviewStatus(id, 'approved', adminNote || undefined)) return;
    setPreviewReview(null);
    setAdminNote('');
  };

  const handleReject = async (id: string) => {
    if (!await updateReviewStatus(id, 'rejected', adminNote || undefined)) return;
    setPreviewReview(null);
    setAdminNote('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="admin-heading flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Star className="text-warning fill-warning" size={24} />
          <div>
            <h1 className="text-2xl font-bold text-foreground">إدارة التقييمات</h1>
            <p className="text-sm text-muted-foreground">
              {pendingCount > 0 ? `${pendingCount} تقييم بانتظار المراجعة` : 'لا توجد تقييمات جديدة'}
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          className="gap-2 rounded-xl"
          onClick={() => setShowRewards(true)}
        >
          <Gift size={16} />
          إعدادات المكافآت
        </Button>
      </div>

      {/* Tabs */}
      <Tabs dir="rtl" value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full grid grid-cols-4 rounded-xl">
          <TabsTrigger value="pending" className="rounded-lg gap-1 text-xs sm:text-sm">
            بانتظار {pendingCount > 0 && <Badge variant="destructive" className="h-5 w-5 p-0 text-[10px] justify-center rounded-full">{pendingCount}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="approved" className="rounded-lg text-xs sm:text-sm">موافق عليها</TabsTrigger>
          <TabsTrigger value="rejected" className="rounded-lg text-xs sm:text-sm">مرفوضة</TabsTrigger>
          <TabsTrigger value="all" className="rounded-lg text-xs sm:text-sm">الكل</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="mt-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="animate-spin text-primary" size={32} />
            </div>
          ) : filteredReviews.length === 0 ? (
            <div className="admin-empty text-center py-12 text-muted-foreground">
              <Star size={48} className="mx-auto mb-3 opacity-30" />
              <p>لا توجد تقييمات في هذا القسم</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-card border border-border/50 rounded-2xl p-4 space-y-3"
                >
                  {/* Top Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-sm font-bold text-primary">
                          {review.rating}
                        </span>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map(s => (
                              <Star key={s} size={12} className={s <= review.rating ? 'text-warning fill-warning' : 'text-border'} />
                            ))}
                          </div>
                          <Badge variant="outline" className={`text-[10px] ${statusConfig[review.status as keyof typeof statusConfig]?.color}`}>
                            {statusConfig[review.status as keyof typeof statusConfig]?.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(review.created_at).toLocaleDateString('ar-IQ')} · المنتج: {review.product_id.slice(0, 8)}...
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg" onClick={() => { setPreviewReview(review); setAdminNote(''); }}>
                        <Eye size={14} />
                      </Button>
                      {review.status === 'pending' && (
                        <>
                          <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-success hover:bg-success/10" onClick={() => handleApprove(review.id)}>
                            <Check size={14} />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => handleReject(review.id)}>
                            <X size={14} />
                          </Button>
                        </>
                      )}
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg text-destructive hover:bg-destructive/10" onClick={() => deleteReview(review.id)}>
                        <Trash2 size={14} />
                      </Button>
                    </div>
                  </div>

                  {/* Content */}
                  <p className="text-sm text-foreground line-clamp-2">{review.content}</p>

                  {/* Media */}
                  <div className="flex gap-2 flex-wrap">
                    {review.images.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">
                        <Camera size={10} /> {review.images.length} صور
                      </span>
                    )}
                    {review.video_url && (
                      <span className="inline-flex items-center gap-1 text-xs bg-success/10 text-success px-2 py-1 rounded-full">
                        <Video size={10} /> فيديو
                      </span>
                    )}
                    {review.reward_type && (
                      <span className="inline-flex items-center gap-1 text-xs bg-warning/10 text-warning px-2 py-1 rounded-full">
                        <Gift size={10} /> {review.reward_type === 'video' ? 'مكافأة فيديو' : 'مكافأة صور'}
                        {review.reward_claimed && ' ✓'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Preview Dialog */}
      <Dialog open={!!previewReview} onOpenChange={() => setPreviewReview(null)}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-lg rounded-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>تفاصيل التقييم</DialogTitle>
          </DialogHeader>
          {previewReview && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map(s => (
                  <Star key={s} size={20} className={s <= previewReview.rating ? 'text-warning fill-warning' : 'text-border'} />
                ))}
              </div>

              <p className="text-foreground">{previewReview.content}</p>

              {previewReview.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {previewReview.images.map((img: string, i: number) => (
                    <img key={i} src={img} alt="" className="w-full aspect-square rounded-xl object-cover border border-border" />
                  ))}
                </div>
              )}

              {previewReview.video_url && (
                <video src={previewReview.video_url} controls className="w-full rounded-xl" />
              )}

              <div>
                <Label className="text-sm">ملاحظة الإدارة (اختياري)</Label>
                <Textarea
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="ملاحظة للمراجعة..."
                  className="mt-1 rounded-xl"
                />
              </div>

              {previewReview.status === 'pending' && (
                <div className="flex gap-3">
                  <Button className="flex-1 gap-2 rounded-xl bg-success hover:bg-success/90" onClick={() => handleApprove(previewReview.id)}>
                    <Check size={16} /> موافقة
                  </Button>
                  <Button variant="destructive" className="flex-1 gap-2 rounded-xl" onClick={() => handleReject(previewReview.id)}>
                    <X size={16} /> رفض
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Rewards Settings Dialog */}
      <Dialog open={showRewards} onOpenChange={setShowRewards}>
        <DialogContent data-admin-dialog="" dir="rtl" lang="ar" className="max-w-md rounded-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift size={20} className="text-warning" />
              إعدادات المكافآت
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            {rewards.map((reward) => (
              <div key={reward.id} className="border border-border rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {reward.reward_key === 'video_reward' ? (
                      <Video size={18} className="text-success" />
                    ) : (
                      <Camera size={18} className="text-primary" />
                    )}
                    <span className="font-semibold text-foreground">
                      {reward.reward_key === 'video_reward' ? 'مكافأة الفيديو' : 'مكافأة الصور'}
                    </span>
                  </div>
                  <Switch
                    checked={reward.is_active}
                    onCheckedChange={(checked) => updateReward(reward.id, { is_active: checked })}
                  />
                </div>

                <div className="space-y-2">
                  <div>
                    <Label className="text-xs">نسبة الخصم (%)</Label>
                    <Input
                      type="number"
                      value={reward.discount_percentage}
                      onChange={(e) => updateReward(reward.id, { discount_percentage: Number(e.target.value) })}
                      className="mt-1 rounded-lg"
                      min={0}
                      max={100}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">خصم ثابت (IQD)</Label>
                    <Input
                      type="number"
                      value={reward.discount_fixed}
                      onChange={(e) => updateReward(reward.id, { discount_fixed: Number(e.target.value) })}
                      className="mt-1 rounded-lg"
                      min={0}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">الوصف (عربي)</Label>
                    <Input
                      value={reward.description_ar || ''}
                      onChange={(e) => updateReward(reward.id, { description_ar: e.target.value })}
                      className="mt-1 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Reviews;
