import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { guestbookPreview } from "./preview/guestbook";
export default defineConfig({ plugins: [react(), guestbookPreview()] });
