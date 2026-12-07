import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Truck, Plus, Search, Eye, Trash2, Edit, ShoppingBag } from 'lucide-react';

function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formData, setFormData] = useState({ name: '', contact: '', phone: '', email: '', address: '', description: '' });

  const fetchSuppliers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/suppliers');
      setSuppliers(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchSuppliers(); }, []);

  const handleDelete = async (id, name) => {
    if (window.confirm(`Supprimer le fournisseur "${name}" ?`)) {
      try { await axios.delete(`http://localhost:5000/api/suppliers/${id}`); fetchSuppliers(); } catch (err) { alert('Erreur'); }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) await axios.put(`http://localhost:5000/api/suppliers/${editing.id}`, formData);
      else await axios.post('http://localhost:5000/api/suppliers', formData);
      setShowModal(false); setEditing(null); setFormData({ name: '', contact: '', phone: '', email: '', address: '', description: '' });
      fetchSuppliers();
    } catch (err) { alert('Erreur'); }
  };

  const openEdit = (supplier) => {
    setEditing(supplier);
    setFormData(supplier);
    setShowModal(true);
  };

  const filtered = suppliers.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || (s.phone && s.phone.includes(search)));

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Truck className="text-blue-600" /> Fournisseurs</h1>
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg">+ Nouveau fournisseur</button>
      </div>
      <div className="relative mb-6"><Search className="absolute left-3 top-3 text-gray-400" size={20} /><input type="text" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="w-full p-3 pl-10 border rounded-lg" /></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(s => (
          <div key={s.id} className="bg-white rounded-lg shadow p-4 hover:shadow-lg transition">
            <div className="flex justify-between"><h2 className="font-bold text-lg">{s.name}</h2><div className="flex gap-1"><button onClick={() => openEdit(s)} className="text-blue-500"><Edit size={16} /></button><button onClick={() => handleDelete(s.id, s.name)} className="text-red-500"><Trash2 size={16} /></button></div></div>
            {s.contact && <p className="text-sm text-gray-600">Contact: {s.contact}</p>}
            {s.phone && <p className="text-sm text-gray-500">Tel: {s.phone}</p>}
            {s.email && <p className="text-sm text-gray-500">Email: {s.email}</p>}
            <div className="flex gap-2 mt-3">
              <Link to={`/suppliers/${s.id}`} className="text-blue-600 text-sm flex items-center gap-1"><Eye size={14} /> Détails</Link>
              <Link to={`/purchases/new?supplier=${s.id}`} className="text-green-600 text-sm flex items-center gap-1"><ShoppingBag size={14} /> Achat</Link>
            </div>
          </div>
        ))}
      </div>
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4"><div className="bg-white rounded p-6 w-96"><h2 className="text-xl font-bold mb-4">{editing ? 'Modifier' : 'Nouveau'} fournisseur</h2><form onSubmit={handleSubmit}><input type="text" placeholder="Nom" className="w-full p-2 border rounded mb-2" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required /><input type="text" placeholder="Personne de contact" className="w-full p-2 border rounded mb-2" value={formData.contact} onChange={e => setFormData({...formData, contact: e.target.value})} /><input type="text" placeholder="Téléphone" className="w-full p-2 border rounded mb-2" value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} /><input type="email" placeholder="Email" className="w-full p-2 border rounded mb-2" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} /><input type="text" placeholder="Adresse" className="w-full p-2 border rounded mb-2" value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} /><textarea placeholder="Description" className="w-full p-2 border rounded mb-4" rows="2" value={formData.description} onChange={e => setFormData({...formData, description: e.target.value})} /><div className="flex gap-3"><button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded flex-1">Enregistrer</button><button type="button" onClick={() => setShowModal(false)} className="bg-gray-300 px-4 py-2 rounded flex-1">Annuler</button></div></form></div></div>
      )}
    </div>
  );
}
export default Suppliers;