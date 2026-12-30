<script lang="ts">
	import { fmtF, gain } from '#lib/eq/dsp.js';
	import { session } from '#lib/eq/session.svelte.js';
	import { SLIDER_GROUPS } from '#lib/eq/shared.js';
	import { cn } from '#lib/utils.js';

	/** Slider values as big numbers, one tile per band; with `prev`, changes are highlighted. */
	let { bands, values, prev }: { bands: number[]; values: number[]; prev?: number[] | null } = $props();

	/** set when three sliders share a band */
	const sliders = $derived(session.shared ? SLIDER_GROUPS : null);
</script>

{#if sliders}
	<p class="text-sm/relaxed">Set all three sliders of a group to the same value. They share one band.</p>
{/if}
<ol class={cn('grid gap-1.5', sliders ? 'grid-cols-3 sm:grid-cols-4' : 'grid-cols-4 sm:grid-cols-6')}>
	{#each bands as fc, i (fc)}
		{@const v = values[i] ?? 0}
		{@const p = prev?.[i]}
		{@const changed = p != null && p !== v}
		<li
			class={cn(
				'ring-foreground/10 bg-card grid justify-items-center gap-0.5 px-1 py-2 ring-1',
				changed && 'ring-primary bg-primary/10 ring-2'
			)}
		>
			<span class="text-muted-foreground font-mono text-[11px] tracking-tighter whitespace-nowrap">{sliders ? sliders[i].join(', ') : fmtF(fc)}</span>
			<span class="text-3xl font-semibold tracking-tight tabular-nums">{gain(v)}</span>
			{#if changed}
				<span class="text-primary font-mono text-[11px] tabular-nums">{gain(p)} → {gain(v)}</span>
			{:else if prev}
				<span class="text-muted-foreground text-[11px]">same</span>
			{/if}
		</li>
	{/each}
</ol>
