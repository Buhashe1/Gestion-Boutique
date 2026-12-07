import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { ShoppingBag, Plus, Minus, Trash2, Truck, Package, CreditCard, Receipt } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Purchases() {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const preselectedSupplier = params.get('supplier');
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState(preselectedSupplier || '');
  const [cart, setCart] = useState([]);
  const [paidAmount, setPaidAmount] = useState(0);
  const [notes, setNotes] = useState('');
  const [success, setSuccess] = useState('');
  const { formatPrice } = useCurrency();

  useEffect(() => {
    axios.get('http://localhost:5000/api/products').then(res => setProducts(res.data));
    axios.get('http://localhost:5000/api/suppliers').then(res => setSuppliers(res.data));
  }, []);

  const addToCart = (product) => {
    const existing = cart.find(i => i.productId === product.id);
    if (existing) setCart(cart.map(i => i.productId === product.id ? { ...i, quantity: i.quantity+1 } : i));
    else setCart([...cart, { productId: product.id, quantity: 1, product, unitPrice: Number(product.price) }]);
  };
  const updateQty = (idx, qty) => { if (qty<1) return; const newCart = [...cart]; newCart[idx].quantity = qty; setCart(newCart); };
  const updatePrice = (idx, price) => { const newCart = [...cart]; newCart[idx].unitPrice = price; setCart(newCart); };
  const removeItem = (idx) => setCart(cart.filter((_,i)=>i!==idx));
  const total = cart.reduce((s,i)=> s + i.unitPrice * i.quantity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSupplier) { alert('Choisissez un fournisseur'); return; }
    if (cart.length===0) { alert('Ajoutez des produits'); return; }
    try {
      await axios.post('http://localhost:5000/api/purchases', { supplierId: selectedSupplier, items: cart.map(i=>({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })), paidAmount, notes });
      setSuccess('Achat enregistré !');
      setCart([]); setSelectedSupplier(''); setPaidAmount(0); setNotes('');
      setTimeout(()=>setSuccess(''),3000);
      const res = await axios.get('http://localhost:5000/api/products');
      setProducts(res.data);
    } catch(err) { alert('Erreur'); }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2"><ShoppingBag className="text-blue-600"/> Nouvel achat</h1>
      {success && <div className="bg-green-100 p-3 rounded mb-4">{success}</div>}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white p-4 rounded shadow"><h2 className="font-bold mb-2">Fournisseur</h2><select value={selectedSupplier} onChange={e=>setSelectedSupplier(e.target.value)} className="w-full p-2 border rounded"><option value="">Choisir</option>{suppliers.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div className="bg-white p-4 rounded shadow"><h2 className="font-bold mb-2">Produits</h2><div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-96 overflow-auto">{products.map(p=><button key={p.id} onClick={()=>addToCart(p)} className="bg-gray-100 p-2 rounded text-left"><p className="font-medium">{p.name}</p><p className="text-sm text-blue-600">{formatPrice(p.price)}</p><p className="text-xs">Stock: {p.stockQuantity}</p></button>)}</div></div>
        </div>
        <div className="bg-white p-4 rounded shadow sticky top-6">
          <h2 className="font-bold mb-3">Panier d'achat</h2>
          {cart.length===0? <p className="text-gray-400">Vide</p> : <>
            <div className="space-y-2 max-h-80 overflow-auto mb-4">{cart.map((item,idx)=>(
              <div key={idx} className="border-b pb-2"><p><strong>{item.product.name}</strong></p><div className="flex justify-between items-center mt-1"><div className="flex gap-2"><button onClick={()=>updateQty(idx, item.quantity-1)} className="px-2 bg-gray-200 rounded">-</button><span>{item.quantity}</span><button onClick={()=>updateQty(idx, item.quantity+1)} className="px-2 bg-gray-200 rounded">+</button></div><input type="number" step="0.01" value={item.unitPrice} onChange={e=>updatePrice(idx, parseFloat(e.target.value))} className="w-24 border rounded px-1" /><button onClick={()=>removeItem(idx)} className="text-red-500">🗑️</button></div></div>
            ))}</div>
            <div className="border-t pt-2"><div className="flex justify-between"><span>Total</span><span className="font-bold">{formatPrice(total)}</span></div><div className="mt-2"><label>Payé</label><input type="number" value={paidAmount} onChange={e=>setPaidAmount(parseFloat(e.target.value)||0)} className="w-full p-2 border rounded" /></div><div><label>Notes</label><textarea rows="2" className="w-full p-2 border rounded" value={notes} onChange={e=>setNotes(e.target.value)} /></div><button onClick={handleSubmit} className="w-full mt-4 bg-green-600 text-white py-2 rounded">Valider l'achat</button></div>
          </>}
        </div>
      </div>
    </div>
  );
}
export default Purchases;