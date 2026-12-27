// Only navigate within the blog document. Other site pages, external links,
// downloads and in-article anchors retain normal browser behavior.
export function blogDestination(href, currentHref) {
  let destination, current;
  try {
    current = new URL(currentHref);
    destination = new URL(href, current);
  } catch {
    return null;
  }
  if (destination.origin !== current.origin || !/^\/blog\/?$/.test(destination.pathname)) return null;
  if (destination.search === current.search && destination.hash) return null;
  destination.pathname = '/blog/';
  return destination;
}

export function shouldHandleBlogClick(event, link) {
  return !!link && !event.defaultPrevented && event.button === 0 &&
    !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
    (!link.target || link.target === '_self') && !link.hasAttribute('download');
}
