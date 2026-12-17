import { toast } from "sonner";
import { watchWebVersion } from "@/utils/web-version";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD)
  watchWebVersion(() =>
    toast.info("새 버전이 배포됐습니다.", {
      description: "작업을 저장한 뒤 새로고침하면 최신 화면이 적용됩니다.",
      duration: Infinity,
      closeButton: true,
    }),
  );
