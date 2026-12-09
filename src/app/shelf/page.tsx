import type { Metadata } from "next";
import { ShelfManager } from "@/components/shelf/ShelfManager";

export const metadata: Metadata = { title: "내 화장대 · 찰떡" };

export default function ShelfPage() {
  return <ShelfManager />;
}
