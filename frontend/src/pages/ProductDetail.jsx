import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, Package, TrendingUp, Users, DollarSign, 
  Calendar, Plus, Minus, Image, FileText, X, Truck, TrendingDown
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useCurrency } from '../hooks/useCurrency';

function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [buyers, setBuyers] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockMovement, setStockMovement] = useState({ quantity: '', reason: '', description: '', imageUrl: '' });
  const [previewImage, setPreviewImage] = useState('');
  const [activeTab, setActiveTab] = useState('info');
  const { formatPrice } = useCurrency();

  const fetchData = async () => {
    try {
      const [productRes, buyersRes, movementsRes] = await Promise.all([
        axios.get(`http://localhost:5000/api/products/${id}`),
        axios.get(`http://localhost:5000/api/products/${id}/buyers`),
        axios.get(`http://localhost:5000/api/products/${id}/movements`)
      ]);
      setProduct(productRes.data);
      setBuyers(buyersRes.data);
      setMovements(movementsRes.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [id]);

  const handleStockUpdate = async (e) => {
    e.preventDefault();
    if (!stockMovement.quantity) { alert('Veuillez entrer une quantité'); return; }
    try {
      await axios.put(`http://localhost:5000/api/products/${id}/stock`, {
        quantity: parseInt(stockMovement.quantity),
        reason: stockMovement.reason,
        description: stockMovement.description,
        imageUrl: stockMovement.imageUrl
      });
      setShowStockModal(false);
      setStockMovement({ quantity: '', reason: '', description: '', imageUrl: '' });
      setPreviewImage('');
      fetchData();
    } catch (error) { console.error(error); alert('Erreur lors de la mise à jour du stock'); }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPreviewImage(reader.result);
    reader.readAsDataURL(file);
    const fakeUrl = URL.createObjectURL(file);
    setStockMovement({ ...stockMovement, imageUrl: fakeUrl });
  };

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;
  if (!product) return <div className="text-center py-20"><Package size={48} className="mx-auto text-gray-400 mb-4" /><p className="text-gray-500">Produit non trouvé</p></div>;

  const margin = product.stats?.averagePurchasePrice 
    ? Number(product.price) - product.stats.averagePurchasePrice 
    : null;
  const marginPercent = margin && product.stats.averagePurchasePrice 
    ? (margin / product.stats.averagePurchasePrice * 100).toFixed(1)
    : null;

  const statsCards = [
    { label: "Prix de vente", value: formatPrice(Number(product.price)), icon: DollarSign, color: "from-blue-500 to-blue-600" },
    { label: "Stock", value: product.stockQuantity, icon: Package, color: "from-green-500 to-green-600" },
    { label: "CA total", value: formatPrice(product.stats?.totalRevenue || 0), icon: TrendingUp, color: "from-purple-500 to-purple-600" },
    { label: "Vendus", value: product.stats?.totalSold || 0, icon: TrendingUp, color: "from-orange-500 to-orange-600" },
    { label: "Clients", value: product.stats?.uniqueBuyers || 0, icon: Users, color: "from-indigo-500 to-indigo-600" }
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-blue-600 mb-6"><ArrowLeft size={20} /> Retour</button>
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl shadow-lg p-6 text-white mb-6">
        <div className="flex flex-col md:flex-row gap-6">
          {product.imageUrl && <img src={product.imageUrl} alt={product.name} className="w-40 h-40 object-cover rounded-xl shadow-md" />}
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{product.name}</h1>
            <p className="text-blue-100 mt-2">{product.description || 'Aucune description'}</p>
            {product.supplier && (
              <p className="mt-2 text-sm flex items-center gap-1"><Truck size={16} /> Fournisseur: {product.supplier.name}</p>
            )}
            {margin !== null && (
              <div className="mt-3 bg-white/20 inline-block px-3 py-1 rounded-full text-sm">
                Marge unitaire: {formatPrice(margin)} ({marginPercent}%)
              </div>
            )}
          </div>
          <button onClick={() => setShowStockModal(true)} className="bg-white/20 hover:bg-white/30 px-5 py-2.5 rounded-xl flex items-center gap-2 self-start"><Package size={18} /> Gérer le stock</button>
        </div>
      </div>

      <div className="flex gap-2 mb-6 border-b">
        <button onClick={() => setActiveTab('info')} className={`px-5 py-2.5 rounded-t-xl transition ${activeTab === 'info' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Statistiques</button>
        <button onClick={() => setActiveTab('history')} className={`px-5 py-2.5 rounded-t-xl transition ${activeTab === 'history' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Mouvements</button>
        <button onClick={() => setActiveTab('buyers')} className={`px-5 py-2.5 rounded-t-xl transition ${activeTab === 'buyers' ? 'bg-white text-blue-600 border-b-2 border-blue-600' : 'text-gray-500'}`}>Acheteurs</button>
      </div>

      {activeTab === 'info' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statsCards.map((stat, idx) => (
            <div key={idx} className={`bg-gradient-to-r ${stat.color} rounded-xl p-4 text-white shadow-md`}>
              <div className="flex justify-between"><div><p className="text-white/80 text-sm">{stat.label}</p><p className="text-xl font-bold mt-1">{stat.value}</p></div><stat.icon size={24} className="text-white/50" /></div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {movements.length === 0 ? <div className="text-center py-12 text-gray-400">Aucun mouvement</div> : (
            <table className="w-full"><thead className="bg-gray-50"><tr><th className="p-3">Date</th><th>Motif</th><th className="text-right">Quantité</th><th>Description</th><th>Photo</th></tr></thead>
            <tbody>{movements.map(m => (
              <tr key={m.id} className="border-t"><td className="p-3">{new Date(m.movementDate).toLocaleString()}</td><td>{m.reason}</td><td className="text-right font-bold" style={{color: m.quantity>0?'green':'red'}}>{m.quantity>0 ? `+${m.quantity}` : m.quantity}</td><td>{m.description || '-'}</td><td>{m.imageUrl && <img src={m.imageUrl} className="w-10 h-10 object-cover rounded" />}</td></tr>
            ))}</tbody></table>
          )}
        </div>
      )}

      {activeTab === 'buyers' && (
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          {buyers.length === 0 ? <div className="text-center py-12 text-gray-400">Aucun acheteur</div> : (
            <table className="w-full"><thead className="bg-gray-50"><tr><th>Client</th><th>Contact</th><th className="text-right">Qté</th><th className="text-right">Total</th><th>Statut</th></tr></thead>
            <tbody>{buyers.map((b,i)=>(
              <tr key={i} className="border-t"><td className="p-3">{b.clientName}</td><td>{b.email || b.phone}</td><td className="text-right">{b.quantity}</td><td className="text-right font-bold">{formatPrice(b.total)}</td><td>{b.status === 'completed' ? 'Payé' : 'Dette'}</td></tr>
            ))}</tbody></table>
          )}
        </div>
      )}

      {showStockModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6">
            <div className="flex justify-between mb-4"><h2 className="text-xl font-bold">Gérer le stock</h2><button onClick={() => setShowStockModal(false)}><X /></button></div>
            <form onSubmit={handleStockUpdate} className="space-y-4">
              <div><label>Quantité</label><div className="flex gap-2"><button type="button" onClick={() => setStockMovement({...stockMovement, quantity: String((parseInt(stockMovement.quantity)||0)-1)})} className="p-2 bg-gray-200 rounded"><Minus size={16}/></button><input type="number" value={stockMovement.quantity} onChange={e=>setStockMovement({...stockMovement, quantity:e.target.value})} className="w-24 text-center border rounded" required /><button type="button" onClick={() => setStockMovement({...stockMovement, quantity: String((parseInt(stockMovement.quantity)||0)+1)})} className="p-2 bg-gray-200 rounded"><Plus size={16}/></button></div></div>
              <div><label>Motif</label><select value={stockMovement.reason} onChange={e=>setStockMovement({...stockMovement, reason:e.target.value})} className="w-full p-2 border rounded"><option value="">Sélectionner</option><option value="achat">Achat</option><option value="perte">Perte</option><option value="ajustement">Ajustement</option></select></div>
              <div><label>Description</label><textarea rows="2" value={stockMovement.description} onChange={e=>setStockMovement({...stockMovement, description:e.target.value})} className="w-full p-2 border rounded" /></div>
              <div><label>Photo</label><input type="file" accept="image/*" onChange={handleImageUpload} className="w-full p-2 border rounded"/>{previewImage && <img src={previewImage} className="mt-2 w-24 h-24 object-cover rounded"/>}</div>
              <div className="flex gap-3"><button type="submit" className="bg-blue-600 text-white py-2 rounded flex-1">Mettre à jour</button><button type="button" onClick={()=>setShowStockModal(false)} className="bg-gray-200 py-2 rounded flex-1">Annuler</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default ProductDetail;