import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { AuthProvider } from "./lib/auth";
import { ToastProvider } from "./components/ui";
import { Guard } from "./components/Layout";
import Landing from "./pages/Landing";
import Explore from "./pages/Explore";
import TailorProfile from "./pages/TailorProfile";
import { Login, Signup } from "./pages/Auth";
import { CustomerHome, CustomerOrders, CustomerProfile, Measurements } from "./pages/customer";
import { StudioHome, StudioOrders, StudioProfile, StudioReviews } from "./pages/studio";
import { AdminActivity, AdminHome, AdminOrders, AdminReviews, AdminSettings, AdminTailors, AdminUsers } from "./pages/admin";

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <ScrollTop />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/explore" element={<Explore />} />
            <Route path="/tailors/:id" element={<TailorProfile />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            <Route path="/me" element={<Guard role="Customer"><CustomerHome /></Guard>} />
            <Route path="/me/orders" element={<Guard role="Customer"><CustomerOrders /></Guard>} />
            <Route path="/me/measurements" element={<Guard role="Customer"><Measurements /></Guard>} />
            <Route path="/me/profile" element={<Guard role="Customer"><CustomerProfile /></Guard>} />

            <Route path="/studio" element={<Guard role="Tailor"><StudioHome /></Guard>} />
            <Route path="/studio/orders" element={<Guard role="Tailor"><StudioOrders /></Guard>} />
            <Route path="/studio/reviews" element={<Guard role="Tailor"><StudioReviews /></Guard>} />
            <Route path="/studio/profile" element={<Guard role="Tailor"><StudioProfile /></Guard>} />

            <Route path="/admin" element={<Guard role="Admin"><AdminHome /></Guard>} />
            <Route path="/admin/tailors" element={<Guard role="Admin"><AdminTailors /></Guard>} />
            <Route path="/admin/users" element={<Guard role="Admin"><AdminUsers /></Guard>} />
            <Route path="/admin/orders" element={<Guard role="Admin"><AdminOrders /></Guard>} />
            <Route path="/admin/reviews" element={<Guard role="Admin"><AdminReviews /></Guard>} />
            <Route path="/admin/settings" element={<Guard role="Admin"><AdminSettings /></Guard>} />
            <Route path="/admin/activity" element={<Guard role="Admin"><AdminActivity /></Guard>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
