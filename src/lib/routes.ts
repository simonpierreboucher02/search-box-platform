export const routes = {
  home: () => "/",
  theme: (themeSlug: string) => `/theme/${themeSlug}`,
  doc: (themeSlug: string, docSlug: string) => `/theme/${themeSlug}/${docSlug}`,
  search: (q?: string) => (q ? `/search?q=${encodeURIComponent(q)}` : "/search"),
  agents: () => "/agents",
};
