export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="max-w-4xl mx-auto px-4 py-6 text-center text-sm text-text-secondary">
        <p>
          &lt;/&gt; Built with React + Hono · {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  )
}
