import type { SearchBoxDoc, SearchBoxTheme } from "./types";
import themesData from "../data/themes.generated.json";

export const themes = themesData as unknown as SearchBoxTheme[];
// Flatten from themes to avoid bundling the doc list twice.
export const docs: SearchBoxDoc[] = themes.flatMap((t) => t.docs);

const themeBySlug = new Map(themes.map((t) => [t.slug, t]));
const docByKey = new Map(docs.map((d) => [`${d.theme}/${d.slug}`, d]));

export function getThemes(): SearchBoxTheme[] {
  return themes;
}

export function getTheme(slug: string): SearchBoxTheme | undefined {
  return themeBySlug.get(slug);
}

export function getDoc(themeSlug: string, docSlug: string): SearchBoxDoc | undefined {
  return docByKey.get(`${themeSlug}/${docSlug}`);
}

export function getAdjacentDocs(themeSlug: string, docSlug: string) {
  const theme = themeBySlug.get(themeSlug);
  if (!theme) return { prev: undefined, next: undefined };
  const idx = theme.docs.findIndex((d) => d.slug === docSlug);
  return {
    prev: idx > 0 ? theme.docs[idx - 1] : undefined,
    next: idx >= 0 && idx < theme.docs.length - 1 ? theme.docs[idx + 1] : undefined,
  };
}

export const totalDocCount = docs.length;
export const themeCount = themes.length;
