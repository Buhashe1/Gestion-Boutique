import { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertCircle, CreditCard, Search, User, Phone, Calendar } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Debts() {
  const [debtors, setDebtors] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedDebt, setSelectedDebt] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [message, setMessage] = useState('');
  const { formatPrice } = useCurrency();

  useEffect(() => { fetchDebtors(); }, []);

  const fetchDebtors = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/clients/debtors');
      setDebtors(res.data);
      setFiltered(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const handleSearch = (e) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    setFiltered(debtors.filter(d => d.name.toLowerCase().includes(term) || (d.phone && d.phone.includes(term))));
  };

  const handlePayment = async (debtor) => {
    if (!paymentAmount || paymentAmount <= 0) { setMessage('Montant invalide'); setTimeout(() => setMessage(''), 3000); return; }
    if (paymentAmount > debtor.debtAmount) { setMessage('Montant dépasse la dette'); setTimeout(() => setMessage(''), 3000); return; }
    try {
      await axios.post('http://localhost:5000/api/sales/pay-debt', { saleId: debtor.saleId, amount: parseFloat(paymentAmount) });
      setMessage(`✅ Paiement de ${paymentAmount} USD enregistré pour ${debtor.name}`);
      setSelectedDebt(null); setPaymentAmount('');
      fetchDebtors();
      setTimeout(() => setMessage(''), 3000);
    } catch (err) { setMessage('❌ Erreur'); }
  };

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  const total = filtered.reduce((s,d)=>s+d.debtAmount,0);

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6"><h1 className="text-3xl font-bold flex items-center gap-2"><AlertCircle className="text-red-600" /> Gestion des dettes</h1><p className="text-gray-500">Suivez et encaissez les paiements</p></div>
      {message && <div className={`p-3 rounded mb-4 ${message.includes('✅')?'bg-green-100 text-green-700':'bg-red-100 text-red-700'}`}>{message}</div>}
      <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-2xl p-5 text-white mb-6 flex justify-between items-center"><div><p className="text-white/80">Total des dettes</p><p className="text-2xl font-bold">{formatPrice(total)}</p><p className="text-sm">{filtered.length} client(s)</p></div><AlertCircle size={48} className="text-white/30"/></div>
      
      <div className="relative mb-4"><Search className="absolute left-3 top-3 text-gray-400" size={20}/><input type="text" placeholder="Rechercher par nom ou téléphone..." value={searchTerm} onChange={handleSearch} className="w-full p-3 pl-10 border rounded-xl"/></div>

      {filtered.length === 0 ? <div className="bg-white rounded-2xl p-8 text-center text-gray-400">Aucune dette trouvée</div> : (
        <div className="bg-white rounded-2xl shadow overflow-hidden"><table className="w-full"><thead className="bg-gray-50"><tr><th className="p-3 text-left">Client</th><th className="p-3 text-left">Contact</th><th className="p-3 text-right">Dette</th><th className="p-3 text-center">Action</th></tr></thead>
        <tbody>{filtered.map(d => (
          <tr key={d.id} className="border-t"><td className="p-3 font-medium">{d.name}</td><td className="p-3">{d.phone || d.email || '-'}</td><td className="p-3 text-right text-red-600 font-bold">{formatPrice(d.debtAmount)}</td>
          <td className="p-3 text-center">{selectedDebt === d.id ? (<div className="flex gap-2 justify-center"><input type="number" placeholder="Montant" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} className="w-24 p-1 border rounded"/><button onClick={()=>handlePayment(d)} className="bg-green-600 text-white px-2 py-1 rounded">Ok</button><button onClick={()=>setSelectedDebt(null)} className="bg-gray-300 px-2 py-1 rounded">X</button></div>) : (<button onClick={()=>setSelectedDebt(d.id)} className="bg-blue-600 text-white px-3 py-1 rounded">Encaisser</button>)}</td></tr>
        ))}</tbody></table></div>
      )}
    </div>
  );
}
export default Debts;