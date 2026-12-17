import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { LangProvider } from "./context/LangContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import AppScreen from "./components/AppScreen";
import OpeningScreen from "./components/OpeningScreen";

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import VerifyOtpPage from "./pages/VerifyOtpPage";
import RecoverIdPage from "./pages/RecoverIdPage";
import DashboardPage from "./pages/DashboardPage";
import ServicesPage from "./pages/ServicesPage";
import BookMySlotPage from "./pages/BookMySlotPage";
import NotificationsPage from "./pages/NotificationsPage";
import FarmingGuidePage from "./pages/FarmingGuidePage";
import TrendingPage from "./pages/TrendingPage";
import ContactPage from "./pages/ContactPage";

// The mobile app's own screens, shown inside the website so both have the same features.
// Each one loads only when it is opened.
const SevaiHub = lazy(() => import("./app-shared/pages/sevai/SevaiHub.jsx"));
const Prices = lazy(() => import("./app-shared/pages/sevai/Prices.jsx"));
const Stock = lazy(() => import("./app-shared/pages/sevai/Stock.jsx"));
const Schemes = lazy(() => import("./app-shared/pages/sevai/Schemes.jsx"));
const Market = lazy(() => import("./app-shared/pages/sevai/Market.jsx"));
const Ask = lazy(() => import("./app-shared/pages/sevai/Ask.jsx"));
const Calculator = lazy(() => import("./app-shared/pages/sevai/Calculator.jsx"));
const Services = lazy(() => import("./app-shared/pages/sevai/Services.jsx"));
const MyRequests = lazy(() => import("./app-shared/pages/sevai/Services.jsx").then((m) => ({ default: m.MyRequests })));
const Livestock = lazy(() => import("./app-shared/pages/sevai/Livestock.jsx"));
const Foods = lazy(() => import("./app-shared/pages/sevai/Foods.jsx"));
const Directory = lazy(() => import("./app-shared/pages/sevai/Directory.jsx"));
const DivisionScreen = lazy(() => import("./app-shared/pages/DivisionScreen.jsx"));
const VivasayamHost = lazy(() => import("./app-shared/pages/VivasayamHost.jsx"));
const FarmDashboard = lazy(() => import("./app-shared/pages/FarmDashboard.jsx"));
const MyBookings = lazy(() => import("./app-shared/pages/MyBookings.jsx"));
const News = lazy(() => import("./app-shared/pages/News.jsx"));
const Promotions = lazy(() => import("./app-shared/pages/Promotions.jsx"));
const Profile = lazy(() => import("./app-shared/pages/Profile.jsx"));
const AboutUs = lazy(() => import("./app-shared/pages/AboutUs.jsx"));

const Loading = () => (
  <div className="flex items-center justify-center py-24 text-forest" role="status">
    <span className="h-8 w-8 rounded-full border-4 border-emerald-200 border-t-emerald-700 animate-spin" aria-hidden="true" />
    <span className="sr-only">Loading…</span>
  </div>
);

// One app screen inside the website shell.
const A = ({ el, auth = false }) => {
  const screen = (
    <AppScreen>
      <Suspense fallback={<Loading />}>{el}</Suspense>
    </AppScreen>
  );
  return auth ? <ProtectedRoute>{screen}</ProtectedRoute> : screen;
};

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <BrowserRouter>
          <OpeningScreen>
            <MainLayout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-otp" element={<VerifyOtpPage />} />
                <Route path="/recover-id" element={<RecoverIdPage />} />

                <Route path="/services" element={<ServicesPage />} />
                <Route path="/book-slot" element={<BookMySlotPage />} />
                <Route path="/book-slot/:catId" element={<BookMySlotPage />} />
                <Route path="/book-slot/:catId/:svcId" element={<BookMySlotPage />} />
                <Route path="/book-slot/:catId/:svcId/:prodId" element={<BookMySlotPage />} />

                <Route path="/farming" element={<FarmingGuidePage />} />
                <Route path="/farming/classic" element={<A el={<VivasayamHost />} />} />
                <Route path="/division" element={<A el={<DivisionScreen />} />} />
                <Route path="/trending" element={<TrendingPage />} />

                {/* Uzhavar Sevai — the same screens as the app */}
                <Route path="/sevai" element={<A el={<SevaiHub />} />} />
                <Route path="/sevai/prices" element={<A el={<Prices />} />} />
                <Route path="/sevai/stock" element={<A el={<Stock />} />} />
                <Route path="/sevai/schemes" element={<A el={<Schemes />} />} />
                <Route path="/sevai/market" element={<A el={<Market />} />} />
                <Route path="/sevai/ask" element={<A el={<Ask />} />} />
                <Route path="/sevai/ask/:id" element={<A el={<Ask />} />} />
                <Route path="/sevai/calculator" element={<A el={<Calculator />} />} />
                <Route path="/sevai/services" element={<A el={<Services />} />} />
                <Route path="/sevai/services/:id" element={<A el={<Services />} />} />
                <Route path="/sevai/requests" element={<A el={<MyRequests />} auth />} />
                <Route path="/sevai/livestock" element={<A el={<Livestock />} />} />
                <Route path="/sevai/foods" element={<A el={<Foods />} />} />
                <Route path="/sevai/directory" element={<A el={<Directory />} />} />
                <Route path="/livestock" element={<Navigate to="/sevai/livestock" replace />} />

                <Route path="/news" element={<A el={<News />} />} />
                <Route path="/promotions" element={<A el={<Promotions />} auth />} />
                <Route path="/about" element={<A el={<AboutUs />} />} />
                <Route path="/contact" element={<ContactPage />} />

                <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                <Route path="/my-bookings" element={<A el={<MyBookings />} auth />} />
                <Route path="/profile" element={<A el={<Profile />} auth />} />
                <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
                <Route path="/my-farm" element={<A el={<FarmDashboard />} auth />} />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </MainLayout>
          </OpeningScreen>
        </BrowserRouter>
      </AuthProvider>
    </LangProvider>
  );
}
