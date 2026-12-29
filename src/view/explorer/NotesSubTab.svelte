<script lang="ts">
  import { noteGroupDisplayName } from "src/model/note-groups";
  import { selectedDraft } from "src/model/stores";
  import { type NotesTab, selectedNotesTab } from "src/view/stores";

  export let tab: NotesTab;

  $: label =
    $selectedDraft && $selectedDraft.format === "scenes"
      ? noteGroupDisplayName($selectedDraft, tab)
      : tab;
</script>

<button
  type="button"
  class="sub-tab-button"
  class:selected={$selectedNotesTab === tab}
  aria-label={label}
  title={label}
  on:click={() => selectedNotesTab.set(tab)}
>
  {#if tab == "scenes"}
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="clickable-icon lucide lucide-gallery-horizontal-end"
      aria-hidden="true"
      ><path d="M2 7v10" /><path d="M6 5v14" /><rect
        width="12"
        height="18"
        x="10"
        y="3"
        rx="2"
      /></svg
    >
  {/if}
  {#if tab == "plots"}
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="clickable-icon lucide lucide-git-branch"
      aria-hidden="true"
      ><line x1="6" x2="6" y1="3" y2="15" /><circle cx="18" cy="6" r="3" /><circle
        cx="6"
        cy="18"
        r="3"
      /><path d="M18 9a9 9 0 0 1-9 9" /></svg
    >
  {/if}
  {#if tab == "characters"}
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      class="clickable-icon lucide lucide-users"
      aria-hidden="true"
      ><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle
        cx="9"
        cy="7"
        r="4"
      /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path
        d="M16 3.13a4 4 0 0 1 0 7.75"
      /></svg
    >
  {/if}
  <span class="tab-label">{label}</span>
</button>

<style>
  .sub-tab-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    overflow: hidden;
    background: none;
    border: none;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    padding: 0 0.8em 0.3em;
    box-shadow: none;
    margin: 0 0.4em 0 0;
    color: var(--tab-text-color-focused);
    font-size: var(--tab-font-size);
    font-weight: var(--tab-font-weight);
    white-space: nowrap;
  }

  .tab-label {
    flex: 0 0 auto;
    padding-left: 0.3em;
    white-space: nowrap;
  }

  /* Compact mode keeps the label out of flow so fitTabs can still measure it
     while the button renders as icon-only. */
  :global([data-longform-tabs-compact]) .tab-label {
    position: absolute;
    top: 0;
    left: 0;
    visibility: hidden;
    pointer-events: none;
  }

  .sub-tab-button:hover {
    color: var(--tab-text-color-focused);
    background-color: var(--background-modifier-hover);
  }

  .sub-tab-button.selected {
    color: var(--tab-text-color-focused-active);
    border-bottom-color: var(--interactive-accent);
  }
</style>
