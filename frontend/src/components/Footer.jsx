// Pied de page (repris des maquettes Figma)
export function Footer() {
  return (
    <footer className="bg-[#111827] border-t border-[#374151] mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-center gap-4 text-sm text-[#9CA3AF]">
          <span>© 2025 CinéTick</span>
          <span>|</span>
          <a href="#" className="hover:text-[#F5A623] transition-colors">
            Mentions légales
          </a>
          <span>|</span>
          <a href="#" className="hover:text-[#F5A623] transition-colors">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
