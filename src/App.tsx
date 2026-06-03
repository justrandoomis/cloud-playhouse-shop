import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StoreProvider } from "@/context/StoreContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { FavoritesProvider } from "@/context/FavoritesContext";
import { PromotionsProvider } from "@/context/PromotionsContext";
import { AuthProvider } from "@/hooks/useAuth";
import { MusicProvider } from "@/hooks/useMusic";
import { ThemeProvider } from "@/hooks/useTheme";
import ProtectedRoute from "@/components/ProtectedRoute";
import BottomNav from "@/components/BottomNav";

// Critical pages - loaded immediately
import Index from "./pages/Index";

// Lazy loaded pages - loaded on demand
const Cart = lazy(() => import("./pages/Cart"));
const Profile = lazy(() => import("./pages/Profile"));
const Favorites = lazy(() => import("./pages/Favorites"));
const Auth = lazy(() => import("./pages/Auth"));
const Reels = lazy(() => import("./pages/Reels"));
const SupportPage = lazy(() => import("./pages/Support"));
const SpecialOrderPage = lazy(() => import("./pages/SpecialOrder"));
const NotFound = lazy(() => import("./pages/NotFound"));

// Admin pages - lazy loaded (heavy bundle)
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const Products = lazy(() => import("./pages/admin/Products"));
const Orders = lazy(() => import("./pages/admin/Orders"));
const Preorders = lazy(() => import("./pages/admin/Preorders"));
const Reports = lazy(() => import("./pages/admin/Reports"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Categories = lazy(() => import("./pages/admin/Categories"));
const Support = lazy(() => import("./pages/admin/Support"));
const Customers = lazy(() => import("./pages/admin/Customers"));
const Purchases = lazy(() => import("./pages/admin/Purchases"));
const SpecialOrders = lazy(() => import("./pages/admin/SpecialOrders"));
const Invoices = lazy(() => import("./pages/admin/Invoices"));
const AdminReviews = lazy(() => import("./pages/admin/Reviews"));
const Promotions = lazy(() => import("./pages/admin/Promotions"));

const queryClient = new QueryClient();

// Loading fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-muted-foreground text-sm">جاري التحميل...</p>
    </div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <MusicProvider>
            <FavoritesProvider>
            <PromotionsProvider>
            <StoreProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <BrowserRouter>
                  <Suspense fallback={<PageLoader />}>
                    <Routes>
                      <Route path="/" element={<Index />} />
                      <Route path="/cart" element={<Cart />} />
                      <Route path="/favorites" element={<Favorites />} />
                      <Route path="/reels" element={<Reels />} />
                      <Route path="/global-chat" element={<SupportPage />} />
                      <Route path="/special-order" element={<SpecialOrderPage />} />
                      <Route path="/auth" element={<Auth />} />
                      <Route path="/profile" element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      } />
                      {/* Protected Admin Routes with encoded path */}
                      <Route path="/cloud-admin-panel" element={
                        <ProtectedRoute requireAdmin>
                          <AdminLayout />
                        </ProtectedRoute>
                      }>
                        <Route index element={<Products />} />
                        <Route path="orders" element={<Orders />} />
                        <Route path="preorders" element={<Preorders />} />
                        <Route path="special-orders" element={<SpecialOrders />} />
                        <Route path="customers" element={<Customers />} />
                        <Route path="purchases" element={<Purchases />} />
                        <Route path="invoices" element={<Invoices />} />
                        <Route path="support" element={<Support />} />
                        <Route path="reports" element={<Reports />} />
                        <Route path="settings" element={<Settings />} />
                        <Route path="categories" element={<Categories />} />
                        <Route path="reviews" element={<AdminReviews />} />
                        <Route path="promotions" element={<Promotions />} />
                      </Route>
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                    <BottomNav />
                  </Suspense>
                </BrowserRouter>
              </TooltipProvider>
            </StoreProvider>
            </PromotionsProvider>
            </FavoritesProvider>
          </MusicProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
