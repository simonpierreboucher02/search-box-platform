import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "@/components/Layout";
import { HomePage } from "@/pages/HomePage";
import { ThemePage } from "@/pages/ThemePage";
import { DocPage } from "@/pages/DocPage";
import { SearchPage } from "@/pages/SearchPage";
import { AgentPage } from "@/pages/AgentPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ScrollToTop } from "@/components/ScrollToTop";

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/theme/:themeSlug" element={<ThemePage />} />
          <Route path="/theme/:themeSlug/:docSlug" element={<DocPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/agents" element={<AgentPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
