import React, { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from './hooks/useToast';
import { SiteSettingsProvider } from './hooks/useSiteSettings';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { PublicLayout } from './components/layout/PublicLayout';
import { CheckoutLayout } from './components/layout/CheckoutLayout';
import { AdminLayout } from './components/layout/AdminLayout';

// Public Pages
import Home from './pages/public/Home';
import CarListing from './pages/public/CarListing';
import CarDetail from './pages/public/CarDetail';
import CompareCars from './pages/public/CompareCars';
import Wishlist from './pages/public/Wishlist';
import TestDriveBooking from './pages/public/TestDriveBooking';
import BookingTokenPayment from './pages/public/BookingTokenPayment';
import BookingConfirmation from './pages/public/BookingConfirmation';
import SellYourCar from './pages/public/SellYourCar';
import EmiCalculator from './pages/public/EmiCalculator';
import AboutUs from './pages/public/AboutUs';
import ContactUs from './pages/public/ContactUs';
import Faq from './pages/public/Faq';
import PrivacyPolicyTerms from './pages/public/PrivacyPolicyTerms';
import NotFound from './pages/public/NotFound';

// Lazy-loaded Admin Pages
const AdminLogin = React.lazy(() => import('./pages/admin/AdminLogin'));
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard'));
const AdminCarsManagement = React.lazy(() => import('./pages/admin/AdminCarsManagement'));
const AdminAddEditCar = React.lazy(() => import('./pages/admin/AdminAddEditCar'));
const AdminInquiriesLeads = React.lazy(() => import('./pages/admin/AdminInquiriesLeads'));
const AdminTestDriveBookings = React.lazy(() => import('./pages/admin/AdminTestDriveBookings'));
const AdminTokenPayments = React.lazy(() => import('./pages/admin/AdminTokenPayments'));
const AdminTradeInRequests = React.lazy(() => import('./pages/admin/AdminTradeInRequests'));
const AdminChatbotKnowledge = React.lazy(() => import('./pages/admin/AdminChatbotKnowledge'));
const AdminSiteSettings = React.lazy(() => import('./pages/admin/AdminSiteSettings'));

function AdminLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center bg-[#0B0B0C] text-[#9A978F] text-sm">
      Loading Elite Motors Admin...
    </div>
  );
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { authenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AdminLoader />;
  }

  if (!authenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <SiteSettingsProvider>
          <AuthProvider>
            <Suspense fallback={<AdminLoader />}>
              <Routes>
                {/* Public Routes with Standard Header & Footer */}
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<Home />} />
                  <Route path="/cars" element={<CarListing />} />
                  <Route path="/cars/:slug" element={<CarDetail />} />
                  <Route path="/compare" element={<CompareCars />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/book-test-drive" element={<TestDriveBooking />} />
                  <Route path="/test-drive" element={<TestDriveBooking />} />
                  <Route path="/sell-your-car" element={<SellYourCar />} />
                  <Route path="/emi-calculator" element={<EmiCalculator />} />
                  <Route path="/about" element={<AboutUs />} />
                  <Route path="/contact" element={<ContactUs />} />
                  <Route path="/faq" element={<Faq />} />
                  <Route path="/privacy-policy" element={<PrivacyPolicyTerms />} />
                  <Route path="/privacy-terms" element={<PrivacyPolicyTerms />} />
                  <Route path="/terms" element={<PrivacyPolicyTerms />} />
                </Route>

                {/* Minimal Checkout Header Routes */}
                <Route element={<CheckoutLayout />}>
                  <Route path="/reserve/:slug" element={<BookingTokenPayment />} />
                  <Route path="/book/:slug" element={<BookingTokenPayment />} />
                  <Route path="/book-token" element={<BookingTokenPayment />} />
                  <Route path="/booking/confirmation/:bookingRef" element={<BookingConfirmation />} />
                  <Route path="/booking-confirmation" element={<BookingConfirmation />} />
                </Route>

                {/* Admin Auth Route */}
                <Route path="/admin/login" element={<AdminLogin />} />

                {/* Guarded Owner Admin Routes (Always LTR English) */}
                <Route
                  path="/admin"
                  element={
                    <RequireAdmin>
                      <AdminLayout />
                    </RequireAdmin>
                  }
                >
                  <Route index element={<AdminDashboard />} />
                  <Route path="cars" element={<AdminCarsManagement />} />
                  <Route path="cars/new" element={<AdminAddEditCar />} />
                  <Route path="cars/:id/edit" element={<AdminAddEditCar />} />
                  <Route path="inquiries" element={<AdminInquiriesLeads />} />
                  <Route path="test-drives" element={<AdminTestDriveBookings />} />
                  <Route path="token-payments" element={<AdminTokenPayments />} />
                  <Route path="trade-ins" element={<AdminTradeInRequests />} />
                  <Route path="chatbot" element={<AdminChatbotKnowledge />} />
                  <Route path="settings" element={<AdminSiteSettings />} />
                </Route>

                {/* Catch-all 404 */}
                <Route element={<PublicLayout />}>
                  <Route path="*" element={<NotFound />} />
                </Route>
              </Routes>
            </Suspense>
          </AuthProvider>
        </SiteSettingsProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
