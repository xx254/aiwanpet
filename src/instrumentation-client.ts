// PostHog analytics. Runs in the browser before the app becomes interactive.
// Does nothing until NEXT_PUBLIC_POSTHOG_KEY is set, and only reports from the live domain
// (so local dev and Vercel preview builds don't pollute the numbers).
import posthog from "posthog-js";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;

if (key && /(^|\.)aiwanpet\.com$/.test(window.location.hostname)) {
  try {
    posthog.init(key, {
      api_host: "https://us.i.posthog.com",
      defaults: "2025-05-24", // also records client-side route changes as page views
      capture_pageleave: true, // needed for time on page and scroll depth
      person_profiles: "identified_only",
    });
  } catch (error) {
    console.error("analytics init failed", error);
  }
}
