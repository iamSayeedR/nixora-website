export const earlyAccessConfig = {
  tentativeLaunchDate: "Launch date to be announced.",
  programStatus: "Private developer preview",
  pricingNote: "Free during private developer preview (subject to founder confirmation for later tiers).",
  analyticsEndpoint:
    import.meta.env.PUBLIC_NIXORA_ANALYTICS_URL ||
    "https://script.google.com/macros/s/AKfycbwLtxaVJ6kaj7YvaoZx_Jlf63A_1Izld1_jclk9OQkBF-sg7sMnmLprJnoCa5yC69p7/exec",
  defaultExperiment: {
    experimentId: "early_access_default",
    variant: "control",
  },
} as const;
