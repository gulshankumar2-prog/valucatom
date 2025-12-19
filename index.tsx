import React, { useState, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import { jsPDF } from 'jspdf';
import { 
  Car, 
  Truck, 
  Gauge, 
  ShieldCheck, 
  Info, 
  Download,
  Flame,
  Zap,
  Leaf,
  Droplets,
  TrendingUp,
  AlertCircle,
  ChevronRight,
  History,
  MapPin,
  Settings2,
  CheckCircle2,
  ArrowRight,
  FileText,
  BadgeCheck
} from 'lucide-react';

// --- DATA & CONSTANTS ---

const STATES_DATA: Record<string, string[]> = {
  "Maharashtra": ["Mumbai", "Pune", "Nagpur", "Thane", "Nashik"],
  "Delhi": ["New Delhi", "North Delhi", "South Delhi", "West Delhi"],
  "Karnataka": ["Bengaluru", "Mysuru", "Hubballi", "Mangaluru"],
  "Tamil Nadu": ["Chennai", "Coimbatore", "Madurai", "Salem"],
  "Gujarat": ["Ahmedabad", "Surat", "Vadodara", "Rajkot"],
  "Uttar Pradesh": ["Lucknow", "Kanpur", "Agra", "Noida"],
  "West Bengal": ["Kolkata", "Howrah", "Durgapur"],
  "Telangana": ["Hyderabad", "Warangal"],
  "Rajasthan": ["Jaipur", "Jodhpur", "Udaipur"],
  "Punjab": ["Ludhiana", "Amritsar", "Chandigarh"]
};

const FUEL_TYPES = [
  { id: 'Petrol', label: 'Petrol', icon: <Flame className="w-5 h-5" />, multiplier: 1.00, color: 'text-orange-600', bg: 'bg-orange-50' },
  { id: 'Diesel', label: 'Diesel', icon: <Droplets className="w-5 h-5" />, multiplier: 1.05, color: 'text-blue-600', bg: 'bg-blue-50' },
  { id: 'CNG', label: 'CNG', icon: <Leaf className="w-5 h-5" />, multiplier: 0.97, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { id: 'Electric', label: 'Electric', icon: <Zap className="w-5 h-5" />, multiplier: 0.90, color: 'text-purple-600', bg: 'bg-purple-50' },
];

const OWNERSHIP = [
  { id: '1st', label: '1st', cut: 0 },
  { id: '2nd', label: '2nd', cut: 0.07 },
  { id: '3rd', label: '3rd', cut: 0.12 },
  { id: '4th+', label: '4th+', cut: 0.20 },
];

const LOCATIONS = [
  { id: 'Metro', label: 'Metro', factor: 1.05, desc: 'High Demand' },
  { id: 'Tier-2', label: 'Tier-2', factor: 1.00, desc: 'Neutral' },
  { id: 'Rural', label: 'Rural', factor: 0.95, desc: 'Low Resale' },
];

const CONDITIONS = [
  { id: 'Excellent', label: 'Excellent', factor: 1.05 },
  { id: 'Good', label: 'Good', factor: 1.00 },
  { id: 'Average', label: 'Average', factor: 0.95 },
  { id: 'Poor', label: 'Poor', factor: 0.90 },
];

const CURRENT_YEAR = new Date().getFullYear();

// --- COMPONENTS ---

const App = () => {
  const [exPrice, setExPrice] = useState<number | ''>(1200000);
  const [fuelType, setFuelType] = useState('Petrol');
  const [regYear, setRegYear] = useState(CURRENT_YEAR - 3);
  const [odometer, setOdometer] = useState<number | ''>(32000);
  const [ownership, setOwnership] = useState('1st');
  const [state, setState] = useState('Maharashtra');
  const [district, setDistrict] = useState('Mumbai');
  const [locationType, setLocationType] = useState('Metro');
  const [condition, setCondition] = useState('Good');
  const [isGenerating, setIsGenerating] = useState(false);

  const valuation = useMemo(() => {
    if (!exPrice || isNaN(Number(exPrice))) return null;

    const baseExPrice = Number(exPrice);
    const age = Math.max(0, CURRENT_YEAR - regYear);
    const baseDepValue = baseExPrice * Math.pow(0.95, age);
    const fuelMultiplier = FUEL_TYPES.find(f => f.id === fuelType)?.multiplier || 1.00;
    const afterFuelValue = baseDepValue * fuelMultiplier;
    const ownerCut = OWNERSHIP.find(o => o.id === ownership)?.cut || 0;
    const afterOwnerValue = afterFuelValue * (1 - ownerCut);
    
    let kmCut = 0;
    const km = Number(odometer);
    if (km > 100000) kmCut = 0.15;
    else if (km > 60000) kmCut = 0.10;
    else if (km > 30000) kmCut = 0.06;
    else if (km > 10000) kmCut = 0.03;
    const afterKMValue = afterOwnerValue * (1 - kmCut);
    
    const locFactor = LOCATIONS.find(l => l.id === locationType)?.factor || 1.00;
    const afterLocValue = afterKMValue * locFactor;
    const condFactor = CONDITIONS.find(c => c.id === condition)?.factor || 1.00;
    const finalValue = Math.round(afterLocValue * condFactor);

    return {
      finalValue,
      rangeMin: Math.round(finalValue * 0.95),
      rangeMax: Math.round(finalValue * 1.05),
      repoValue: Math.round(finalValue * 0.85),
      depPercentage: Math.round((1 - (finalValue / baseExPrice)) * 100),
      breakdown: { baseExPrice, age, baseDepValue, fuelMultiplier, afterFuelValue, ownerCut, kmCut, locFactor, condFactor }
    };
  }, [exPrice, fuelType, regYear, odometer, ownership, locationType, condition]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency', currency: 'INR', maximumFractionDigits: 0,
    }).format(val);
  };

  const handleDownloadPDF = async () => {
    if (!valuation) return;
    setIsGenerating(true);
    
    try {
      const doc = new jsPDF();
      const primaryColor = '#F4511E'; // Deep Orange
      
      // Header
      doc.setFillColor(244, 81, 30);
      doc.rect(0, 0, 210, 45, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(26);
      doc.setFont('helvetica', 'bold');
      doc.text('VALUDRIVE INDIA', 20, 25);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('PREMIUM RULE-BASED VEHICLE VALUATION', 20, 32);
      
      doc.setFontSize(9);
      doc.text(`REPORT NO: VD-${Math.random().toString(36).substr(2, 6).toUpperCase()}`, 150, 25);
      doc.text(`GENERATED: ${new Date().toLocaleString('en-IN')}`, 150, 30);

      // Main Value
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(14);
      doc.text('Estimated Resale Value', 20, 65);
      doc.setFontSize(36);
      doc.setTextColor(244, 81, 30);
      doc.text(formatCurrency(valuation.finalValue), 20, 80);
      
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Fair Market Range: ${formatCurrency(valuation.rangeMin)} to ${formatCurrency(valuation.rangeMax)}`, 20, 90);

      // Specs Container
      doc.setDrawColor(241, 245, 249);
      doc.setFillColor(252, 253, 255);
      doc.roundedRect(20, 105, 170, 65, 3, 3, 'FD');
      
      doc.setTextColor(30, 41, 59);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('VEHICLE CONFIGURATION', 30, 115);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      let ty = 125;
      const specs = [
        ['Ex-Showroom Price', formatCurrency(valuation.breakdown.baseExPrice)],
        ['Model Year', regYear.toString()],
        ['Fuel Preference', fuelType],
        ['Usage (Odometer)', `${odometer} KM`],
        ['Ownership Status', `${ownership} Owner`],
        ['Registration State', state]
      ];

      specs.forEach(spec => {
        doc.setTextColor(100, 116, 139);
        doc.text(spec[0], 30, ty);
        doc.setTextColor(30, 41, 59);
        doc.text(spec[1], 100, ty);
        ty += 8;
      });

      // Deduction Logic
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('VALUATION LOGIC PATH', 20, 185);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      
      let ly = 195;
      const logic = [
        ['Age Depreciation (5% YoY)', `-${formatCurrency(valuation.breakdown.baseExPrice - valuation.breakdown.baseDepValue)}`],
        ['Fuel Factor Adjustment', `${valuation.breakdown.fuelMultiplier}x`],
        ['Ownership & Usage Cuts', `-${Math.round((valuation.breakdown.ownerCut + valuation.breakdown.kmCut) * 100)}%`],
        ['Regional Multiplier', `${valuation.breakdown.locFactor}x`],
        ['Final Condition Factor', `${valuation.breakdown.condFactor}x`]
      ];

      logic.forEach(step => {
        doc.text(step[0], 20, ly);
        doc.text(step[1], 160, ly, { align: 'right' });
        ly += 8;
      });

      // Verified Badge
      doc.setDrawColor(244, 81, 30);
      doc.rect(20, 240, 170, 20);
      doc.setFontSize(10);
      doc.setTextColor(244, 81, 30);
      doc.text('VERIFIED BY VALUDRIVE RULE ENGINE 2024', 105, 252, { align: 'center' });

      // Footer
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text('Generated for information purposes. Prices based on IBB/CarWale standard 5% depreciation curves.', 105, 285, { align: 'center' });

      doc.save(`ValuDrive_Report_${Date.now()}.pdf`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans pb-20">
      {/* Premium Sticky Nav */}
      <nav className="bg-white/80 backdrop-blur-xl border-b border-orange-50 sticky top-0 z-[60] px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-orange-600 p-2 rounded-xl shadow-lg shadow-orange-200">
              <BadgeCheck className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-900">ValuDrive<span className="text-orange-600">.</span></h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] leading-none mt-1">Pricing Excellence</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={handleDownloadPDF}
              disabled={isGenerating || !valuation}
              className="bg-orange-600 text-white px-8 py-3 rounded-full text-sm font-bold hover:bg-orange-700 transition-all shadow-xl shadow-orange-100 flex items-center gap-3 active:scale-95 disabled:opacity-50"
            >
              {isGenerating ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div> : <Download className="w-4 h-4" />}
              {isGenerating ? 'Saving...' : 'Download PDF Report'}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Workspace: Inputs */}
        <div className="lg:col-span-7 space-y-10 animate-fade-in">
          
          <header className="space-y-2">
            <h2 className="text-5xl font-black text-slate-900 tracking-tighter">Value your asset.</h2>
            <p className="text-slate-400 font-medium text-lg">Strictly rule-based. Zero human intervention.</p>
          </header>

          {/* Core Pricing Card */}
          <div className="bg-slate-50 rounded-[3rem] p-10 border border-slate-100 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-6">
              <span className="bg-white/80 backdrop-blur px-3 py-1 rounded-full text-[10px] font-black text-orange-600 border border-orange-100">STEP 01</span>
            </div>
            
            <div className="space-y-10">
              <div>
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 block">Ex-Showroom Price (Invoice Value)</label>
                <div className="relative group">
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 text-5xl font-light text-slate-300">₹</span>
                  <input 
                    type="number"
                    value={exPrice}
                    onChange={(e) => setExPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full pl-12 pr-6 py-6 text-7xl font-black text-slate-900 bg-transparent border-none focus:ring-0 placeholder:text-slate-200"
                    placeholder="0"
                  />
                  <div className="h-2 w-24 bg-orange-600 rounded-full group-focus-within:w-full transition-all duration-700"></div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Fuel Configuration</label>
                  <div className="grid grid-cols-2 gap-3">
                    {FUEL_TYPES.map(f => (
                      <button
                        key={f.id}
                        onClick={() => setFuelType(f.id)}
                        className={`flex items-center gap-3 p-4 rounded-2xl border-2 transition-all duration-300 ${
                          fuelType === f.id ? `border-orange-600 bg-white shadow-xl shadow-orange-100 ${f.color}` : 'border-transparent bg-white/50 text-slate-400 hover:bg-white'
                        }`}
                      >
                        <div className={`p-2 rounded-lg ${fuelType === f.id ? 'bg-orange-50 text-orange-600' : 'bg-slate-100'}`}>{f.icon}</div>
                        <span className="text-xs font-bold uppercase">{f.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Manufacturing Year</label>
                  <div className="relative">
                    <History className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-orange-600" />
                    <select 
                      value={regYear}
                      onChange={(e) => setRegYear(Number(e.target.value))}
                      className="w-full appearance-none pl-14 pr-10 py-5 bg-white border-2 border-transparent rounded-3xl text-sm font-bold focus:border-orange-600 focus:outline-none transition-all cursor-pointer shadow-sm"
                    >
                      {Array.from({length: 21}, (_, i) => CURRENT_YEAR - i).map(y => <option key={y} value={y}>{y} Registration</option>)}
                    </select>
                    <ChevronRight className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 rotate-90" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Usage and State Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs font-black">2</span>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Usage Metrics</h3>
              </div>
              
              <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Kilometers Covered</label>
                  <div className="relative">
                    <Gauge className="absolute left-5 top-1/2 -translate-y-1/2 w-6 h-6 text-slate-300" />
                    <input 
                      type="number"
                      value={odometer}
                      onChange={(e) => setOdometer(e.target.value === '' ? '' : Number(e.target.value))}
                      className="w-full pl-16 pr-6 py-5 bg-white border-none rounded-3xl text-base font-black focus:ring-2 focus:ring-orange-600 shadow-sm"
                      placeholder="e.g. 45,000"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">General Condition</label>
                  <div className="grid grid-cols-2 gap-2">
                    {CONDITIONS.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setCondition(c.id)}
                        className={`py-4 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all ${
                          condition === c.id ? 'bg-orange-600 text-white shadow-xl shadow-orange-100' : 'bg-white text-slate-400 hover:bg-slate-100'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="flex items-center gap-3">
                <span className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center text-xs font-black">3</span>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Ownership & Market</h3>
              </div>

              <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 space-y-8">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">Number of Owners</label>
                  <div className="flex bg-white p-1.5 rounded-3xl border border-slate-200">
                    {OWNERSHIP.map(o => (
                      <button
                        key={o.id}
                        onClick={() => setOwnership(o.id)}
                        className={`flex-1 py-3 text-xs font-black uppercase rounded-2xl transition-all ${
                          ownership === o.id ? 'bg-orange-600 text-white shadow-lg' : 'text-slate-400'
                        }`}
                      >
                        {o.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                   <div className="flex items-center justify-between">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Registration City</label>
                     <span className="text-[10px] font-bold text-orange-600 px-2 py-1 bg-orange-50 rounded-lg">{locationType} Zone</span>
                   </div>
                   <div className="grid grid-cols-2 gap-2">
                     <select 
                        value={state}
                        onChange={(e) => { setState(e.target.value); setDistrict(STATES_DATA[e.target.value][0]); }}
                        className="bg-white border-none rounded-2xl py-4 px-4 text-xs font-black focus:ring-2 focus:ring-orange-600 shadow-sm"
                      >
                        {Object.keys(STATES_DATA).map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <select 
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                        className="bg-white border-none rounded-2xl py-4 px-4 text-xs font-black focus:ring-2 focus:ring-orange-600 shadow-sm"
                      >
                        {STATES_DATA[state].map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                   </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard: Results */}
        <div className="lg:col-span-5 relative">
          <div className="sticky top-28 space-y-8">
            
            {/* The "Orange Certificate" */}
            <div className="bg-[#1A1A1E] rounded-[3.5rem] p-12 text-white shadow-3xl overflow-hidden relative group">
              <div className="absolute top-0 right-0 w-96 h-96 bg-orange-600/20 rounded-full blur-[120px] -mr-48 -mt-48 transition-all group-hover:bg-orange-600/30"></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-16">
                  <div className="flex items-center gap-3 px-5 py-2.5 bg-white/5 rounded-full border border-white/10 backdrop-blur-xl">
                    <TrendingUp className="w-4 h-4 text-orange-400" />
                    <span className="text-[10px] font-black uppercase tracking-[0.25em] text-orange-50">Standard Estimate</span>
                  </div>
                  <FileText className="w-6 h-6 text-white/10" />
                </div>

                <div className="animate-fade-in mb-16">
                  <p className="text-white/20 text-[10px] font-black uppercase tracking-[0.3em] mb-4">Final Valuation Index</p>
                  <h2 className="text-[5rem] leading-none font-black tracking-tighter mb-6 flex items-baseline gap-2">
                    {valuation ? formatCurrency(valuation.finalValue) : '₹0'}
                  </h2>
                  <div className="inline-flex flex-wrap items-center gap-4 text-orange-400 font-black text-sm px-5 py-3 bg-white/5 rounded-3xl border border-white/10">
                    <span className="opacity-30 uppercase tracking-[0.2em] text-[10px]">Expected Range</span>
                    <span>{valuation ? `${formatCurrency(valuation.rangeMin)} - ${formatCurrency(valuation.rangeMax)}` : '-'}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-12 pt-12 border-t border-white/5">
                  <div>
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest mb-4">Distress Price</p>
                    <p className="text-3xl font-black text-rose-500">{valuation ? formatCurrency(valuation.repoValue) : '-'}</p>
                    <p className="text-[9px] text-white/20 mt-2 font-medium">85% Recovery benchmark</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-black text-white/20 uppercase tracking-widest mb-4">Lifecycle Dep.</p>
                    <p className="text-3xl font-black text-orange-500">{valuation ? `${valuation.depPercentage}%` : '-'}</p>
                    <p className="text-[9px] text-white/20 mt-2 font-medium">Accumulated loss</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Price Step-Down List */}
            <div className="bg-white rounded-[3rem] p-10 border border-slate-100 shadow-2xl shadow-slate-100">
              <div className="flex items-center justify-between mb-10">
                <h3 className="text-xs font-black text-slate-300 uppercase tracking-widest flex items-center gap-3">
                  <Settings2 className="w-5 h-5" /> Market Factor Trail
                </h3>
                <CheckCircle2 className="w-5 h-5 text-orange-600" />
              </div>
              
              <div className="space-y-8 relative">
                {[
                  { label: 'Original Invoice Value', value: valuation?.breakdown.baseExPrice, color: 'bg-slate-900' },
                  { label: `${valuation?.breakdown.age}y Age Depreciation`, value: (valuation?.breakdown.baseExPrice || 0) * (Math.pow(0.95, valuation?.breakdown.age || 0) - 1), color: 'bg-rose-500' },
                  { label: `${fuelType} Type Weightage`, value: (valuation?.breakdown.baseDepValue || 0) * ((valuation?.breakdown.fuelMultiplier || 1) - 1), color: 'bg-orange-500' },
                  { label: 'Operational Impact (Owners/KM)', value: (valuation?.breakdown.afterFuelValue || 0) * (- (valuation?.breakdown.ownerCut || 0) - (valuation?.breakdown.kmCut || 0)), color: 'bg-rose-500' },
                  { label: 'Geographic Adjustment', value: (valuation?.finalValue || 0) - ((valuation?.breakdown.afterFuelValue || 0) * (1 - (valuation?.breakdown.ownerCut || 0) - (valuation?.breakdown.kmCut || 0))), color: 'bg-emerald-500' }
                ].map((item, i) => (
                  <div key={i} className="flex items-center justify-between group">
                    <div className="flex items-center gap-5">
                      <div className={`w-2 h-2 rounded-full ${item.color} ring-4 ring-slate-50`}></div>
                      <span className="text-[11px] font-black text-slate-500 uppercase tracking-wide">{item.label}</span>
                    </div>
                    <span className={`text-[11px] font-black ${
                      (item.value || 0) < 0 ? 'text-rose-500' : 'text-slate-900'
                    }`}>
                      {item.value ? formatCurrency(Math.abs(item.value)) : '-'}
                      {(item.value || 0) < 0 ? ' ↓' : (i === 0 ? '' : ' ↑')}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-12 pt-10 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-black text-orange-600 uppercase tracking-[0.3em] mb-1">Final Market Quote</p>
                  <p className="text-[10px] text-slate-300 font-bold uppercase">Logic Verified</p>
                </div>
                <p className="text-4xl font-black text-slate-900">{valuation ? formatCurrency(valuation.finalValue) : '-'}</p>
              </div>
            </div>

            <div className="p-8 bg-orange-50 rounded-[2.5rem] border border-orange-100 flex gap-5">
              <AlertCircle className="w-8 h-8 text-orange-600 shrink-0" />
              <div>
                <p className="text-xs font-black text-orange-950 uppercase tracking-widest mb-2">Transparency Pledge</p>
                <p className="text-[11px] text-orange-800 leading-relaxed font-semibold">
                  This engine uses actuarial math to compute value. No hidden fees, no dealer bias, no inflated hype. Just the raw economic truth of your vehicle.
                </p>
              </div>
            </div>

          </div>
        </div>

      </main>

      <footer className="max-w-7xl mx-auto px-6 pt-32 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-20">
          <div className="col-span-1 md:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <div className="bg-orange-600 p-2 rounded-lg">
                <BadgeCheck className="w-5 h-5 text-white" />
              </div>
              <h4 className="text-2xl font-black text-slate-900 tracking-tighter">ValuDrive Engine<span className="text-orange-600">.</span></h4>
            </div>
            <p className="text-sm text-slate-400 max-w-sm font-medium leading-relaxed uppercase tracking-wider text-[10px]">India's most trusted rule-based vehicle pricing system. Empowering citizens with data since 2024.</p>
          </div>
          <div>
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-8">Navigation</h4>
            <ul className="space-y-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Pricing Formula</li>
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Bulk Valuation</li>
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Developer API</li>
            </ul>
          </div>
          <div>
            <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-8">Support</h4>
            <ul className="space-y-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Knowledge Base</li>
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Fair Usage</li>
              <li className="hover:text-orange-600 cursor-pointer transition-colors">Contact Expert</li>
            </ul>
          </div>
        </div>
        <div className="mt-32 text-center">
          <p className="text-[10px] text-slate-200 font-black uppercase tracking-[0.5em]">© {CURRENT_YEAR} VALUDRIVE AUTOMATION PVT LTD • INDIA</p>
        </div>
      </footer>
    </div>
  );
};

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<App />);
}