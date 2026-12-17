import "./styles/index.css";
import { StrictMode, Suspense, lazy, type ComponentType, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProviders, initialTheme, useAuth } from "./contexts/AppContext";
import Layout from "./components/layout/Layout";
import { PageSkeleton } from "./components/ui";

document.documentElement.classList.toggle("dark", initialTheme() === "dark");

// Route-level code splitting
type M = typeof import("./pages/Marketing");
type A = typeof import("./pages/Auth");
const mk = (n: keyof M) => lazy(() => import("./pages/Marketing").then((m) => ({ default: m[n] as ComponentType })));
const au = (n: keyof A) => lazy(() => import("./pages/Auth").then((m) => ({ default: m[n] as ComponentType })));
const Home = mk("Home"), About = mk("About"), ServicesPage = mk("ServicesPage"), ServiceDetail = mk("ServiceDetail"), PortfolioPage = mk("PortfolioPage"),
  ProjectDetail = mk("ProjectDetail"), Pricing = mk("Pricing"), Contact = mk("Contact"), Faq = mk("Faq"), Privacy = mk("Privacy"), Terms = mk("Terms"), NotFound = mk("NotFound");
const Login = au("Login"), Register = au("Register"), AdminLogin = au("AdminLogin");
const Quote = lazy(() => import("./pages/Quote"));
const ClientDashboard = lazy(() => import("./pages/Client"));
const AdminDashboard = lazy(() => import("./pages/Admin"));

/** UX guard only. The API and RLS enforce real authorization. */
function Guard({ need, children }: { need: "client" | "admin"; children: ReactNode }) {
  const { user, role, loading } = useAuth();
  if (loading) return <PageSkeleton />;
  if (!user) return <Navigate to={need === "admin" ? "/admin/login" : "/login"} replace />;
  if (need === "admin" && role !== "admin") return <Navigate to="/client" replace />;
  return <>{children}</>;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProviders>
        <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="about" element={<About />} />
              <Route path="services" element={<ServicesPage />} />
              <Route path="services/:slug" element={<ServiceDetail />} />
              <Route path="portfolio" element={<PortfolioPage />} />
              <Route path="portfolio/:slug" element={<ProjectDetail />} />
              <Route path="pricing" element={<Pricing />} />
              <Route path="contact" element={<Contact />} />
              <Route path="faq" element={<Faq />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="terms" element={<Terms />} />
              <Route path="quote" element={<Quote />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="admin/login" element={<AdminLogin />} />
              <Route path="client" element={<Guard need="client"><ClientDashboard /></Guard>} />
              <Route path="admin" element={<Guard need="admin"><AdminDashboard /></Guard>} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Suspense>
      </AppProviders>
    </BrowserRouter>
  </StrictMode>,
);
