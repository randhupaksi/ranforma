export const pages = {
  '/': 'Home',
  '/platform': 'Platform',
  '/how-it-works': 'How it works',
  '/preview': 'Live preview',
  '/about': 'About',
} as const;
export type Page = keyof typeof pages;
