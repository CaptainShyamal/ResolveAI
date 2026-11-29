import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Overview from "./pages/Overview";
import Inbox from "./pages/Inbox";
import TicketDetail from "./pages/TicketDetail";
import AiInsights from "./pages/AiInsights";
import KnowledgeBase from "./pages/KnowledgeBase";
import AgentRuns from "./pages/AgentRuns";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<Overview />} />
          <Route path="/inbox" element={<Inbox />} />
          <Route path="/inbox/:ticketId" element={<TicketDetail />} />
          <Route path="/ai-insights" element={<AiInsights />} />
          <Route path="/knowledge-base" element={<KnowledgeBase />} />
          <Route path="/agent-runs" element={<AgentRuns />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
