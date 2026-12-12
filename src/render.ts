import type { Model, Snapshot } from "./types";

// The cron runs every 4 hours, so this is three missed runs in a row
export const STALE_AFTER_MS = 12 * 60 * 60 * 1000;

export function isStale(fetchedAt: string, now: Date): boolean {
	return now.getTime() - Date.parse(fetchedAt) > STALE_AFTER_MS;
}

// Link previews need absolute URLs. The workers.dev address points here too
export const SITE_URL = "https://models.ddewhurst.com";
// Part of the page's ETag: bump it when the markup or the CSS changes, so browsers don't revalidate an old page to 304
export const RENDER_VERSION = "5";
const TITLE = "Trending Models: Hugging Face trending, with memory";
const DESCRIPTION =
	"The models trending on Hugging Face right now, charted every four hours with how many days each has trended.";
// public/og.png, made from scripts/og-image.html
const OG_IMAGE_ALT = "Trending Models, with blue score bars and green badges for new models.";

// Increase the emphasis at four and seven distinct days.
const MID_RUN = 4;
const LONG_RUN = 7;

// Preserve the order of the Hugging Face trending feed.
export function renderPage(snapshot: Snapshot | null, now = new Date()): string {
	const models = snapshot?.models ?? [];
	const newCount = models.filter((m) => m.isNew).length;
	const historyStart = snapshot?.historyStart ? shortDate(`${snapshot.historyStart}T00:00:00Z`) : null;
	// Score bars scale to the top score, so scores compare at a glance
	const maxScore = Math.max(0, ...models.map((m) => m.trendingScore));
	const hasHistory = models.some((m) => m.daysTrending !== undefined);
	const chart = models.length
		? `<div class="heads" aria-hidden="true"><span>Rank</span><span>Model</span><span>Days trending</span><span>Score</span></div>
		<ol class="rows" role="list">${models.map((m, i) => renderRow(m, i + 1, maxScore)).join("")}</ol>`
		: `<div class="empty"><p class="empty-title">No trending data yet.</p><p>The first chart is compiled on the next 4-hour run.</p></div>`;

	const when = snapshot ? chartTime(snapshot.fetchedAt) : null;
	const stale =
		snapshot && isStale(snapshot.fetchedAt, now)
			? `<p class="stale" role="status">This chart is from ${timeAgo(snapshot.fetchedAt, now)}. Updates seem to have stopped, so it may be out of date.</p>`
			: "";

	return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE}</title>
<meta name="description" content="${DESCRIPTION}">
<link rel="canonical" href="${SITE_URL}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Trending Models">
<meta property="og:url" content="${SITE_URL}/">
<meta property="og:title" content="${TITLE}">
<meta property="og:description" content="${DESCRIPTION}">
<meta property="og:image" content="${SITE_URL}/og.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${OG_IMAGE_ALT}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#10131a" media="(prefers-color-scheme: dark)">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(FAVICON)}">
<link rel="preload" href="/fonts/archivo-v25-latin.woff2" as="font" type="font/woff2" crossorigin>
<style>${CSS}</style>
</head>
<body>
<header>
	<div>
		<h1><span class="mark" aria-hidden="true"></span>Trending Models</h1>
		<p>What’s trending on Hugging Face, updated every four hours.</p>
	</div>
	${when && snapshot ? `<p class="when${stale ? " outdated" : ""}">
		<strong class="when-ago">Updated ${timeAgo(snapshot.fetchedAt, now)}</strong>
		<span>${when.day} · <time datetime="${esc(snapshot.fetchedAt)}">${when.time} UTC</time></span>
	</p>` : ""}
</header>
${stale}
${models.length ? `<div class="key">
	<p class="summary">
		<span>${models.length} ${models.length === 1 ? "model" : "models"}</span>
		${newCount ? `<span class="stamp">${newCount} new</span>` : ""}
	</p>
	<p>Ranked by Hugging Face's trending score.</p>
</div>` : ""}
<main>
	${chart}
	${models.length > 1 ? `<p class="bar-note">Bars compare each model’s score with the highest score.</p>` : ""}
	${hasHistory ? `<p class="note">We count each day on Hugging Face trending once${historyStart ? `, starting on ${historyStart}` : ""}.${newCount ? " New marks a model’s first day on Hugging Face trending." : ""}</p>` : ""}
</main>
<footer>
	<p>Data from <a href="https://huggingface.co/models">huggingface.co/models</a> and the Hugging Face API. Not affiliated with Hugging Face.</p>
	<p class="foot-links"><a href="https://trending.ddewhurst.com/">GitHub trending</a><a href="/api/trending">JSON</a><a href="https://github.com/danjdewhurst/trending-models">Source</a><a href="https://ddewhurst.com" rel="author">ddewhurst.com</a></p>
</footer>
</body>
</html>`;
}

function renderRow(model: Model, position: number, maxScore: number): string {
	const created = model.createdAt ? shortDate(model.createdAt) : null;
	const facts = [
		model.library ? esc(model.library) : null,
		model.license ? `${esc(model.license)} license` : null,
		model.gated ? "gated" : null,
		created ? `created ${created}` : null,
	]
		// No-break spaces keep a fact whole, so a date or a license never splits across lines
		.flatMap((f) => (f ? [f.replace(/ /g, "\u00a0")] : []));
	// The smallest score still shows a sliver; no score shows an empty track
	const bar = maxScore > 0 && model.trendingScore > 0 ? Math.max(8, Math.round((model.trendingScore / maxScore) * 100)) : 0;

	return `
		<li class="row${position === 1 ? " one" : ""}">
			<span class="pos">${position}</span>
			<div class="body">
				<a class="name" href="${esc(model.url)}" title="${esc(model.author ? `${model.author} / ${model.name}` : model.name)}">${model.author ? `<span class="who"><span class="owner">${esc(model.author)}</span><span class="sep"> / </span></span>` : ""}<span class="model">${esc(model.name)}</span></a>
				<p class="by">
					${model.task ? `<span class="task">${esc(taskName(model.task))}</span>` : ""}
					${model.params ? `<span title="${formatFull(model.params)} parameters"><span aria-hidden="true">${formatParams(model.params)} params</span><span class="sr-only">${formatParams(model.params)} parameters</span></span>` : ""}
					<span title="${formatFull(model.likes)} likes"><span aria-hidden="true">${formatCompact(model.likes)} likes</span><span class="sr-only">${formatFull(model.likes)} likes</span></span>
					<span class="downloads" title="${formatFull(model.downloads)} downloads in the last 30 days"><span aria-hidden="true">${formatCompact(model.downloads)} downloads</span><span class="sr-only">${formatFull(model.downloads)} downloads in the last 30 days</span></span>
				</p>
				${facts.length ? `<p class="facts">${facts.join(" · ")}</p>` : ""}
			</div>
			<span class="on">${renderDaysOn(model)}</span>
			<p class="gain">
				<span class="gain-n">${formatFull(model.trendingScore)}<span class="sr-only"> trending score</span></span>
				<span class="bar" aria-hidden="true"><span style="width:${bar}%"></span></span>
			</p>
		</li>`;
}

function renderDaysOn(model: Model): string {
	if (model.isNew) {
		return `<span aria-hidden="true"><span class="stamp" title="First day on Hugging Face trending">New</span></span><span class="sr-only">New today</span>`;
	}
	const days = model.daysTrending;
	if (!days) return `<span aria-hidden="true">–</span><span class="sr-only">No history yet</span>`;
	const emphasis = days >= LONG_RUN ? ' class="run long"' : days >= MID_RUN ? ' class="run"' : "";
	const unit = days === 1 ? "day" : "days";
	return `<span aria-hidden="true"${emphasis}>${days} ${unit}</span><span class="sr-only">Trended on ${days} ${unit}</span>`;
}

// "text-generation" → "Text generation". The tag is the pipeline name Hugging Face filters by
export function taskName(task: string): string {
	const words = task.replace(/[-_]+/g, " ").trim();
	return words.charAt(0).toUpperCase() + words.slice(1);
}

// 1728801536 → "1.73B", 763205315794 → "763B": close to the sizes models are named by
export function formatParams(n: number): string {
	return new Intl.NumberFormat("en-US", { notation: "compact", maximumSignificantDigits: 3 }).format(n);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
// Spelled out, because Intl's en-GB short month is "Sept" in some runtimes and "Sep" in others
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "Sun 1 Nov 2026" and "16:00", in UTC. Null for a timestamp that doesn't parse, so the header omits it
export function chartTime(iso: string): { day: string; time: string } | null {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return null;
	const pad = (n: number) => String(n).padStart(2, "0");
	return {
		day: `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
		time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
	};
}

function esc(text: string): string {
	return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function formatFull(n: number): string {
	return n.toLocaleString("en-US");
}

function formatCompact(n: number): string {
	return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n).toLowerCase();
}

// "23 Oct 2026", in UTC. Null for a timestamp that doesn't parse
export function shortDate(iso: string): string | null {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return null;
	return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function timeAgo(iso: string, now: Date): string {
	const minutes = Math.round((now.getTime() - new Date(iso).getTime()) / 60000);
	if (minutes < 1) return "just now";
	if (minutes < 60) return `${minutes} min ago`;
	const hours = Math.round(minutes / 60);
	if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
	const days = Math.round(hours / 24);
	return `${days} day${days === 1 ? "" : "s"} ago`;
}

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="5" fill="#fff"/><path stroke="#1046ed" stroke-width="5" d="M3 26 13 6M11 26 21 6M19 26 29 6"/></svg>`;

// Unicode ranges from Google Fonts' latin and latin-ext subsets. Font files are in public/fonts
const LATIN =
	"U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";
const LATIN_EXT =
	"U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF";

// Archivo is a variable font, so one file covers every weight we use
const fontFace = (family: string, file: string, weight: string, range: string) =>
	`@font-face { font-family: "${family}"; font-style: normal; font-weight: ${weight}; font-display: swap; src: url(/fonts/${file}) format("woff2"); unicode-range: ${range}; }`;

const CSS = `
${fontFace("Archivo", "archivo-v25-latin.woff2", "400 800", LATIN)}
${fontFace("Archivo", "archivo-v25-latin-ext.woff2", "400 800", LATIN_EXT)}
:root {
	color-scheme: light dark;
	--sheet: #ffffff;
	--fresh: #13854a;
	--old: #b55a00;
	--ink: #10131a;
	--muted: #525969;
	--blue: #1046ed;
	--wash: #eff5ff;
	--rule: #dce1e9;
	--track: #e1e5ee;
	--head: #eef1f6;
	--mint: #d2fbe4;
	--green: #00663f;
}
@media (prefers-color-scheme: dark) {
	:root {
		--sheet: #10131a;
		--fresh: #22bf65;
		--old: #ef952a;
		--ink: #f4f6fc;
		--muted: #bbc3d3;
		--blue: #87acff;
		--wash: #182640;
		--rule: #303847;
		--track: #39445a;
		--head: #202633;
		--mint: #123e33;
		--green: #82efbc;
	}
}
* { box-sizing: border-box; }
body {
	margin: auto; max-width: 1240px; padding: 40px min(4%, 50px) 32px;
	background: var(--sheet); color: var(--ink);
	font: 15px/1.45 Archivo, "PingFang SC", "Hiragino Sans", "Microsoft YaHei", "Noto Sans SC", sans-serif; font-variant-numeric: tabular-nums;
}
h1, p, ol { margin: 0; padding: 0; }
a { color: inherit; text-decoration: none; }
.model, footer a { text-decoration: underline; text-underline-offset: 3px; text-decoration-color: color-mix(in srgb, currentColor 45%, transparent); }
.name:hover .model, footer a:hover { text-decoration-color: currentColor; }
a:focus-visible { outline: 2px solid var(--blue); outline-offset: 3px; }
.sr-only { position: absolute; width: 1px; height: 1px; white-space: nowrap; overflow: hidden; clip-path: inset(50%); }
header, .key, footer { display: flex; justify-content: space-between; align-items: center; gap: 16px; }
header { align-items: flex-start; color: var(--muted); font-size: 17px; }
h1 {
	display: flex; align-items: center; gap: .4em; margin-bottom: 7px;
	color: var(--ink); font-size: clamp(34px, 4.4vw, 56px); font-weight: 800; line-height: 1.05; letter-spacing: -.055em;
}
.mark {
	width: .92em; height: .7em; margin-inline: .18em; transform: skew(-28deg);
	background: linear-gradient(90deg, var(--blue) 23%, transparent 23% 38.5%, var(--blue) 38.5% 61.5%, transparent 61.5% 77%, var(--blue) 77%);
}
.when { text-align: right; font-size: 14px; margin-top: 6px; }
.when-ago { display: block; color: var(--ink); font-size: 17px; margin-bottom: 3px; }
.when-ago::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: var(--fresh); margin-right: 9px; }
.outdated .when-ago::before { background: var(--old); }
.stale, .empty { margin-top: 24px; padding: 20px; background: var(--head); }
.empty-title { font-size: 24px; font-weight: 700; }
.key { margin: 34px 0 22px; flex-wrap: wrap; }
.summary { display: flex; align-items: center; flex-wrap: wrap; gap: 18px; font-weight: 700; font-size: 19px; letter-spacing: -.02em; }
.stamp { display: inline-block; background: var(--mint); color: var(--green); font-weight: 700; padding: 3px 10px; border-radius: 7px; font-size: 15px; }
.key > p:last-child { font-size: 14px; color: var(--muted); }
.heads, .row {
	display: grid; grid-template-columns: 60px minmax(0,1fr) 15% 22%;
	grid-template-areas: "rank model days score"; gap: 12px; align-items: center; padding: 14px 18px;
}
.heads { background: var(--head); font-weight: 700; position: sticky; top: 0; z-index: 1; padding-block: 11px; }
.heads :nth-child(3), .on { text-align: center; }
.row { border-bottom: 1px solid var(--rule); scroll-margin-top: 54px; }
.one, .row:hover, .row:focus-within { background: var(--wash); }
.pos { grid-area: rank; padding-left: 4px; font: 17px monospace; color: var(--muted); }

.row:nth-child(-n+9) .pos::before { content: "0" / ""; }
.body { grid-area: model; overflow-wrap: anywhere; }
.name { font-size: 19px; line-height: 1.2; letter-spacing: -.02em; font-weight: 500; scroll-margin-top: 65px; }
.model { font-weight: 800; }
.sep, .facts, .by, .on, .note, footer { color: var(--muted); }
.by { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: 5px; font-size: 14px; }
.task { color: var(--ink); font-weight: 600; }
.facts { font-size: 13px; margin-top: 3px; }
.on { grid-area: days; font-size: 17px; }
.run { color: var(--ink); font-weight: 600; }
.long { font-weight: 800; }
.gain { grid-area: score; color: var(--blue); font-size: 24px; font-weight: 800; letter-spacing: -.025em; }

.bar, .bar span { display: block; height: 8px; border-radius: 6px; }
.bar { background: var(--track); margin-top: 6px; }
.bar span { background: var(--blue); }
.bar-note, .note, footer { color: var(--muted); font-size: 13px; margin-top: 20px; }
.bar-note + .note { margin-top: 3px; }
footer { align-items: baseline; flex-wrap: wrap; }
footer a { color: var(--ink); font-weight: 600; }
.foot-links { display: flex; flex-wrap: wrap; gap: 14px; }
@media (forced-colors: active) {
	.bar span { background: CanvasText; forced-color-adjust: none; }
}
@media (max-width: 1000px) {
	.heads, .row { grid-template-columns: 44px minmax(0,1fr) 115px 17%; padding-inline: 10px; }
	.summary { font-size: 16px; gap: 12px; }
}
@media (max-width: 760px) {
	body { padding: 24px 16px; }
	header, .key { display: block; }
	header { font-size: 14px; }
	.when { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0 4px; margin-top: 12px; font-size: 13px; }
	.when-ago { font-size: 13px; margin-right: 5px; }
	.when-ago::before { width: 7px; height: 7px; margin-right: 5px; }
	.key { margin: 20px 0 14px; }
	.summary { gap: 10px; margin-bottom: 12px; font-size: clamp(13px, 4vw, 17px); }
	.heads, .row { margin-inline: -8px; grid-template-columns: 32px minmax(0,1fr) auto; column-gap: 9px; padding-inline: 8px; }
	.heads { grid-template-areas: "rank model score"; font-size: 13px; }
	.heads :nth-child(3) { display: none; }
	.row { grid-template-areas: "rank model score" "rank model days"; align-items: start; row-gap: 6px; grid-template-rows: auto 1fr; }
	.pos { font-size: 14px; padding-top: 2px; }
	.name { display: inline-block; font-size: 17px; padding-block: 5px; margin-block: -5px; }
	.owner { font-size: 14px; }
	.by { gap: 5px 10px; font-size: 13px; }
	.gain, .on { text-align: right; }
	.gain { font-size: 18px; line-height: 1.25; min-width: 56px; }
	.bar, .bar span { height: 5px; }
	.on, .stamp { font-size: 13px; }
	.foot-links a { padding-block: 8px; }
}
@media (max-width: 380px) {
	h1 { font-size: 9vw; }
	.summary { gap: 6px; }
}
`;
