import { BrowserRouter, Route, Routes } from "react-router-dom"
import { RequireAuth } from "./components/app/RequireAuth"
import { Layout } from "./components/Layout"
import { AboutPage } from "./pages/AboutPage"
import { AiSalesAgentPage } from "./pages/AiSalesAgentPage"
import { BestMarketingAgencyPage } from "./pages/BestMarketingAgencyPage"
import { BestWebsiteMakerPage } from "./pages/BestWebsiteMakerPage"
import { BlogIndexPage } from "./pages/BlogIndexPage"
import { BlogPostPage } from "./pages/BlogPostPage"
import { CrmPage } from "./pages/CrmPage"
import { CustomSoftwarePage } from "./pages/CustomSoftwarePage"
import { DigitalMarketingPage } from "./pages/DigitalMarketingPage"
import { FeedbackPage } from "./pages/FeedbackPage"
import { HomePage } from "./pages/HomePage"
import { IntroPage } from "./pages/IntroPage"
import { LoginPage } from "./pages/LoginPage"
import { NotFoundPage } from "./pages/NotFoundPage"
import { PrivacyPage } from "./pages/PrivacyPage"
import { RefundPage } from "./pages/RefundPage"
import { StartPage } from "./pages/StartPage"
import { TermsPage } from "./pages/TermsPage"
import { TestimonialsPage } from "./pages/TestimonialsPage"
import { WorkPage } from "./pages/WorkPage"
import { CreatorsPage } from "./pages/creators/CreatorsPage"
import { WorkspacePage } from "./pages/WorkspacePage"

const basename = import.meta.env.BASE_URL.replace(/\/$/, "")

export default function App() {
  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/intro" element={<IntroPage />} />

        {/* Product surfaces — login required */}
        <Route
          path="/workspace"
          element={
            <RequireAuth>
              <WorkspacePage />
            </RequireAuth>
          }
        />
        <Route
          path="/crm"
          element={
            <RequireAuth>
              <CrmPage />
            </RequireAuth>
          }
        />
        <Route
          path="/creators"
          element={
            <RequireAuth>
              <CreatorsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/creators/:moduleId"
          element={
            <RequireAuth>
              <CreatorsPage />
            </RequireAuth>
          }
        />

        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/work" element={<WorkPage />} />
          <Route path="/start" element={<StartPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />
          <Route path="/best-website-maker" element={<BestWebsiteMakerPage />} />
          <Route path="/best-marketing-agency" element={<BestMarketingAgencyPage />} />
          <Route path="/blog" element={<BlogIndexPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/ai-sales-agent" element={<AiSalesAgentPage />} />
          <Route path="/custom-software" element={<CustomSoftwarePage />} />
          <Route path="/digital-marketing" element={<DigitalMarketingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/refund" element={<RefundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
