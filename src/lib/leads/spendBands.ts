/** Monthly LLM spend bands on the lead form, and the values stored for them. */
export const SPEND_BAND_VALUES = ["under_1k", "1k_10k", "10k_50k", "over_50k"] as const;
export type SpendBand = (typeof SPEND_BAND_VALUES)[number];

export const SPEND_BANDS: readonly { value: SpendBand; label: string }[] = [
  { value: "under_1k", label: "Under $1,000" },
  { value: "1k_10k", label: "$1,000 to $10,000" },
  { value: "10k_50k", label: "$10,000 to $50,000" },
  { value: "over_50k", label: "Over $50,000" },
];
