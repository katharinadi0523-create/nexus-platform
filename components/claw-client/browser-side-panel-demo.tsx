"use client";

import { LiveBrowserSurface, type BrowserActivityEvent, type BrowserOpenRequest } from "./live-browser-surface";

export function BrowserSidePanelDemo({ openRequest, onActivity, readAfterOpen = false }: { openRequest?: BrowserOpenRequest; onActivity?: (event: BrowserActivityEvent) => void; readAfterOpen?: boolean }) {
  return <LiveBrowserSurface openRequest={openRequest} onActivity={onActivity} readAfterOpen={readAfterOpen} />;
}
