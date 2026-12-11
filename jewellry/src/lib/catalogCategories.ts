export const catalogCategories = [
  { name: "Rings", image: "A22037OX-1-apm-monaco-meteorites-and-circles-ring.jpg?v=1724399736" },
  { name: "Earrings", image: "AE16017XKG-apm-monaco-pav-kaa-earrings.jpg?v=1732181066" },
  { name: "Bracelets", image: "AB5375XKR-apm-monaco-kaa-double-wrap-around-bangle-1.jpg?v=1732180153" },
  { name: "Necklaces", image: "AC7810XKGR-apm-monaco-kaa-wrap-around-choker-3.jpg?v=1732180781" },
] as const;

export function categoryImage(image: string, width: number) {
  return `https://www.apm.mc/cdn/shop/files/${image}&width=${width}`;
}
