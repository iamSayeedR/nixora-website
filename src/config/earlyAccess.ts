export const earlyAccessConfig = {
  tentativeLaunchDate: "Launch date to be announced.",
  programStatus: "Private developer preview",
  pricingNote: "Free during private developer preview (subject to founder confirmation for later tiers).",
  analyticsEndpoint:
    import.meta.env.PUBLIC_NIXORA_ANALYTICS_URL ||
    "https://script.google.com/macros/s/AKfycbxnjTBv3vahhamh5LP378UVMIERPorQiJFL1JCKHn8rB5ak7NAuWYk0huF5V5yUTNFQ/exec",
  defaultExperiment: {
    experimentId: "early_access_default",
    variant: "control",
  },
} as const;
