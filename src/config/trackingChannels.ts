export const TRACKING_CHANNELS = [
  { channel: "wa", query: "utm_source=whatsapp" },
  { channel: "li", query: "utm_source=linkedin" },
  { channel: "x", query: "utm_source=x" },
  { channel: "r", query: "utm_source=reddit" },
  { channel: "hn", query: "utm_source=hackernews" },
  { channel: "ih", query: "utm_source=indiehackers" },
  { channel: "ig", query: "utm_source=instagram" },
  { channel: "fb", query: "utm_source=facebook" },
  { channel: "ph", query: "utm_source=producthunt" },
  { channel: "gh", query: "utm_source=github" },
  { channel: "yt", query: "utm_source=youtube" },
  { channel: "tg", query: "utm_source=telegram" },
  { channel: "dc", query: "utm_source=discord" },
  { channel: "nl", query: "utm_source=newsletter&utm_medium=email" },
] as const;

export interface TrackingPageMeta {
  basePath: string;
  label: string;
  title: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  twitterTitle?: string;
  twitterDescription?: string;
}

export const TRACKING_PAGES: readonly TrackingPageMeta[] = [
  {
    basePath: "",
    label: "Nixora",
    title: "Nixora | AI Software & Agent Operations",
    description:
      "Your AI builds software and agents. Nixora is building the intelligence to deploy, diagnose, test and operate them, from production deployment to autonomous operations.",
    ogTitle: "Your AI Builds Software & Agents. Nixora Runs Them.",
    ogDescription:
      "Nixora is building an intelligent operational platform for AI-generated applications and agents. From deployment and troubleshooting to AI Companion, voice-enabled Copilot and autonomous operations.",
    twitterTitle: "Your AI Builds Software & Agents. Nixora Runs Them.",
    twitterDescription:
      "Nixora is building an intelligent operational platform for AI-generated applications and agents. From deployment and troubleshooting to AI Companion, voice-enabled Copilot and autonomous operations.",
  },
  {
    basePath: "early-access",
    label: "Nixora Early Access",
    title: "Nixora Early Access | Experience the Future of AI Operations",
    description:
      "Get early access to Nixora, the intelligent operational platform for AI-generated applications and agents. Explore deployment, diagnostics, AI Companion, voice-enabled Copilot and the future of autonomous operations.",
    ogTitle: "Experience the Future of AI Software & Agent Operations",
    ogDescription:
      "Your AI builds software and agents. Nixora is building the intelligence to run them. Join Nixora Early Access and be part of the journey towards intelligent deployment, agent operations and autonomous software management.",
    twitterTitle: "Nixora Early Access | AI Software & Agent Operations",
    twitterDescription:
      "Discover a new way to deploy, operate and manage AI-generated applications and agents. Join Nixora Early Access.",
  },
  {
    basePath: "product",
    label: "Nixora Platform",
    title: "Nixora Platform | AI Applications, Agents & Operations",
    description:
      "Discover how Nixora is evolving beyond deployment to handle application and agent operations, with intelligent diagnostics, AI Companion, voice-enabled Copilot and autonomous Autopilot.",
    ogTitle: "Meet the Nixora Platform",
    ogDescription:
      "One platform to deploy, diagnose, test and operate AI-generated applications and agents. Explore Nixora Control Plane, AI Companion, voice interaction, Copilot and Autopilot.",
  },
  {
    basePath: "about",
    label: "About Nixora",
    title: "About Nixora | Rethinking How Software & Agents Get Operated",
    description:
      "Nixora is building a future where developers can focus on creating software and agents while intelligent systems take care of deploying, operating and continuously improving them.",
    ogTitle: "Nixora | Beyond Building Software & Agents",
    ogDescription:
      "AI has changed how software and agents are created. Nixora is working towards changing how they get operated, bringing applications, AI agents and autonomous operations together.",
  },
  {
    basePath: "traction",
    label: "Nixora Traction",
    title: "Nixora Traction | Product Progress & Early Adoption",
    description:
      "Explore Nixora's product milestones, early adoption, deployment progress, pilot interest and journey towards intelligent application and AI agent operations.",
    ogTitle: "Nixora Progress | From Deployment to Autonomous Operations",
    ogDescription:
      "Follow Nixora's progress as it builds towards a future where AI-generated applications and agents can be deployed, operated and improved with less manual intervention.",
  },
  {
    basePath: "careers",
    label: "Nixora Careers",
    title: "Nixora Careers | Open Roles & Team Updates",
    description:
      "Explore career opportunities at Nixora. Check current openings or learn where future roles will be posted as we build the operational layer for AI software and agents.",
    ogTitle: "Careers at Nixora",
    ogDescription: "See current openings at Nixora. Future roles will be listed here as we grow.",
  },
  {
    basePath: "compare",
    label: "Nixora Comparisons",
    title: "Nixora Comparisons | A New Approach to Software & Agent Operations",
    description:
      "Explore how Nixora approaches the deployment and operation of AI-generated applications and agents, compared with traditional development, deployment and infrastructure platforms.",
    ogTitle: "A Different Approach to AI Software & Agent Operations",
    ogDescription:
      "Explore the difference between platforms that provide infrastructure tools and an intelligent operational platform designed to take on more of the work involved in running AI software and agents.",
  },
  {
    basePath: "resources",
    label: "Nixora Resources",
    title: "Nixora Resources | AI Software, Agents & Operations",
    description:
      "Explore insights and guides on AI-generated software, agent deployment, MCP, application operations, testing, troubleshooting, AI Copilot and autonomous systems.",
    ogTitle: "Explore the World of AI Software & Agent Operations",
    ogDescription:
      "Learn how applications and AI agents are built, deployed and operated, with insights into intelligent infrastructure, agent evaluation, AI Companion and autonomous operations.",
  },
  {
    basePath: "privacy",
    label: "Nixora Privacy Policy",
    title: "Nixora Privacy Policy | Data Protection & Privacy",
    description:
      "Understand how Nixora collects, uses, stores and protects information when you access its website, platform and related services.",
    ogTitle: "Nixora Privacy Policy",
    ogDescription:
      "Learn about Nixora's approach to user information, data handling, privacy and protection.",
  },
  {
    basePath: "terms",
    label: "Nixora Terms of Service",
    title: "Nixora Terms of Service | Platform & Usage Terms",
    description:
      "Review the terms governing access to and use of Nixora's website, platform and services, including user responsibilities and acceptable use.",
    ogTitle: "Nixora Terms of Service",
    ogDescription:
      "Understand the terms, conditions and responsibilities associated with using Nixora.",
  },
];
