export default function Footer() {
  return (
    <footer className="w-full border-t border-beige-200 bg-beige-50 mt-auto">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-sm text-warm-500">&copy; 2026 BG Remover. All rights reserved.</p>
        <div className="flex gap-6 text-sm text-warm-500">
          <span>Privacy First</span>
          <span>Secure Payments</span>
          <span>Browser-Based</span>
        </div>
      </div>
    </footer>
  );
}