import { BrowserRouter, Route, Routes } from "react-router-dom"
import { Layout } from "./components/Layout"
import { AboutPage } from "./pages/AboutPage"
import { AiSalesAgentPage } from "./pages/AiSalesAgentPage"
import { BestWebsiteMakerPage } from "./pages/BestWebsiteMakerPage"
import { CrmPage } from "./pages/CrmPage"
import { FeedbackPage } from "./pages/FeedbackPage"
import { HomePage } from "./pages/HomePage"
import { NotFoundPage } from "./pages/NotFoundPage"
import { PrivacyPage } from "./pages/PrivacyPage"
import { RefundPage } from "./pages/RefundPage"
import { StartPage } from "./pages/StartPage"
import { TermsPage } from "./pages/TermsPage"
import { WorkPage } from "./pages/WorkPage"
import { WorkspacePage } from "./pages/WorkspacePage"

const basename = import.meta.env.BASE_URL.replace(/\/$/, "")

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        {/* Product surfaces — separate from the marketing site chrome */}
        <Route path="/workspace" element={<WorkspacePage />} />
        <Route path="/crm" element={<CrmPage />} />

        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/work" element={<WorkPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/best-website-maker" element={<BestWebsiteMakerPage />} />
          <Route path="/ai-sales-agent" element={<AiSalesAgentPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/refund" element={<RefundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
