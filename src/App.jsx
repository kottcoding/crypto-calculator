import React, { useState, useEffect } from 'react';
import { RefreshCw, ArrowDownUp, TrendingUp, TrendingDown, Wallet, Coins, AlertTriangle } from 'lucide-react';

const FEE_RATE = 0.0025; // 0.25%
const FEE_MULTIPLIER = 1 - FEE_RATE; // 0.9975

// รายชื่อสัญลักษณ์เหรียญที่ต้องการตัดออก (รวมรายการที่คุณเคยระบุไว้ทั้งหมด)
const STABLE_COIN_SYMBOLS = [
  'USDT', 'USDC', 'DAI', 'FDUSD', 'USDD', 'FRAX', 'TUSD', 'USDE', 'PYUSD', 'USDP', 'BUSD', 'EURC',
  'USDS', 'USD1', 'USDG', 'USYC', 'XAUT', 'BUIDL', 'USDF', 'RLUSD', 'USDY', 'JTRSY', 'BFUSD', 'U',
  'EUTBL', 'WLFI', 'USTB'
];

// รายชื่อ ID เหรียญที่ต้องการตัดออก
const EXCLUDED_IDS = [
  'tether', 'usd-coin', 'dai', 'first-digital-usd', 'usdd', 'frax', 'true-usd', 'ethena-usde', 'paypal-usd', 'paxos-standard', 'binance-usd', 'euro-coin',
  'usds', 'stably-usd', 'usd1', 'global-usd', 'hashnote-us-yield-coin', 'tether-gold', 'blackrock-usd-institutional-digital-liquidity-fund', 'usdf-consortium', 'ripple-usd',
  'ondo-us-dollar-yield', 'jtrsy', 'bfusd', 'u', 'eutbl', 'wlfi', 'ustb'
];

// ข้อมูลจำลองสำรองในกรณีที่ Fetch API ล้มเหลว
const FALLBACK_COINS = [
  { id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin', price: 2300000 },
  { id: 'ethereum', symbol: 'ETH', name: 'Ethereum', price: 120000 },
  { id: 'binancecoin', symbol: 'BNB', name: 'BNB', price: 20000 },
  { id: 'solana', symbol: 'SOL', name: 'Solana', price: 5000 },
  { id: 'ripple', symbol: 'XRP', name: 'XRP', price: 20 },
  { id: 'dogecoin', symbol: 'DOGE', name: 'Dogecoin', price: 5 },
  { id: 'cardano', symbol: 'ADA', name: 'Cardano', price: 15 },
  { id: 'tron', symbol: 'TRX', name: 'TRON', price: 4 },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink', price: 500 },
  { id: 'polkadot', symbol: 'DOT', name: 'Polkadot', price: 250 }
];

export default function App() {
  const [coinsList, setCoinsList] = useState([]);
  const [selectedCoin, setSelectedCoin] = useState({ id: 'bitcoin', symbol: 'BTC', name: 'Bitcoin' });
  const [price, setPrice] = useState(0);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [apiError, setApiError] = useState(false);

  // Buy State
  const [buyInput, setBuyInput] = useState('');
  const [buyMode, setBuyMode] = useState('fiat'); 

  // Sell State
  const [sellInput, setSellInput] = useState('');
  const [sellMode, setSellMode] = useState('fiat');

  const fetchData = async (currentId = selectedCoin.id) => {
    setLoading(true);
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/coins/markets?vs_currency=thb&order=market_cap_desc&per_page=150&page=1&sparkline=false');
      
      if (!response.ok) throw new Error('API response was not ok');
      
      const data = await response.json();
      
      if (Array.isArray(data)) {
        const mappedCoins = data.map(coin => ({
          id: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
          price: coin.current_price
        }));
        
        const filteredCoins = mappedCoins
          .filter(coin => !STABLE_COIN_SYMBOLS.includes(coin.symbol) && !EXCLUDED_IDS.includes(coin.id))
          .slice(0, 50);

        setCoinsList(filteredCoins);
        const current = filteredCoins.find(c => c.id === currentId) || filteredCoins[0];
        setPrice(current.price);
        setSelectedCoin({ id: current.id, symbol: current.symbol, name: current.name });
        setLastUpdated(new Date());
        setApiError(false);
      }
    } catch (error) {
      console.error("Error fetching market data:", error);
      setCoinsList(FALLBACK_COINS);
      const current = FALLBACK_COINS.find(c => c.id === currentId) || FALLBACK_COINS[0];
      setPrice(current.price);
      setSelectedCoin({ id: current.id, symbol: current.symbol, name: current.name });
      setApiError(true);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData(selectedCoin.id);
    const interval = setInterval(() => fetchData(selectedCoin.id), 30000);
    return () => clearInterval(interval);
  }, [selectedCoin.id]);

  const handleCoinChange = (e) => {
    const selectedId = e.target.value;
    const targetCoin = coinsList.find(c => c.id === selectedId);
    if (targetCoin) {
      setSelectedCoin({ id: targetCoin.id, symbol: targetCoin.symbol, name: targetCoin.name });
      setPrice(targetCoin.price);
    }
  };

  // แก้ไขส่วนแสดงผลคริปโตให้เป็นทศนิยม 8 ตำแหน่ง (toFixed(8))
  const displayBuyFiat = buyMode === 'fiat' ? buyInput : (buyInput && price ? (Number(buyInput) * price / FEE_MULTIPLIER).toFixed(2) : '');
  const displayBuyCrypto = buyMode === 'crypto' ? buyInput : (buyInput && price ? (Number(buyInput) * FEE_MULTIPLIER / price).toFixed(8) : '');
  const displaySellFiat = sellMode === 'fiat' ? sellInput : (sellInput && price ? (Number(sellInput) * price * FEE_MULTIPLIER).toFixed(2) : '');
  const displaySellCrypto = sellMode === 'crypto' ? sellInput : (sellInput && price ? (Number(sellInput) / (price * FEE_MULTIPLIER)).toFixed(8) : '');

  const formatTHB = (val) => new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' }).format(val);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center bg-slate-900 p-6 rounded-2xl border border-slate-800 shadow-xl gap-4">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="bg-blue-600 p-3 rounded-xl shadow-lg shadow-blue-900/20">
              <RefreshCw className={`w-6 h-6 text-white ${loading ? 'animate-spin' : ''}`} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white">ระบบคำนวณซื้อขายคริปโต</h1>
              <p className="text-sm text-slate-400">หักลบค่าธรรมเนียมกระดานเทรด (0.25%) แล้ว</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
            <select 
              className="w-full sm:w-auto bg-slate-800 border border-slate-700 text-white rounded-lg px-4 py-2 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer"
              value={selectedCoin.id}
              onChange={handleCoinChange}
            >
              {coinsList.length > 0 ? (
                coinsList.map(coin => (
                  <option key={coin.id} value={coin.id}>{coin.symbol} - {coin.name}</option>
                ))
              ) : (
                <option value={selectedCoin.id}>{selectedCoin.symbol} - {selectedCoin.name}</option>
              )}
            </select>
            
            <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 px-4 py-2 rounded-lg w-full sm:w-auto justify-center">
              <span className="text-slate-400 text-sm">ราคาปัจจุบัน:</span>
              <span className={`font-mono text-lg font-bold ${apiError ? 'text-amber-400' : 'text-emerald-400'}`}>
                {price ? formatTHB(price) : 'กำลังโหลด...'}
              </span>
            </div>
            
            <button 
              onClick={() => fetchData(selectedCoin.id)}
              disabled={loading}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
              title="อัปเดตราคา"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin text-blue-400' : ''}`} />
            </button>
          </div>
        </div>

        {apiError && (
          <div className="bg-amber-950/40 border border-amber-900/50 text-amber-400 px-4 py-3 rounded-lg flex items-center gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <p><strong>โหมดข้อมูลสำรอง:</strong> ไม่สามารถเชื่อมต่อ API ราคาอ้างอิงได้ในขณะนี้ ระบบจึงแสดงผลด้วยราคาจำลอง</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          
          {/* BUY CARD */}
          <div className="bg-slate-900 rounded-2xl border border-emerald-900/30 overflow-hidden shadow-lg">
            <div className="bg-emerald-950/40 border-b border-emerald-900/30 p-4 flex items-center gap-3">
              <div className="bg-emerald-500/20 p-2 rounded-lg">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
              </div>
              <h2 className="text-lg font-bold text-emerald-400">ฝั่งซื้อ (Buy)</h2>
            </div>
            
            <div className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="flex justify-between text-sm text-slate-400 font-medium">
                  <span>จ่ายเงิน (บาท)</span>
                  {buyMode === 'fiat' && buyInput > 0 && <span className="text-emerald-500/70 text-xs">หักค่าธรรมเนียมแล้ว</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Wallet className="w-5 h-5 text-slate-500" />
                  </div>
                  <input 
                    type="number" min="0" placeholder="0.00"
                    className={`w-full bg-slate-950 border ${buyMode === 'fiat' ? 'border-emerald-500/50 ring-1 ring-emerald-500/20' : 'border-slate-800'} text-white rounded-xl py-3 pl-10 pr-16 focus:outline-none transition-all font-mono text-lg`}
                    value={displayBuyFiat} onChange={(e) => { setBuyMode('fiat'); setBuyInput(e.target.value); }}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold">THB</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
                <div className="relative bg-slate-900 border border-slate-800 rounded-full p-2 text-slate-500"><ArrowDownUp className="w-4 h-4" /></div>
              </div>

              <div className="space-y-2">
                <label className="flex justify-between text-sm text-slate-400 font-medium">
                  <span>ได้รับเหรียญสุทธิ ({selectedCoin.symbol})</span>
                  {buyMode === 'crypto' && buyInput > 0 && <span className="text-emerald-500/70 text-xs">บวกค่าธรรมเนียมเผื่อแล้ว</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Coins className="w-5 h-5 text-slate-500" />
                  </div>
                  <input 
                    type="number" min="0" placeholder="0.00000000"
                    className={`w-full bg-slate-950 border ${buyMode === 'crypto' ? 'border-emerald-500/50 ring-1 ring-emerald-500/20' : 'border-slate-800'} text-white rounded-xl py-3 pl-10 pr-16 focus:outline-none transition-all font-mono text-lg`}
                    value={displayBuyCrypto} onChange={(e) => { setBuyMode('crypto'); setBuyInput(e.target.value); }}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold">{selectedCoin.symbol}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* SELL CARD */}
          <div className="bg-slate-900 rounded-2xl border border-rose-900/30 overflow-hidden shadow-lg">
            <div className="bg-rose-950/40 border-b border-rose-900/30 p-4 flex items-center gap-3">
              <div className="bg-rose-500/20 p-2 rounded-lg">
                <TrendingDown className="w-5 h-5 text-rose-400" />
              </div>
              <h2 className="text-lg font-bold text-rose-400">ฝั่งขาย (Sell)</h2>
            </div>
            
            <div className="p-6 space-y-6 flex flex-col-reverse md:flex-col">
              <div className="space-y-2">
                <label className="flex justify-between text-sm text-slate-400 font-medium">
                  <span>ขายเหรียญ ({selectedCoin.symbol})</span>
                  {sellMode === 'crypto' && sellInput > 0 && <span className="text-rose-500/70 text-xs">หักค่าธรรมเนียมจากยอดขาย</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Coins className="w-5 h-5 text-slate-500" />
                  </div>
                  <input 
                    type="number" min="0" placeholder="0.00000000"
                    className={`w-full bg-slate-950 border ${sellMode === 'crypto' ? 'border-rose-500/50 ring-1 ring-rose-500/20' : 'border-slate-800'} text-white rounded-xl py-3 pl-10 pr-16 focus:outline-none transition-all font-mono text-lg`}
                    value={displaySellCrypto} onChange={(e) => { setSellMode('crypto'); setSellInput(e.target.value); }}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold">{selectedCoin.symbol}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-center relative my-0 md:my-0">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
                <div className="relative bg-slate-900 border border-slate-800 rounded-full p-2 text-slate-500"><ArrowDownUp className="w-4 h-4" /></div>
              </div>

              <div className="space-y-2 mt-6 md:mt-0">
                <label className="flex justify-between text-sm text-slate-400 font-medium">
                  <span>ได้รับเงินสุทธิ (บาท)</span>
                  {sellMode === 'fiat' && sellInput > 0 && <span className="text-rose-500/70 text-xs">เผื่อขายเหรียญเพิ่มให้แล้ว</span>}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Wallet className="w-5 h-5 text-slate-500" />
                  </div>
                  <input 
                    type="number" min="0" placeholder="0.00"
                    className={`w-full bg-slate-950 border ${sellMode === 'fiat' ? 'border-rose-500/50 ring-1 ring-rose-500/20' : 'border-slate-800'} text-white rounded-xl py-3 pl-10 pr-16 focus:outline-none transition-all font-mono text-lg`}
                    value={displaySellFiat} onChange={(e) => { setSellMode('fiat'); setSellInput(e.target.value); }}
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-slate-500 font-bold">THB</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="text-center text-slate-500 text-sm flex flex-col items-center gap-1">
          <p>{apiError ? 'ราคาที่แสดงเป็นราคาจำลอง' : `ราคาอ้างอิงจาก CoinGecko อัปเดตล่าสุด: ${lastUpdated ? lastUpdated.toLocaleTimeString() : '-'}`}</p>
        </div>

      </div>
    </div>
  );
}
