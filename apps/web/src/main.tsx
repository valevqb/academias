import "./index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { Toaster } from "@/components/toast";

import { App } from "./app";

const el = document.getElementById("root");
if (!el) {
  throw new Error("Root element #root not found");
}

createRoot(el).render(
  <StrictMode>
    <>
      <App />
      <Toaster richColors position="top-right" theme="dark" />
    </>
  </StrictMode>,
);
