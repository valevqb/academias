import { BrowserRouter, Route, Routes } from "react-router-dom";

import { NotFoundPage } from "@/pages/not-found";
import { StoreLandingPage } from "@/pages/store-landing";

export function App(): JSX.Element {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/:merchantSlug/:storeSlug" element={<StoreLandingPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
