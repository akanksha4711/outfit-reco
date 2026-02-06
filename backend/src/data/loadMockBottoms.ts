import fs from "fs";
import path from "path";
import { Product } from "../types";

export function loadMockBottoms(): Product[] {
  const filePath = path.join(process.cwd(), "data", "mock_bottoms.json");
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, "utf-8");
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed as Product[];
}
