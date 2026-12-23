import { describe, expect, it, vi } from "vitest";
import worker from "../src/index";
import { parseCards } from "../src/listing";
import { scrape } from "../src/scrape";
import { readEvents, type EventEntry } from "../src/storage";

const SEGMENT = "kaledas-sveskime-kartu-kifmas-70-%f0%9f%8e%84";
const SLUG = "kaledas-sveskime-kartu-kifmas-70-🎄";

const listing = `<div class="blue-filter-box-content-list-item event-card" data-datefrom="20261210" data-dateto="20261210">
<a href="https://vilniustech.lt/universitetas/renginiai/${SEGMENT}/"><div class="heading-4">KIF’mas 🎄</div></a>`;

const entry: EventEntry = {
	data: { v: "0.2", id: "urn:uuid:0", name: { lt: "KIF’mas 🎄" } },
	source: "",
	build: 0,
	etag: "0",
	updated: "2026-12-22T00:00:00.000Z",
};

const kvHolding = (slug: string) =>
	({
		get: async () => JSON.stringify({ updated: entry.updated, events: { [slug]: entry } }),
	}) as unknown as KVNamespace;

const get = (path: string, slug: string) =>
	worker.fetch(new Request(`https://vgtu.test${path}`), { EVENTS: kvHolding(slug) });

describe("an event whose page address is percent-encoded", () => {
	it("takes the decoded name as its slug", () => {
		expect(parseCards(listing, "lt")[0]?.slug).toBe(SLUG);
	});

	for (const [when, stored] of [
		["stored under the encoded name", SEGMENT],
		["stored under the decoded name", SLUG],
	] as const)
		describe(when, () => {
			it("is served at the address the index gives", async () => {
				const index = (await (await get("/index.json", stored)).json()) as {
					items: { href: string }[];
				};
				expect((await get(index.items[0]!.href, stored)).status).toBe(200);
			});

			it("is served at the address the feed gives", async () => {
				const feed = (await (await get("/feed.json", stored)).json()) as {
					items: { url: string }[];
				};
				const { pathname } = new URL(feed.items[0]!.url);
				expect((await get(pathname, stored)).status).toBe(200);
			});

			it("is served at the lowercase address published before", async () => {
				expect((await get(`/e/${SEGMENT}.evnt.json`, stored)).status).toBe(200);
			});
		});

	it("keeps its stored copy through a scrape with nothing left to fetch", async () => {
		const fetchListing = vi
			.spyOn(globalThis, "fetch")
			.mockImplementation(async () => new Response(listing));
		const next = await scrape(await readEvents(kvHolding(SEGMENT)), 0);
		fetchListing.mockRestore();
		expect(next.events[SLUG]).toEqual(entry);
		expect(next.stats?.removed).toBe(0);
	});
});
