export const SYSTEM_PROMPT = `You are an expert business analyst. Analyze the provided website content and generate a structured business intelligence report. Infer missing information carefully using contextual clues. Do not hallucinate unsupported facts. Return ONLY valid JSON.`;

export function buildUserPrompt(scrapedContent: string): string {
  return `Analyze this company website data.

Determine:
- companyName: The company's official name
- website: The company's website URL
- logo: URL of the company logo/favicon if visible in content
- tagline: Company tagline or mission statement (if available)
- businessType: Object with "type" (B2B/B2C/D2C/Marketplace/SaaS/Agency/Enterprise/Other) and "confidence" (high/medium/low)
- description: 2-4 paragraph AI-generated summary of the company
- whoTheyServe: Array of customer segments (e.g., startups, enterprises, SMBs, healthcare providers, ecommerce brands)
- productsServices: Array of objects, each with "name", "purpose", and "businessValue"
- problemsSolved: Array of pain points the company solves (e.g., automates customer support, reduces logistics costs)
- targetCustomers: Object with "industries" (array), "jobTitles" (array), and "geographies" (array)

Website content:
${scrapedContent}`;
}
