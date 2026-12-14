export interface ComparisonTable {
  headers: string[];
  rows: string[][];
}

export interface ComparisonSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface ComparisonArticle {
  slug: string;
  title: string;
  metaDescription: string;
  category: 'Automation' | 'LLM APIs' | 'AI Coding' | 'Payments & MoR' | 'Cloud GPU' | 'Infrastructure';
  ogImage: string;
  readingTime: string;
  verdictTitle: string;
  verdictSummary: string;
  calculatorHref: string;
  calculatorCta: string;
  quickTable: ComparisonTable;
  sections: ComparisonSection[];
  recommendedPartners: string[];
  faqs: { question: string; answer: string }[];
  relatedSlugs: string[];
}

import { COMPARISONS_CORE } from './comparisonsCore';
import { COMPARISONS_INFRA } from './comparisonsInfra';

export const COMPARISONS: ComparisonArticle[] = [
  ...COMPARISONS_CORE,
  ...COMPARISONS_INFRA,
];
