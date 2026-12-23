import { tryDecodeURIComponent } from "hono/utils/url";

export const decodeSlug = (segment: string): string => tryDecodeURIComponent(segment);

export const eventPath = (slug: string): string => `/e/${encodeURIComponent(slug)}.evnt.json`;
