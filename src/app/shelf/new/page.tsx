import type { Metadata } from "next";
import { Suspense } from "react";
import { CustomProductForm } from "@/components/shelf/CustomProductForm";

export const metadata: Metadata = { title: "직접 입력 · 찰떡" };

export default function NewCustomProductPage() {
  return (
    <Suspense fallback={null}>
      <CustomProductForm />
    </Suspense>
  );
}
