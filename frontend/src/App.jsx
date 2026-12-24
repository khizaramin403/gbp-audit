import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router";
import { AccountProvider } from "@/auth/account";
import { Footer } from "@/components/layout/Footer";
import AuditsPage from "@/pages/AuditsPage";
import HomePage from "@/pages/HomePage";
import NotFoundPage from "@/pages/NotFoundPage";
import PrivacyPage from "@/pages/PrivacyPage";
import SavedAuditPage from "@/pages/SavedAuditPage";
import { AuditSessionProvider } from "@/session/AuditSession";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

// A new page with its own address also needs a rewrite in vercel.json.
export default function App() {
  return (
    <AccountProvider>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuditSessionProvider>
            <ScrollToTop />
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/audits" element={<AuditsPage />} />
              <Route path="/audits/:id" element={<SavedAuditPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <Footer />
          </AuditSessionProvider>
        </BrowserRouter>
      </MotionConfig>
    </AccountProvider>
  );
}
