// Determine which fragment to carry across languages from the current scroll position.
export function activeSection(sections, { hash, scrollTop, maxScroll, headerBottom }) {
  const explicit = sections.find(({id}) => '#' + id === hash);
  if (explicit) {
    // At the end of a short page several anchors can share the same scroll position.
    // The URL resolves that ambiguity, but only until the reader scrolls away.
    const expected = Math.max(0, Math.min(maxScroll, scrollTop + explicit.top - explicit.scrollMargin));
    if (Math.abs(scrollTop - expected) <= 2) return explicit.id;
  }
  if (scrollTop <= 2) return sections[0]?.id;
  if (scrollTop >= maxScroll - 2) return sections.at(-1)?.id;
  return sections.filter(({top}) => top <= headerBottom + 4).at(-1)?.id ?? sections[0]?.id;
}
