export interface ProductService {
  name: string;
  purpose: string;
  businessValue: string;
}

export interface BusinessType {
  type: string;
  confidence: string;
}

export interface TargetCustomers {
  industries: string[];
  jobTitles: string[];
  geographies: string[];
}

export interface BusinessReport {
  companyName: string;
  website: string;
  logo: string;
  tagline?: string;
  businessType: BusinessType;
  description: string;
  whoTheyServe: string[];
  productsServices: ProductService[];
  problemsSolved: string[];
  targetCustomers: TargetCustomers;
}

export interface AnalyzeResponse {
  success: boolean;
  report?: BusinessReport;
  error?: string;
}

export type LoadingStep = "idle" | "crawling" | "analyzing" | "generating" | "complete";
