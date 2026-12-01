export type CatalogPriceInput = {
  template: { id: string; name: string; priceFrom: number | null; priceStatus: "PROPOSED" | "APPROVED" } | null;
  customization: "standard" | "expanded";
  features: { key: string; name: string; priceType: "FIXED" | "FROM" | "QUOTE"; price: number | null; priceStatus: "PROPOSED" | "APPROVED" }[];
};

/** Giá tối thiểu tham khảo, tính bằng VND nguyên. Hạng mục báo riêng không được cộng giả vào tổng. */
export function calculateCatalogEstimate(input: CatalogPriceInput) {
  if (!input.template || input.template.priceFrom === null) return null;
  const priced = input.features.filter((feature) => feature.priceType !== "QUOTE" && feature.price !== null);
  const minimum = input.template.priceFrom + priced.reduce((sum, feature) => sum + feature.price!, 0);
  return {
    templateId: input.template.id,
    templateName: input.template.name,
    basePrice: input.template.priceFrom,
    customization: input.customization,
    items: input.features.map((feature) => ({ key: feature.key, name: feature.name, priceType: feature.priceType, price: feature.price })),
    minimum,
    requiresConsultation: input.customization === "expanded" || input.features.some((feature) => feature.priceType !== "FIXED"),
    proposed: input.template.priceStatus === "PROPOSED" || input.features.some((feature) => feature.priceStatus === "PROPOSED"),
  };
}
