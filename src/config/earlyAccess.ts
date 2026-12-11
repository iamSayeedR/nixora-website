export const earlyAccessConfig = {
  tentativeLaunchDate: "Launch date to be announced.",
  programStatus: "Private developer preview",
  pricingNote: "Free during private developer preview (subject to founder confirmation for later tiers).",
  analyticsEndpoint:
    import.meta.env.PUBLIC_NIXORA_ANALYTICS_URL ||
    "https://script.google.com/macros/s/AKfycbwijTaDtle4T2KtaooiXr7sRZP-tlKb6KbRNSL_t-I312TjTWCL1IqbCD7v6nAPujQi/exec",
  defaultExperiment: {
    experimentId: "early_access_default",
    variant: "control",
  },
} as const;
