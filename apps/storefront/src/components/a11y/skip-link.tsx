export function SkipLink(): React.ReactElement {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-tooltip focus:rounded-md focus:bg-fg-primary focus:px-4 focus:py-2 focus:text-bg-canvas"
    >
      Skip to main content
    </a>
  );
}
