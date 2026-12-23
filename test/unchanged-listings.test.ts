import { expect, it, vi } from "vitest";
import { LISTINGS } from "../src/listing";
import { scrape } from "../src/scrape";

const listingWith = (cacheNumber: string) =>
	`<div class="blue-filter-box-content-list-item event-card" data-datefrom="20261210" data-dateto="20261210">
<a href="https://vilniustech.lt/universitetas/renginiai/kifmas/"><div class="heading-4">KIF’mas</div>
<img data-src="https://vilniustech.lt/wp-content/uploads/2026/11/a-768x513.jpg?${cacheNumber}" alt="a"></a>`;

const siteServing = (cacheNumber: string) => async (input: RequestInfo | URL) => {
	const url = String(input);
	if (url === LISTINGS.lt) return new Response(listingWith(cacheNumber));
	return new Response("");
};

it("does not rebuild an event when only the image cache number changes", async () => {
	const site = vi.spyOn(globalThis, "fetch").mockImplementation(siteServing("x89293"));
	const first = await scrape(null);
	site.mockImplementation(siteServing("x73481"));
	const second = await scrape(first);
	site.mockRestore();
	expect(second.stats).toMatchObject({ built: 0, reused: 1 });
});
