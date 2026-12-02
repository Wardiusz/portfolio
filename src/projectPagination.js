export function getProjectPage(total, size, firstIndex) {
  const pageCount = Math.max(1, Math.ceil(total / size));
  const page = Math.max(0, Math.min(pageCount - 1, Math.floor(firstIndex / size)));
  const start = page * size;
  
  return { page, pageCount, start, end: Math.min(start + size, total) };
}
