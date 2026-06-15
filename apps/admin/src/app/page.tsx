export default function AdminDashboardPage(): React.ReactElement {
  return (
    <div>
      <h1 className="text-2xl font-display tracking-tight">Dashboard</h1>
      <p className="text-fg-secondary mt-2">Real-time overview of your store.</p>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Today\'s revenue', value: '—' },
          { label: 'Orders', value: '—' },
          { label: 'Conversion', value: '—' },
          { label: 'AOV', value: '—' },
        ].map((s) => (
          <div key={s.label} className="admin-card p-5">
            <p className="text-xs text-fg-tertiary uppercase tracking-wide">{s.label}</p>
            <p className="mt-2 text-2xl font-display">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid lg:grid-cols-3 gap-6">
        <section className="admin-card p-6 lg:col-span-2">
          <h2 className="text-base font-medium">Recent orders</h2>
          <p className="text-sm text-fg-tertiary mt-1">
            Connect the API to see live orders as they come in.
          </p>
          <div className="mt-6 flex items-center justify-center h-40 text-sm text-fg-tertiary border border-dashed border-border-default rounded-md">
            Phase 6 will wire this to the OMS module.
          </div>
        </section>
        <section className="admin-card p-6">
          <h2 className="text-base font-medium">Low stock</h2>
          <p className="text-sm text-fg-tertiary mt-1">
            Variants approaching safety stock.
          </p>
          <div className="mt-6 flex items-center justify-center h-40 text-sm text-fg-tertiary border border-dashed border-border-default rounded-md">
            Phase 7 will populate this.
          </div>
        </section>
      </div>
    </div>
  );
}
