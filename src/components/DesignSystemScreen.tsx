import { Sparkles, Barcode, CheckCircle2 } from "lucide-react";

export default function DesignSystemScreen() {
  const colorTokens = [
    { name: "Primary Gold", hex: "#D4AF37", bg: "bg-[#D4AF37]", text: "text-neutral-950", border: "border-transparent", desc: "Main brand color representing luxury fancy items" },
    { name: "Gold Dark", hex: "#B8960C", bg: "bg-[#B8960C]", text: "text-white", border: "border-transparent", desc: "Used for text labels and dark outlines on light surfaces" },
    { name: "Charcoal Black", hex: "#0A0A0A", bg: "bg-[#0A0A0A]", text: "text-[#FAFAFA]", border: "border-neutral-800", desc: "Master container canvas and receipts" },
    { name: "Luxury Surface", hex: "#FFFFFF", bg: "bg-[#FFFFFF]", text: "text-neutral-800", border: "border-neutral-200", desc: "Baskets, filters, tables card layers" },
    { name: "Canvas Ambient", hex: "#FAFAFA", bg: "bg-[#FAFAFA]", text: "text-neutral-800", border: "border-neutral-200", desc: "Layout outer backgrounds" },
    { name: "Success Emerald", hex: "#10B981", bg: "bg-emerald-500", text: "text-white", border: "border-transparent", desc: "Paid invoices & synced clouds" },
    { name: "Alert Orange", hex: "#F59E0B", bg: "bg-amber-500", text: "text-neutral-950", border: "border-transparent", desc: "Low Stock Alert thresholds" },
    { name: "Destructive Red", hex: "#EF4444", bg: "bg-red-500", text: "text-white", border: "border-transparent", desc: "Out of Stock warnings & cancellations" }
  ];

  return (
    <div className="space-y-6 font-sans pb-20 select-none">
      
      {/* Introduction banner */}
      <div className="bg-[#0A0A0A] text-white p-6 rounded-3xl border border-neutral-800 relative overflow-hidden">
        <div className="absolute top-[-30px] right-[-30px] w-36 h-36 rounded-full bg-gold/10 blur-xl pointer-events-none" />
        <h2 className="font-serif text-2xl font-bold tracking-tight">
          System <span className="text-gold">Design System</span>
        </h2>
        <p className="text-xs text-neutral-400 mt-1 max-w-sm">
          A collection of visual primitives, color variables, typography scales, buttons, and custom inputs that give Sri Lakshmi Sairam POS its premium experience.
        </p>
      </div>

      {/* Colors Grid */}
      <div className="bg-white border border-neutral-100 p-5 rounded-2xl shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
          🎨 Theme Swatch Tokens
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {colorTokens.map((token, idx) => (
            <div key={idx} className="border border-neutral-100 rounded-xl p-3 flex items-center space-x-3 bg-white hover:shadow-sm transition-all">
              <div className={`w-10 h-10 rounded-lg ${token.bg} ${token.border} border flex items-center justify-center font-bold`} />
              <div>
                <p className="text-xs font-bold text-neutral-800">{token.name}</p>
                <p className="text-[10px] font-mono text-neutral-400 font-medium">{token.hex}</p>
                <p className="text-[8px] text-neutral-400 mt-0.5 line-clamp-1">{token.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Typography examples */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Playfair Typography serif styles */}
        <div className="bg-white border border-neutral-100 p-5 rounded-2xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
            🔤 Display: Playfair Display
          </h3>
          <div className="space-y-3 pt-1">
            <div>
              <span className="text-[8px] text-neutral-400 font-mono">Header display / Luxury italic</span>
              <p className="font-serif text-2xl font-medium text-charcoal italic leading-none pl-1">
                Luxury Swarovski Bangles
              </p>
            </div>
            <div>
              <span className="text-[8px] text-neutral-400 font-mono">Large invoice header bold</span>
              <p className="font-serif text-2xl font-bold text-charcoal leading-none pl-1">
                Sri Lakshmi Sairam Fancy
              </p>
            </div>
          </div>
        </div>

        {/* JetBrains Mono bar structures */}
        <div className="bg-white border border-neutral-100 p-5 rounded-2xl shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
            📟 Barcodes & Ledger numbers: Mono Family
          </h3>
          <div className="space-y-3.5 pt-1">
            <div>
              <span className="text-[8px] text-neutral-400 font-mono">Unique bar numbering</span>
              <p className="font-mono text-sm font-bold text-charcoal tracking-widest pl-1">
                SLSF000008 • ₹3,966
              </p>
            </div>
            <div className="flex items-center space-x-1 pl-1">
              <Barcode size={21} className="text-gold-dark" />
              <span className="font-mono text-xs text-neutral-500 font-semibold tracking-wide">
                LASER ENGRAVED LABELS
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Inputs mockup visual elements */}
      <div className="bg-white border border-neutral-100 p-5 rounded-2xl shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-mono">
          🔘 Interactivity Primitives
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          
          {/* Input styles */}
          <div className="space-y-3">
            <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Forms Input States</span>
            <div className="space-y-2">
              <input 
                type="text" 
                placeholder="Standard empty input field" 
                disabled 
                className="w-full bg-[#FAFAFA] border border-neutral-200 text-xs rounded-xl p-3 focus:outline-none" 
              />
              <div className="relative">
                <input 
                  type="text" 
                  value="Golden Selected Focus outline" 
                  readOnly 
                  className="w-full bg-[#FAFAFA] border border-gold text-xs rounded-xl p-3 focus:outline-none" 
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gold"><Sparkles size={11} /></span>
              </div>
            </div>
          </div>

          {/* Interactive Badges */}
          <div className="space-y-3">
            <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Ledger Status Tags</span>
            <div className="flex flex-wrap gap-2.5">
              <span className="text-[9px] font-mono bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold px-2 py-1 rounded-md uppercase">
                ✓ PAID
              </span>
              <span className="text-[9px] font-mono bg-amber-100 text-amber-700 border border-amber-200 font-bold px-2 py-1 rounded-md uppercase animate-pulse">
                ⏳ LOW INVENTORY
              </span>
              <span className="text-[9px] font-mono bg-red-100 text-red-600 border border-red-200 font-bold px-2 py-1 rounded-md uppercase">
                ✕ OUT OF STOCK
              </span>
              <span className="text-[9px] font-mono bg-neutral-900 text-white border border-neutral-800 font-bold px-2 py-1 rounded-md uppercase flex items-center gap-1">
                <span>UPI PORTAL</span>
              </span>
            </div>
          </div>

          {/* Buttons showcase */}
          <div className="space-y-3">
            <span className="block text-[10px] text-neutral-400 uppercase font-mono font-bold">Button Layouts</span>
            <div className="space-y-2">
              <button className="w-full py-2.5 bg-gold text-[#0A0A0A] font-bold text-xs rounded-xl border border-transparent shadow-sm hover:bg-gold-dark transition-all">
                Primary Gold Action
              </button>
              <button className="w-full py-2.5 bg-[#0A0A0A] text-white font-bold text-xs rounded-xl hover:bg-neutral-900 transition-all">
                Secondary Dark Action
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
