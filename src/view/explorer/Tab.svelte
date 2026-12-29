<script lang="ts">
  import { type ExplorerTab, selectedTab } from "src/view/stores";

  export let tab: ExplorerTab;
</script>

<button
  type="button"
  class="tab-button"
  class:selected={$selectedTab === tab}
  aria-label={tab}
  title={tab}
  on:click={() => selectedTab.set(tab)}
>
  {#if tab == "Notes"}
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
      class="clickable-icon lucide lucide-notebook"
      aria-hidden="true"
      ><path d="M2 6h4" /><path d="M2 10h4" /><path d="M2 14h4" /><path
        d="M2 18h4"
      /><rect width="16" height="20" x="4" y="2" rx="2" /><path d="M16 2v20" /></svg
    >
  {/if}
  {#if tab == "Project"}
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
      class="clickable-icon lucide lucide-book-text"
      aria-hidden="true"
      ><path
        d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"
      /><path d="M8 11h8" /><path d="M8 7h6" /></svg
    >
  {/if}
  {#if tab == "Compile"}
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
      class="clickable-icon lucide lucide-blocks"
      aria-hidden="true"
      ><rect width="7" height="7" x="14" y="3" rx="1" /><path
        d="M10 21V8a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H3"
      /></svg
    >
  {/if}
  <span class="tab-label">{tab}</span>
</button>

<style>
  .tab-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    overflow: hidden;
    background: none;
    border: none;
    border-bottom: none;
    border-radius: var(--tab-radius-active);
    padding: 0 0.7em;
    box-shadow: none;
    margin: 0;
    color: var(--tab-text-color-focused);
    font-size: var(--tab-font-size);
    font-weight: var(--tab-font-weight);
    white-space: nowrap;
    border-right: 1px solid var(--tab-outline-color);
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

  .tab-button:hover {
    color: var(--tab-text-color-focused);
    background-color: var(--background-modifier-hover);
  }

  .tab-button.selected {
    background-color: var(--tab-background-active);
    color: var(--tab-text-color-focused-active);
  }
</style>
