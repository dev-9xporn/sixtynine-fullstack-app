import crypto from "crypto";
import type { ActorType, DeviceCategory } from "@/schemas/analytics";

const IP_HASH_SECRET =
  process.env.VISITOR_JWT_SECRET || "xcinema-ip-salt-secret";

export interface DetectedVisitorInfo {
  actorType: ActorType;
  isBot: boolean;
  botName: string | null;
  client: {
    userAgent: string;
    deviceType: DeviceCategory;
    os: string;
    browser: string;
    language: string | null;
  };
  network: {
    ipHash: string | null;
    country: string | null;
    city: string | null;
    referrerDomain: string | null;
  };
}

const AI_AGENT_PATTERNS: Array<{ regex: RegExp; name: string }> = [
  { regex: /GPTBot|ChatGPT-User|OAI-SearchBot/i, name: "OpenAI-Agent" },
  { regex: /ClaudeBot|Claude-Web|anthropic-ai/i, name: "Claude-Agent" },
  { regex: /PerplexityBot|Perplexity-User/i, name: "Perplexity-Agent" },
  { regex: /Google-Extended|Gemini-Deep-Research/i, name: "Google-AI-Agent" },
  { regex: /Bytespider/i, name: "ByteDance-AI" },
  { regex: /CCBot/i, name: "CommonCrawl-AI" },
  { regex: /Meta-ExternalAgent|FacebookBot/i, name: "Meta-AI-Agent" },
  { regex: /Applebot-Extended/i, name: "Apple-AI-Agent" },
];

const CRAWLER_PATTERNS: Array<{ regex: RegExp; name: string }> = [
  { regex: /Googlebot/i, name: "Googlebot" },
  { regex: /Bingbot/i, name: "Bingbot" },
  { regex: /YandexBot/i, name: "YandexBot" },
  { regex: /DuckDuckBot/i, name: "DuckDuckBot" },
  { regex: /AhrefsBot|SemrushBot|MJ12bot/i, name: "SEO-Crawler" },
];

const AUTOMATION_PATTERNS: Array<{ regex: RegExp; name: string }> = [
  { regex: /HeadlessChrome/i, name: "HeadlessChrome" },
  {
    regex: /Puppeteer|Playwright|Selenium|PhantomJS/i,
    name: "BrowserAutomation",
  },
  {
    regex: /curl\/|python-requests|axios\/|node-fetch|undici|Go-http-client/i,
    name: "ScriptClient",
  },
];

/**
 * Classifies incoming HTTP request headers to identify human visitors versus AI agents,
 * search crawlers, and headless automation, while extracting privacy-safe HMAC IP hashes and geo metadata.
 */
export function analyzeVisitorHeaders(headerList: Headers): DetectedVisitorInfo {
  const ua = (headerList.get("user-agent") || "").slice(0, 512);

  // 1. Classify actor type (AI agent, search crawler, automation script, or human)
  let actorType: ActorType = "human";
  let isBot = false;
  let botName: string | null = null;

  for (const p of AI_AGENT_PATTERNS) {
    if (p.regex.test(ua)) {
      actorType = "ai_agent";
      isBot = true;
      botName = p.name;
      break;
    }
  }

  if (!isBot) {
    for (const p of CRAWLER_PATTERNS) {
      if (p.regex.test(ua)) {
        actorType = "crawler";
        isBot = true;
        botName = p.name;
        break;
      }
    }
  }

  if (!isBot) {
    for (const p of AUTOMATION_PATTERNS) {
      if (p.regex.test(ua)) {
        actorType = "automation";
        isBot = true;
        botName = p.name;
        break;
      }
    }
  }

  if (!isBot && /bot|spider|crawl|slurp|mediapartners/i.test(ua)) {
    actorType = "crawler";
    isBot = true;
    botName = "GenericBot";
  }

  if (!ua) {
    actorType = "unknown";
  }

  // 2. Determine client device category
  let deviceType: DeviceCategory = "unknown";
  if (isBot) {
    deviceType = "bot";
  } else if (
    /smart-tv|smarttv|googletv|appletv|hbbtv|roku|tizen|webos/i.test(ua)
  ) {
    deviceType = "smart_tv";
  } else if (/tablet|ipad|playbook|silk/i.test(ua)) {
    deviceType = "tablet";
  } else if (
    /mobile|iphone|ipod|android|blackberry|opera mini|iemobile/i.test(ua)
  ) {
    deviceType = "mobile";
  } else if (ua) {
    deviceType = "desktop";
  }

  // 3. Detect operating system
  let os = "Unknown";
  if (/Windows/i.test(ua)) os = "Windows";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/Mac OS X|Macintosh/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua)) os = "Linux";

  // 4. Detect browser or bot agent name
  let browser = "Unknown";
  if (/Edg\//i.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/i.test(ua)) browser = "Opera";
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = "Chrome";
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = "Safari";
  else if (/Firefox\//i.test(ua)) browser = "Firefox";
  else if (botName) browser = botName;

  // 5. Extract primary preferred language
  const acceptLang = headerList.get("accept-language");
  const language = acceptLang
    ? acceptLang.split(",")[0].trim().slice(0, 16)
    : null;

  // 6. Compute privacy-safe HMAC-SHA256 IP hash and extract CDN geo headers
  const rawIp =
    headerList.get("cf-connecting-ip") ||
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerList.get("x-real-ip") ||
    "";

  const ipHash = rawIp
    ? crypto.createHmac("sha256", IP_HASH_SECRET).update(rawIp).digest("hex")
    : null;

  const country =
    headerList.get("cf-ipcountry") ||
    headerList.get("x-vercel-ip-country") ||
    null;

  const city =
    headerList.get("cf-ipcity") ||
    headerList.get("x-vercel-ip-city") ||
    null;

  // 7. Extract normalized referrer hostname
  let referrerDomain: string | null = null;
  const referer = headerList.get("referer");
  if (referer) {
    try {
      referrerDomain = new URL(referer).hostname.replace(/^www\./, "");
    } catch {
      referrerDomain = null;
    }
  }

  return {
    actorType,
    isBot,
    botName,
    client: {
      userAgent: ua,
      deviceType,
      os,
      browser,
      language,
    },
    network: {
      ipHash,
      country,
      city,
      referrerDomain,
    },
  };
}