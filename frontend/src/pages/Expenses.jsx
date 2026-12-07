import { useState, useEffect } from 'react';
import axios from 'axios';
import { Wallet, Plus, Trash2, Search } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [newExpense, setNewExpense] = useState({ title: '', description: '', amount: '' });
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useCurrency();

  const fetchExpenses = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/expenses');
      setExpenses(res.data);
      setFiltered(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchExpenses(); }, []);

  const handleSearch = (e) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    setFiltered(expenses.filter(e => e.title.toLowerCase().includes(term) || (e.description && e.description.toLowerCase().includes(term))));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newExpense.title || !newExpense.amount) { alert('Titre et montant requis'); return; }
    try {
      await axios.post('http://localhost:5000/api/expenses', newExpense);
      setShowModal(false); setNewExpense({ title: '', description: '', amount: '' });
      fetchExpenses();
    } catch (err) { alert('Erreur'); }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Supprimer cette dépense ?')) {
      try { await axios.delete(`http://localhost:5000/api/expenses/${id}`); fetchExpenses(); } catch (err) { alert('Erreur'); }
    }
  };

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  const total = filtered.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div>
      <div className="flex justify-between items-center mb-4"><h1 className="text-2xl font-bold flex items-center gap-2"><Wallet className="text-red-600" /> Dépenses</h1><button onClick={() => setShowModal(true)} className="bg-red-600 text-white px-4 py-2 rounded">+ Ajouter</button></div>
      <div className="bg-red-100 p-4 rounded mb-4"><p className="text-red-600">Total</p><p className="text-2xl font-bold">{formatPrice(total)}</p></div>
      <div className="relative mb-4"><Search className="absolute left-3 top-3 text-gray-400" size={20}/><input type="text" placeholder="Rechercher par titre ou description..." value={searchTerm} onChange={handleSearch} className="w-full p-3 pl-10 border rounded-xl"/></div>
      <div className="bg-white rounded shadow overflow-hidden"><table className="w-full"><thead className="bg-gray-100"><tr><th className="p-3 text-left">Titre</th><th className="p-3 text-left">Description</th><th className="p-3 text-right">Montant</th><th className="p-3 text-left">Date</th><th></th></tr></thead>
      <tbody>{filtered.map(e => (<tr key={e.id} className="border-t"><td className="p-3 font-medium">{e.title}</td><td className="p-3">{e.description || '-'}</td><td className="p-3 text-right text-red-600 font-bold">{formatPrice(Number(e.amount))}</td><td className="p-3">{new Date(e.expenseDate).toLocaleDateString()}</td><td className="p-3"><button onClick={()=>handleDelete(e.id)} className="text-red-500"><Trash2 size={16}/></button></td></tr>))}</tbody></table></div>
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4"><div className="bg-white rounded p-6 w-96"><h2 className="text-xl font-bold mb-4">Nouvelle dépense</h2><form onSubmit={handleCreate}><input type="text" placeholder="Titre" className="w-full p-2 border rounded mb-3" value={newExpense.title} onChange={e=>setNewExpense({...newExpense, title:e.target.value})} required /><textarea placeholder="Description" className="w-full p-2 border rounded mb-3" rows="2" value={newExpense.description} onChange={e=>setNewExpense({...newExpense, description:e.target.value})} /><input type="number" placeholder="Montant" className="w-full p-2 border rounded mb-4" value={newExpense.amount} onChange={e=>setNewExpense({...newExpense, amount:e.target.value})} required /><div className="flex gap-3"><button type="submit" className="bg-red-600 text-white px-4 py-2 rounded flex-1">Ajouter</button><button type="button" onClick={()=>setShowModal(false)} className="bg-gray-200 px-4 py-2 rounded flex-1">Annuler</button></div></form></div></div>
      )}
    </div>
  );
}
export default Expenses;