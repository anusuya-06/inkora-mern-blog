/** Builds a compact page list such as [1, 'ellipsis-1', 4, 5, 6, 'ellipsis-6', 10]. */
export function buildPageList(current, total) {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((page, index) => {
    if (index > 0) {
      const previous = sorted[index - 1];
      if (page - previous === 2) result.push(previous + 1);
      else if (page - previous > 2) result.push(`ellipsis-${previous}`);
    }
    result.push(page);
  });
  return result;
}
