import type { BusinessReport, ProductService } from "@/types/report";

function safeString(
  obj: unknown,
  defaultValue = ""
): string {
  if (typeof obj === "string") return obj;
  if (typeof obj === "number" || typeof obj === "boolean") return String(obj);
  return defaultValue;
}

function safeArray(obj: unknown): string[] {
  if (Array.isArray(obj)) {
    return obj.map((item) => safeString(item)).filter(Boolean);
  }
  return [];
}

function safeObject(
  obj: unknown,
  defaultValue: Record<string, unknown> = {}
): Record<string, unknown> {
  if (obj && typeof obj === "object" && !Array.isArray(obj)) {
    return obj as Record<string, unknown>;
  }
  return defaultValue;
}

function parseProductsServices(obj: unknown): ProductService[] {
  if (!Array.isArray(obj)) return [];
  return obj.map((item) => {
    if (typeof item === "string") {
      return { name: item, purpose: "", businessValue: "" };
    }
    if (item && typeof item === "object") {
      const o = item as Record<string, unknown>;
      return {
        name: safeString(o.name) || safeString(o.product) || safeString(o.service),
        purpose: safeString(o.purpose),
        businessValue: safeString(o.businessValue) || safeString(o.value),
      };
    }
    return { name: "", purpose: "", businessValue: "" };
  }).filter((p) => p.name);
}

export function parseReport(raw: unknown): BusinessReport {
  const data = safeObject(raw);
  const businessTypeRaw = safeObject(data.businessType);

  return {
    companyName: safeString(data.companyName, "Unknown Company"),
    website: safeString(data.website),
    logo: safeString(data.logo),
    tagline: safeString(data.tagline),
    businessType: {
      type: safeString(businessTypeRaw.type, "Other"),
      confidence: safeString(businessTypeRaw.confidence, "medium"),
    },
    description: safeString(data.description),
    whoTheyServe: safeArray(data.whoTheyServe),
    productsServices: parseProductsServices(data.productsServices),
    problemsSolved: safeArray(data.problemsSolved),
    targetCustomers: {
      industries: safeArray(safeObject(data.targetCustomers).industries),
      jobTitles: safeArray(safeObject(data.targetCustomers).jobTitles),
      geographies: safeArray(safeObject(data.targetCustomers).geographies),
    },
  };
}
