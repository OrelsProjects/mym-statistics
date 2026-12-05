/**
 * Unguessable share tokens for Deep Siam categories: /c/<token> is a public,
 * login-free copy of that category only (and its subcategories and products).
 * Tokens live in data/category-share-tokens.json so a recrawl of catalog.json does not wipe them.
 */
import tokens from "./data/category-share-tokens.json";
import { crumbs, getCategory, getProductByPath, type Category } from "./catalog";

export const CATEGORY_SHARE_TOKENS = tokens as Record<string, string>;

const byToken = new Map<string, Category>();
for (const [path, token] of Object.entries(CATEGORY_SHARE_TOKENS)) {
  const c = getCategory(path);
  if (c && !c.missing) byToken.set(token, c);
}

export function getCategoryByShareToken(token: string): Category | undefined {
  return byToken.get(token);
}

export function shareTokenOfCategory(path: string): string | undefined {
  return CATEGORY_SHARE_TOKENS[path];
}

export function categoryTreePaths(c: Category, acc = new Set<string>()): Set<string> {
  acc.add(c.path);
  for (const s of c.subs) {
    const sc = getCategory(s.path);
    if (sc && !sc.missing) categoryTreePaths(sc, acc);
  }
  return acc;
}

/** True when `path` is the shared category, a subcategory, or a product inside that tree. */
export function pathInCategoryScope(root: Category, path: string): boolean {
  const tree = categoryTreePaths(root);
  if (tree.has(path)) return true;
  const p = getProductByPath(path);
  if (!p) return false;
  if ((p.categories ?? []).some(c => tree.has(c))) return true;
  return Array.from(tree).some(c => p.path === c || p.path.startsWith(c + "/"));
}

/** Crumbs clipped so a category share cannot navigate above its root. */
export function crumbsInScope(path: string, root?: string) {
  const all = crumbs(path);
  if (!root) return all;
  const i = all.findIndex(c => c.path === root);
  return i >= 0 ? all.slice(i) : all;
}
