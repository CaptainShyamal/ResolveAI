import type { ReactNode } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import LandingPage from "./pages/LandingPage";
import LoginPage from "./pages/LoginPage";
import Overview from "./pages/Overview";
import Inbox from "./pages/Inbox";
import TicketDetail from "./pages/TicketDetail";
import AiInsights from "./pages/AiInsights";
import KnowledgeBase from "./pages/KnowledgeBase";
import AgentRuns from "./pages/AgentRuns";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import { getSession } from "./lib/auth";

function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation();
  const session = getSession();
  if (!session) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <Layout />
            </RequireAuth>
          }
        >
          <Route path="/overview" element={<Overview />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/inbox/:ticketId" element={<TicketDetail />} />
          <Route path="/ai-insights" element={<AiInsights />} />
          <Route path="/knowledge-base" element={<KnowledgeBase />} />
          <Route path="/agent-runs" element={<AgentRuns />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
