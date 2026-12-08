"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

// Links like "/#how". next/link does not scroll to the section when the current
// URL carries a query string (?utm_source=..., ?gclid=..., ?fbclid=...), so on the
// home page we scroll ourselves and keep the query string in the URL.
export default function AnchorLink({ href, onClick, ...rest }: ComponentProps<typeof Link> & { href: string }) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const [path, hash] = href.split("#");
    if (!hash || (path || "/") !== window.location.pathname) return;
    const el = document.getElementById(hash);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(history.state, "", `${window.location.pathname}${window.location.search}#${hash}`);
  };
  return <Link href={href} onClick={handle} {...rest} />;
}
