export const earlyAccessConfig = {
  tentativeLaunchDate: "Launch date to be announced.",
  programStatus: "Private developer preview",
  pricingNote: "Free during private developer preview (subject to founder confirmation for later tiers).",
  launchBanner: {
    label: "Launching soon",
    message: "Private developer preview is open with limited early-access slots per cohort",
    ctaLabel: "Request early access",
    ctaHref: "/early-access",
  },
  slotsNote: "Limited early-access slots per cohort",
  analyticsEndpoint:
    import.meta.env.PUBLIC_NIXORA_ANALYTICS_URL ||
    "https://script.google.com/macros/s/AKfycbwijTaDtle4T2KtaooiXr7sRZP-tlKb6KbRNSL_t-I312TjTWCL1IqbCD7v6nAPujQi/exec",
  defaultExperiment: {
    experimentId: "early_access_default",
    variant: "control",
  },
} as const;
