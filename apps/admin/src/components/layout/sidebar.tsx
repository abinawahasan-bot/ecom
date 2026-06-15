import Link from 'next/link';

export function Sidebar({ items }: { readonly items: ReadonlyArray<{ readonly href: string; readonly label: string }> }) {
  return (
    <aside className="w-60 border-r border-border-subtle p-4 hidden md:block">
      <nav aria-label="Admin">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="block px-3 py-2 text-sm rounded-md text-fg-secondary hover:bg-bg-surface hover:text-fg-primary transition-colors"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
