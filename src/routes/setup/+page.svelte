<script lang="ts">
	import * as Select from '#lib/components/ui/select/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import Screen, { BIG } from '#lib/components/eq/screen.svelte';
	import Field from '#lib/components/eq/field.svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { bandsOf, session } from '#lib/eq/session.svelte.js';
	import { PRESETS, fmtF, type EarUse, type PresetKey } from '#lib/eq/dsp.js';

	import CheckIcon from 'phosphor-svelte/lib/Check';
	import { SLIDER_GROUPS, isShared } from '#lib/eq/shared.js';
	import { cn } from '#lib/utils.js';

	const EAR_USE: Record<EarUse, string> = {
		bass: 'Use for bass below 100 Hz',
		all: 'Use for all bands',
		off: 'Ignore'
	};

	// edit a draft, write it to the session on save
	let car = $state(session.car);
	let bandsText = $state(session.bandsText);
	let shared = $state(session.shared);
	let range = $state(session.range);
	let step = $state(String(session.step));
	let earUse = $state(session.earUse);
	let preset = $state(session.preset);
	let confirmReset = $state(false);

	const bands = $derived(bandsOf(bandsText, shared));
	const bandsError = $derived(bands.length < 3 ? 'Enter at least 3 band frequencies, separated by commas.' : '');
	const rangeError = $derived(!(range >= 1 && range <= 24) ? 'Use a number from 1 to 24.' : '');
	const valid = $derived(!bandsError && !rangeError);

	function save() {
		const first = !session.setupDone;
		session.saveSetup({ car, bandsText, shared, range: Math.round(range), step: +step, earUse, preset });
		goto(resolve(first ? '/prepare' : '/'));
	}
</script>

<Screen
	title="Setup"
	eyebrow={session.setupDone ? 'Your head unit' : 'First run'}
	back={session.setupDone ? { href: resolve('/'), label: 'Back to tuning' } : undefined}
>
	<p class="text-muted-foreground text-sm/relaxed">
		Describe the EQ on your head unit once. You can change this later with the gear icon.
	</p>

	<Field label="Car" for="car">
		<Input id="car" bind:value={car} placeholder="Golf 7 stock speakers" class="h-11 text-base md:text-sm" autocomplete="off" />
	</Field>

	{#if !shared}
		<Field label="Band frequencies in Hz" for="bands">
			<Textarea
				id="bands"
				bind:value={bandsText}
				rows={2}
				class="min-h-0 resize-none font-mono text-base md:text-sm"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				aria-invalid={!!bandsError}
				aria-describedby="bands-help"
			/>
			<p id="bands-help" class={bandsError ? 'text-destructive text-xs' : 'text-muted-foreground font-mono text-xs'}>
				{#if bandsError}
					{bandsError} Copy them from your EQ screen, e.g. 63, 250, 1k, 2.5k.
				{:else}
					{bands.length} bands: {bands.map(fmtF).join(' · ')}
				{/if}
			</p>
		</Field>
	{/if}

	<div class="grid gap-3">
		<button
			type="button"
			role="checkbox"
			aria-checked={shared}
			class="ring-foreground/10 bg-card hover:bg-accent focus-visible:ring-ring flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left text-sm ring-1 transition-colors outline-none focus-visible:ring-2"
			onclick={() => (shared = !shared)}
		>
			<span class={cn('grid size-6 shrink-0 place-items-center border', shared ? 'bg-primary border-primary text-primary-foreground' : 'border-input')}>
				{#if shared}<CheckIcon weight="bold" class="size-4" />{/if}
			</span>
			<span class="font-medium">My radio shows 48 sliders but has 16 bands</span>
		</button>
		{#if !shared && isShared(bandsOf(bandsText))}
			<p class="border-primary border-l-2 pl-3 text-sm/relaxed">
				These 48 frequencies also appear on radios that have only 16 bands. Do the check below before you start.
			</p>
		{/if}
		<p class="text-muted-foreground text-xs/relaxed">
			Some cheap Android car radios, such as the Junsun V1 Plus, show 48 sliders while the sound chip has 16 bands. Three
			neighbours then set the same band, and the last one you move wins. With this on, the page tunes the 16 bands and
			shows which three sliders to set together. Leave it off for any other radio.
		</p>
		<details class="text-sm/relaxed">
			<summary class="cursor-pointer py-3 font-medium">How to check your radio</summary>
			<ol class="text-muted-foreground grid list-decimal gap-1 pl-5">
				<li>Set every slider to 0 and play a 400 Hz tone at a low volume.</li>
				<li>Pull 300 Hz all the way down. The tone gets quieter.</li>
				<li>Move 450 Hz one step up and back to 0. Leave 300 Hz down.</li>
				<li>If the tone is loud again, turn this on. If it stays quiet, leave it off.</li>
			</ol>
		</details>
		{#if shared}
			<p class="text-muted-foreground font-mono text-xs/relaxed">
				Sliders per band: {SLIDER_GROUPS.map((g) => g.join(', ')).join(' · ')}
			</p>
		{/if}
		{#if session.setupDone && shared !== session.shared}
			<p class="text-sm/relaxed">Saving keeps your history but clears the current measurement, so measure again after this.</p>
		{/if}
	</div>

	<div class="flex flex-wrap items-end gap-4">
		<Field label="Max ± per slider" for="range">
			<Input id="range" type="number" min={1} max={24} bind:value={range} class="h-11 w-24 font-mono text-base md:text-sm" inputmode="numeric" aria-invalid={!!rangeError} />
		</Field>
		<Field label="Step">
			<ToggleGroup.Root type="single" variant="outline" value={step} onValueChange={(v) => v && (step = v)}>
				{#each ['0.5', '1', '2'] as s (s)}
					<ToggleGroup.Item value={s} class="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground h-11 min-w-12 px-4 text-sm">
						{s}
					</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
		</Field>
	</div>

	<Field label="Target sound">
		<Select.Root type="single" value={preset} onValueChange={(v) => (preset = v as PresetKey)}>
			<Select.Trigger class="w-full text-sm data-[size=default]:h-11">{PRESETS[preset].label}</Select.Trigger>
			<Select.Content>
				{#each Object.entries(PRESETS) as [key, p] (key)}
					<Select.Item value={key} label={p.label} class="py-3 text-sm">
						{p.label} <span class="text-muted-foreground">{p.hint}</span>
					</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		<p class="text-muted-foreground text-xs">You can change it on the Results screen at any time.</p>
	</Field>

	<Field label="Ear tuning results">
		<Select.Root type="single" value={earUse} onValueChange={(v) => (earUse = v as EarUse)}>
			<Select.Trigger class="w-full text-sm data-[size=default]:h-11">{EAR_USE[earUse]}</Select.Trigger>
			<Select.Content>
				{#each Object.entries(EAR_USE) as [value, label] (value)}
					<Select.Item {value} {label} class="py-3 text-sm" />
				{/each}
			</Select.Content>
		</Select.Root>
	</Field>

	{#if rangeError}<p class="text-destructive -mt-3 text-xs">Max ± per slider: {rangeError}</p>{/if}

	{#if session.setupDone}
		<div class="grid gap-2 border-t pt-5">
			<p class="text-muted-foreground text-xs">Start over forgets all iterations and sets every slider back to 0.</p>
			<Button
				variant="destructive"
				class="h-11 w-fit"
				onclick={() => {
					if (!confirmReset) return void (confirmReset = true);
					session.startOver();
					confirmReset = false;
					goto(resolve('/prepare'));
				}}
			>
				{confirmReset ? 'Tap again to start over' : 'Start over'}
			</Button>
		</div>
	{/if}

	{#snippet actions()}
		<Button class={BIG} disabled={!valid} onclick={save}>Save</Button>
	{/snippet}
</Screen>
