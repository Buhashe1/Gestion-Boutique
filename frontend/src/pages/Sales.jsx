import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ShoppingCart, Plus, Minus, Trash2, User, Package, 
  CreditCard, Receipt, DollarSign, Printer, FileText, 
  AlertCircle, CheckCircle, MapPin, Phone
} from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Sales() {
  const location = useLocation();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState('');
  const [newClient, setNewClient] = useState({ name: '', address: '', phone: '' });
  const [cart, setCart] = useState([]);
  const [paidAmount, setPaidAmount] = useState(0);
  const [currencyMode, setCurrencyMode] = useState('USD');
  const [success, setSuccess] = useState('');
  const [showRecap, setShowRecap] = useState(false);
  const { formatPrice, exchangeRate, convertToUSD } = useCurrency();

  // Charger les produits et clients
  useEffect(() => {
    fetchProducts();
    fetchClients();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/products');
      setProducts(res.data);
    } catch (err) { console.error('Erreur chargement produits:', err); }
  };
  const fetchClients = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/clients');
      setClients(res.data);
    } catch (err) { console.error('Erreur chargement clients:', err); }
  };

  // Pré-remplir le panier si un productId est passé dans l'URL (ex: /sales?productId=5)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const productId = params.get('productId');
    if (productId && products.length > 0) {
      const product = products.find(p => p.id == productId);
      if (product && !cart.some(item => item.productId == productId)) {
        addToCart(product);
        // Option : retirer le paramètre de l'URL pour éviter un double ajout au rechargement
        navigate('/sales', { replace: true });
      }
    }
  }, [location.search, products]);

  const addToCart = (product) => {
    const existing = cart.find(item => item.productId === product.id);
    if (existing) {
      setCart(cart.map(item =>
        item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      setCart([...cart, { productId: product.id, quantity: 1, product }]);
    }
  };

  const updateQuantity = (idx, qty) => {
    if (qty < 1) return;
    const newCart = [...cart];
    newCart[idx].quantity = qty;
    setCart(newCart);
  };
  const removeFromCart = (idx) => setCart(cart.filter((_, i) => i !== idx));

  const total = cart.reduce((sum, item) => sum + (Number(item.product.price) * item.quantity), 0);
  const paidAmountUSD = convertToUSD(paidAmount, currencyMode);
  const remaining = total - paidAmountUSD;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Ajoutez des produits au panier');
      return;
    }
    if (!selectedClient && !newClient.name) {
      alert('Choisissez un client');
      return;
    }
    try {
      const res = await axios.post('http://localhost:5000/api/sales', {
        clientId: selectedClient || null,
        clientData: selectedClient ? null : newClient,
        items: cart.map(item => ({ productId: item.productId, quantity: item.quantity })),
        paidAmount: paidAmountUSD
      });
      setSuccess('Vente enregistrée avec succès !');
      printInvoiceAfterSale(cart, paidAmountUSD, total, remaining);
      setCart([]);
      setSelectedClient('');
      setNewClient({ name: '', address: '', phone: '' });
      setPaidAmount(0);
      setTimeout(() => setSuccess(''), 4000);
      fetchProducts(); // recharger les stocks
    } catch (err) {
      alert('Erreur lors de l\'enregistrement');
    }
  };

  const printInvoiceAfterSale = (cartItems, paid, totalAmount, rest) => {
    let clientName = '';
    let clientAddress = '';
    let clientPhone = '';
    if (selectedClient) {
      const client = clients.find(c => c.id == selectedClient);
      if (client) {
        clientName = client.name;
        clientAddress = client.address || '';
        clientPhone = client.phone || '';
      }
    } else {
      clientName = newClient.name || 'Client non renseigné';
      clientAddress = newClient.address || '';
      clientPhone = newClient.phone || '';
    }
    // Le code HTML de la facture (identique à celui utilisé précédemment) – je le garde court pour la lisibilité
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>Facture GO-THINK</title><style>
          body { font-family: Arial, sans-serif; margin: 40px; }
          .header { text-align: center; margin-bottom: 30px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          .total { text-align: right; margin-top: 20px; }
        </style></head>
        <body>
          <div class="header"><h1>GO-THINK</h1><p>Facture N° ${Date.now()}</p><p>Date: ${new Date().toLocaleDateString()}</p></div>
          <div><strong>Client :</strong> ${clientName}<br/>${clientAddress}<br/>${clientPhone}</div>
          <table>
            <thead><tr><th>Produit</th><th>Qté</th><th>Prix unit.</th><th>Total</th></tr></thead>
            <tbody>${cartItems.map(item => `<tr><td>${item.product.name}</td><td>${item.quantity}</td><td>${formatPrice(Number(item.product.price))}</td><td>${formatPrice(Number(item.product.price) * item.quantity)}</td></tr>`).join('')}</tbody>
          </table>
          <div class="total"><p>Total: ${formatPrice(totalAmount)}</p><p>Payé: ${formatPrice(paid)}</p>${rest > 0 ? `<p>Reste à payer: ${formatPrice(rest)}</p>` : '<p>✅ Payé intégralement</p>'}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const displayAmount = (amountUSD) => {
    if (currencyMode === 'CDF') return `${(amountUSD * exchangeRate).toLocaleString()} FC`;
    return `${amountUSD.toLocaleString()} $`;
  };

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold flex items-center gap-2"><ShoppingCart className="text-orange-600" /> Nouvelle vente</h1>
        <p className="text-gray-500">Enregistrez une transaction rapidement</p>
      </div>
      {success && <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">{success}</div>}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Colonne gauche */}
        <div className="lg:col-span-2 space-y-6">
          {/* Client */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2"><User size={18} /> Informations client</h2>
            <select value={selectedClient} onChange={e => setSelectedClient(e.target.value)} className="w-full p-3 border rounded-xl mb-4">
              <option value="">➕ Nouveau client</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            {!selectedClient && (
              <div className="space-y-3">
                <input type="text" placeholder="Nom complet" className="w-full p-3 border rounded-xl" value={newClient.name} onChange={e => setNewClient({...newClient, name: e.target.value})} required />
                <input type="text" placeholder="Adresse" className="w-full p-3 border rounded-xl" value={newClient.address} onChange={e => setNewClient({...newClient, address: e.target.value})} />
                <input type="text" placeholder="Téléphone" className="w-full p-3 border rounded-xl" value={newClient.phone} onChange={e => setNewClient({...newClient, phone: e.target.value})} />
              </div>
            )}
          </div>
          {/* Produits */}
          <div className="bg-white rounded-2xl shadow-sm p-5">
            <h2 className="font-semibold mb-3 flex items-center gap-2"><Package size={18} /> Produits</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
              {products.map(p => (
                <button key={p.id} onClick={() => addToCart(p)} className="bg-gray-50 hover:bg-gray-100 p-3 rounded-xl text-left transition">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-blue-600 font-bold">{formatPrice(Number(p.price))}</p>
                  <p className="text-xs text-gray-400">Stock: {p.stockQuantity}</p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panier */}
        <div className="bg-white rounded-2xl shadow-lg p-5 sticky top-6 h-fit">
          <h2 className="font-bold text-lg mb-3 flex items-center gap-2"><Receipt size={18} /> Panier</h2>
          {cart.length === 0 ? (
            <div className="text-center py-8 text-gray-400"><ShoppingCart size={48} className="mx-auto mb-2" /><p>Panier vide</p></div>
          ) : (
            <>
              <div className="space-y-3 max-h-80 overflow-y-auto mb-4">
                {cart.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                    <div><p className="font-medium">{item.product.name}</p><p className="text-xs text-gray-500">{formatPrice(Number(item.product.price))} x {item.quantity}</p></div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => updateQuantity(idx, item.quantity-1)} className="p-1 bg-gray-200 rounded"><Minus size={14}/></button>
                      <span>{item.quantity}</span>
                      <button onClick={() => updateQuantity(idx, item.quantity+1)} className="p-1 bg-gray-200 rounded"><Plus size={14}/></button>
                      <button onClick={() => removeFromCart(idx)} className="text-red-500"><Trash2 size={16}/></button>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => setShowRecap(!showRecap)} className="text-sm text-blue-600 mb-2">{showRecap ? 'Masquer' : 'Voir'} le détail</button>
              {showRecap && (
                <div className="bg-gray-50 rounded p-2 mb-3 text-sm">
                  <table className="w-full"><thead><tr><th>Produit</th><th className="text-right">Qté</th><th className="text-right">Total</th></tr></thead>
                  <tbody>{cart.map((item, idx) => (<tr key={idx}><td>{item.product.name}</td><td className="text-right">{item.quantity}</td><td className="text-right">{formatPrice(Number(item.product.price) * item.quantity)}</td></tr>))}</tbody>
                  </table>
                </div>
              )}
              <div className="border-t pt-3 space-y-3">
                <div className="flex justify-between"><span className="font-bold">Total</span><span className="text-xl font-bold">{formatPrice(total)}</span></div>
                <div><label className="text-sm">Devise</label><select value={currencyMode} onChange={e => setCurrencyMode(e.target.value)} className="w-full p-2 border rounded"><option value="USD">USD</option><option value="CDF">CDF</option></select></div>
                <div><label className="text-sm">Montant reçu</label><input type="number" value={paidAmount} onChange={e => setPaidAmount(parseFloat(e.target.value)||0)} className="w-full p-2 border rounded" placeholder="0" /><p className="text-xs text-gray-400">Soit {displayAmount(paidAmountUSD)}</p></div>
                {remaining > 0 && <div className="p-2 bg-red-50 text-red-700 rounded">Reste à payer: {formatPrice(remaining)}</div>}
                {remaining === 0 && total > 0 && <div className="p-2 bg-green-50 text-green-700 rounded">✅ Payé intégralement - Dette 0</div>}
                <button onClick={handleSubmit} className="w-full bg-green-600 text-white py-3 rounded-xl hover:bg-green-700">Valider la vente</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
export default Sales;