import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowLeft, Truck, Phone, Mail, MapPin, Package, DollarSign, Calendar, CreditCard, AlertCircle, CheckCircle, Plus } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function SupplierDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [supplier, setSupplier] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedPurchase, setSelectedPurchase] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [message, setMessage] = useState('');
  const { formatPrice } = useCurrency();

  useEffect(() => { fetchSupplier(); }, [id]);
  const fetchSupplier = async () => {
    try { const res = await axios.get(`http://localhost:5000/api/suppliers/${id}`); setSupplier(res.data); } catch(err) { console.error(err); } finally { setLoading(false); }
  };
  const handlePayment = async (e) => {
    e.preventDefault();
    if (!paymentAmount || paymentAmount <= 0) { setMessage('Montant invalide'); setTimeout(()=>setMessage(''),3000); return; }
    if (paymentAmount > selectedPurchase.debt) { setMessage('Montant dépasse la dette'); return; }
    try {
      await axios.post('http://localhost:5000/api/purchases/pay-debt', { purchaseId: selectedPurchase.id, amount: parseFloat(paymentAmount), notes: 'Paiement effectué' });
      setMessage('✅ Paiement enregistré');
      setShowPayment(false); setPaymentAmount('');
      fetchSupplier();
      setTimeout(()=>setMessage(''),3000);
    } catch(err) { setMessage('❌ Erreur'); }
  };
  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  if (!supplier) return <div className="text-center py-20"><Truck size={48} className="mx-auto text-gray-400"/><p>Fournisseur non trouvé</p></div>;
  const totalDebt = supplier.totalDebt || 0;
  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-blue-600 mb-4"><ArrowLeft size={20}/> Retour</button>
      {message && <div className={`p-3 rounded mb-4 ${message.includes('✅')?'bg-green-100 text-green-700':'bg-red-100 text-red-700'}`}>{message}</div>}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white mb-6"><h1 className="text-2xl font-bold">{supplier.name}</h1>{supplier.contact && <p>Contact: {supplier.contact}</p>}</div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {supplier.phone && <div className="bg-white p-3 rounded shadow flex items-center gap-2"><Phone size={18}/> {supplier.phone}</div>}
        {supplier.email && <div className="bg-white p-3 rounded shadow flex items-center gap-2"><Mail size={18}/> {supplier.email}</div>}
        {supplier.address && <div className="bg-white p-3 rounded shadow flex items-center gap-2"><MapPin size={18}/> {supplier.address}</div>}
      </div>
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div className="bg-green-100 p-4 rounded-lg text-center"><p className="text-green-600">Total des achats</p><p className="text-2xl font-bold">{formatPrice(supplier.purchases.reduce((s,p)=>s+Number(p.totalAmount),0))}</p></div>
        <div className={`${totalDebt>0?'bg-red-100':'bg-green-100'} p-4 rounded-lg text-center`}><p className="text-red-600">Dette restante</p><p className="text-2xl font-bold">{formatPrice(totalDebt)}</p></div>
      </div>
      <h2 className="text-xl font-bold mb-3">Historique des achats</h2>
      <div className="bg-white rounded shadow overflow-hidden">
        <table className="w-full"><thead className="bg-gray-50"><tr><th className="p-3">Date</th><th>Produits</th><th className="text-right">Total</th><th className="text-right">Payé</th><th className="text-right">Reste</th><th>Actions</th></tr></thead>
        <tbody>{supplier.purchases.map(p => {
          const debt = Number(p.totalAmount)-Number(p.paidAmount);
          return <tr key={p.id} className="border-t"><td className="p-3">{new Date(p.purchaseDate).toLocaleDateString()}</td><td>{p.items.map(i=>i.product.name).join(', ')}</td><td className="text-right">{formatPrice(p.totalAmount)}</td><td className="text-right">{formatPrice(p.paidAmount)}</td><td className="text-right text-red-600">{formatPrice(debt)}</td>
          <td>{debt>0 && <button onClick={()=>{setSelectedPurchase({id:p.id, debt}); setShowPayment(true);}} className="bg-blue-600 text-white px-2 py-1 rounded text-sm">Payer</button>}</td></tr>;
        })}</tbody></table>
      </div>
      {showPayment && <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4"><div className="bg-white rounded p-6 w-96"><h3 className="text-lg font-bold mb-2">Paiement fournisseur</h3><p>Dette restante: {formatPrice(selectedPurchase.debt)}</p><form onSubmit={handlePayment}><input type="number" placeholder="Montant à payer" className="w-full p-2 border rounded my-3" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} required /><div className="flex gap-3"><button type="submit" className="bg-green-600 text-white px-4 py-2 rounded">Valider</button><button onClick={()=>setShowPayment(false)} className="bg-gray-300 px-4 py-2 rounded">Annuler</button></div></form></div></div>}
    </div>
  );
}
export default SupplierDetail;