import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Users, Search, AlertCircle, UserPlus, Phone, Mail, Trash2, Eye, Printer } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Clients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [debtors, setDebtors] = useState([]);
  const [search, setSearch] = useState('');
  const [showDebtors, setShowDebtors] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', email: '', phone: '', address: '' });
  const { formatPrice } = useCurrency();

  const fetchClients = async () => {
    try {
      const [c, d] = await Promise.all([
        axios.get('http://localhost:5000/api/clients'),
        axios.get('http://localhost:5000/api/clients/debtors')
      ]);
      setClients(c.data);
      setDebtors(d.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchClients(); }, []);

  const handleDelete = async (id, name) => {
    if (window.confirm(`⚠️ Supprimer "${name}" ? Cette action est irréversible.`)) {
      try {
        await axios.delete(`http://localhost:5000/api/clients/${id}`);
        fetchClients();
      } catch (err) { alert('Erreur lors de la suppression'); }
    }
  };

  // Impression directe du rapport client
  const printClientReport = async (client) => {
    // Pour obtenir les données complètes (achats), on va chercher le détail du client
    try {
      const res = await axios.get(`http://localhost:5000/api/clients/${client.id}`);
      const fullClient = res.data;
      const formatPriceLocal = (amount) => formatPrice(amount);
      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head><title>Rapport client - ${fullClient.name}</title><meta charset="UTF-8">
          <style>
            * { margin:0; padding:0; box-sizing:border-box; }
            body { font-family:'Segoe UI',Arial,sans-serif; background:#fff; padding:40px; }
            .report { max-width:1100px; margin:0 auto; background:white; border-radius:16px; overflow:hidden; box-shadow:0 20px 35px -12px rgba(0,0,0,0.1); }
            .header { background:linear-gradient(135deg,#0f172a,#1e293b); padding:30px 40px; color:white; display:flex; justify-content:space-between; flex-wrap:wrap; }
            .logo h1 { font-size:28px; font-weight:700; }
            .logo p { font-size:12px; opacity:0.8; }
            .title h2 { font-size:24px; font-weight:600; margin-bottom:5px; }
            .title p { font-size:13px; opacity:0.8; }
            .client-section { background:#f8fafc; padding:25px 40px; border-bottom:1px solid #e2e8f0; }
            .client-details { display:flex; flex-wrap:wrap; gap:30px; }
            .client-details p { margin:5px 0; font-size:14px; }
            .stats { display:flex; gap:20px; margin:25px 40px; }
            .stat-card { flex:1; background:#f1f5f9; padding:15px 20px; border-radius:12px; text-align:center; }
            .stat-card .label { font-size:12px; color:#475569; text-transform:uppercase; }
            .stat-card .value { font-size:24px; font-weight:700; margin-top:5px; }
            .green { background:#dcfce7; color:#166534; }
            .red { background:#fee2e2; color:#991b1b; }
            table { width:calc(100% - 80px); margin:0 40px 40px 40px; border-collapse:collapse; }
            th { background:#f1f5f9; padding:12px; text-align:left; font-weight:600; border-bottom:2px solid #e2e8f0; }
            td { padding:10px 12px; border-bottom:1px solid #e2e8f0; font-size:14px; }
            .footer { text-align:center; padding:20px; background:#f8fafc; font-size:11px; color:#94a3b8; border-top:1px solid #e2e8f0; }
            @media print { body { padding:0; } .report { box-shadow:none; border-radius:0; } }
          </style>
          </head>
          <body>
            <div class="report">
              <div class="header">
                <div class="logo"><h1>GO-THINK</h1><p>Solutions professionnelles</p></div>
                <div class="title"><h2>RAPPORT CLIENT</h2><p>N° ${fullClient.id} | ${new Date().toLocaleDateString()}</p></div>
              </div>
              <div class="client-section">
                <div class="client-details">
                  <div><p><strong>Nom :</strong> ${fullClient.name}</p><p><strong>Email :</strong> ${fullClient.email || '-'}</p></div>
                  <div><p><strong>Téléphone :</strong> ${fullClient.phone || '-'}</p><p><strong>Adresse :</strong> ${fullClient.address || '-'}</p></div>
                  <div><p><strong>Date inscription :</strong> ${new Date(fullClient.createdAt).toLocaleDateString()}</p></div>
                </div>
              </div>
              <div class="stats">
                <div class="stat-card green"><div class="label">Total dépensé</div><div class="value">${formatPriceLocal(fullClient.totalSpent || 0)}</div></div>
                <div class="stat-card ${fullClient.totalDebt > 0 ? 'red' : 'green'}"><div class="label">Dette restante</div><div class="value">${formatPriceLocal(fullClient.totalDebt || 0)}</div></div>
                <div class="stat-card"><div class="label">Produit préféré</div><div class="value">${fullClient.favoriteProduct || '-'}</div></div>
              </div>
              <h3 style="margin:0 40px 15px 40px;">Historique des achats</h3>
              <table>
                <thead><tr><th>Date</th><th>Produit</th><th>Quantité</th><th>Prix unit.</th><th>Total</th><th>Statut</th></tr></thead>
                <tbody>
                  ${fullClient.sales?.map(sale => sale.items.map(item => `
                    <tr>
                      <td>${new Date(sale.saleDate).toLocaleDateString()}</td>
                      <td><strong>${item.product.name}</strong></td>
                      <td>${item.quantity}</td>
                      <td>${formatPriceLocal(Number(item.unitPrice))}</td>
                      <td>${formatPriceLocal(Number(item.subtotal))}</td>
                      <td>${sale.status === 'completed' ? '✅ Payé' : '⚠️ Dette'}</td>
                    </tr>
                  `).join('')).join('')}
                </tbody>
              </table>
              <div class="footer"><p>Document généré automatiquement par GO-THINK</p></div>
            </div>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.print();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de la génération du rapport");
    }
  };

  const filtered = clients.filter(c => 
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone && c.phone.includes(search)) ||
    (c.email && c.email.toLowerCase().includes(search.toLowerCase()))
  );
  const display = showDebtors ? debtors : filtered;

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/clients', newClient);
      setShowModal(false);
      setNewClient({ name: '', email: '', phone: '', address: '' });
      fetchClients();
    } catch (err) { alert('Erreur lors de la création'); }
  };

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div>
      {/* En-tête */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
            <Users className="text-blue-600" size={28} /> Clients
          </h1>
          <p className="text-gray-500 mt-1">Gérez votre carnet de clients</p>
        </div>
        <button onClick={() => setShowModal(true)} className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-2.5 rounded-xl hover:from-blue-700 hover:to-blue-800 transition flex items-center gap-2 shadow-md">
          <UserPlus size={18} /> Nouveau client
        </button>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="flex flex-wrap gap-3 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input type="text" placeholder="Rechercher par nom, email ou téléphone..." value={search} onChange={e => setSearch(e.target.value)} className="w-full p-3 pl-12 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500" />
        </div>
        <button onClick={() => setShowDebtors(false)} className={`px-5 py-2.5 rounded-xl transition ${!showDebtors ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}>Tous les clients</button>
        <button onClick={() => setShowDebtors(true)} className={`px-5 py-2.5 rounded-xl flex items-center gap-2 ${showDebtors ? 'bg-red-600 text-white shadow-md' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}><AlertCircle size={18} /> Clients débiteurs</button>
      </div>

      {/* Tableau des clients */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="p-4 text-left text-sm font-semibold text-gray-600">Client</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-600">Contact</th>
                {showDebtors && <th className="p-4 text-right text-sm font-semibold text-gray-600">Dette</th>}
                <th className="p-4 text-center text-sm font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {display.length === 0 ? (
                <tr><td colSpan={showDebtors ? 4 : 3} className="p-8 text-center text-gray-400"><Users size={40} className="mx-auto mb-2 opacity-50" />Aucun client trouvé</td></tr>
              ) : (
                display.map(c => (
                  <tr key={c.id} className="border-t border-gray-100 hover:bg-gray-50 transition">
                    <td className="p-4"><div className="flex items-center gap-2"><div className="p-2 bg-blue-50 rounded-lg"><Users size={16} className="text-blue-600" /></div><span className="font-medium text-gray-800">{c.name}</span></div></td>
                    <td className="p-4"><div className="flex flex-col gap-1">{c.email && <div className="flex items-center gap-1 text-sm text-gray-500"><Mail size={12} /> {c.email}</div>}{c.phone && <div className="flex items-center gap-1 text-sm text-gray-500"><Phone size={12} /> {c.phone}</div>}{!c.email && !c.phone && <span className="text-sm text-gray-400">-</span>}</div></td>
                    {showDebtors && <td className="p-4 text-right text-red-600 font-bold">{c.debtAmount?.toLocaleString()} $</td>}
                    <td className="p-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button onClick={() => navigate(`/clients/${c.id}`)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Voir détails"><Eye size={18} /></button>
                        <button onClick={() => printClientReport(c)} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition" title="Imprimer le rapport"><Printer size={18} /></button>
                        <button onClick={() => handleDelete(c.id, c.name)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition" title="Supprimer"><Trash2 size={18} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal création client */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center gap-2 mb-4"><UserPlus className="text-blue-600" size={24} /><h2 className="text-xl font-bold text-gray-800">Nouveau client</h2></div>
            <form onSubmit={handleCreate}>
              <input type="text" placeholder="Nom complet" className="w-full p-3 border border-gray-200 rounded-xl mb-3 focus:outline-none focus:ring-2 focus:ring-blue-500" value={newClient.name} onChange={e => setNewClient({...newClient, name: e.target.value})} required />
              <input type="email" placeholder="Email" className="w-full p-3 border border-gray-200 rounded-xl mb-3" value={newClient.email} onChange={e => setNewClient({...newClient, email: e.target.value})} />
              <input type="text" placeholder="Téléphone" className="w-full p-3 border border-gray-200 rounded-xl mb-3" value={newClient.phone} onChange={e => setNewClient({...newClient, phone: e.target.value})} />
              <textarea placeholder="Adresse" className="w-full p-3 border border-gray-200 rounded-xl mb-4" rows="2" value={newClient.address} onChange={e => setNewClient({...newClient, address: e.target.value})} />
              <div className="flex gap-3"><button type="submit" className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2.5 rounded-xl flex-1 hover:from-blue-700 hover:to-blue-800 transition">Créer</button><button type="button" onClick={() => setShowModal(false)} className="bg-gray-100 text-gray-700 px-4 py-2.5 rounded-xl flex-1 hover:bg-gray-200 transition">Annuler</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default Clients;