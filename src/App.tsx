import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { StoreProvider } from "@/context/StoreContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { AuthProvider } from "@/hooks/useAuth";
import { MusicProvider } from "@/hooks/useMusic";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Cart from "./pages/Cart";
import Profile from "./pages/Profile";
import Favorites from "./pages/Favorites";
import Auth from "./pages/Auth";
import AdminLayout from "./pages/admin/AdminLayout";
import Products from "./pages/admin/Products";
import Orders from "./pages/admin/Orders";
import Reports from "./pages/admin/Reports";
import Settings from "./pages/admin/Settings";
import Categories from "./pages/admin/Categories";
import Support from "./pages/admin/Support";
import Customers from "./pages/admin/Customers";
import Purchases from "./pages/admin/Purchases";
import SpecialOrders from "./pages/admin/SpecialOrders";
import Invoices from "./pages/admin/Invoices";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <AuthProvider>
        <MusicProvider>
          <StoreProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/favorites" element={<Favorites />} />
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
                    <Route path="special-orders" element={<SpecialOrders />} />
                    <Route path="customers" element={<Customers />} />
                    <Route path="purchases" element={<Purchases />} />
                    <Route path="invoices" element={<Invoices />} />
                    <Route path="support" element={<Support />} />
                    <Route path="reports" element={<Reports />} />
                    <Route path="settings" element={<Settings />} />
                    <Route path="categories" element={<Categories />} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </BrowserRouter>
            </TooltipProvider>
          </StoreProvider>
        </MusicProvider>
      </AuthProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
