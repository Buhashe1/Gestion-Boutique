import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Package, Plus, Search, Trash2, ShoppingCart } from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function Products() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '', description: '', imageUrl: '', price: '', stockQuantity: '', supplierId: ''
  });
  const [imagePreview, setImagePreview] = useState('');
  const { formatPrice } = useCurrency();

  // Charger les produits et fournisseurs
  const fetchProducts = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/products');
      setProducts(res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };
  const fetchSuppliers = async () => {
    try {
      const res = await axios.get('http://localhost:5000/api/suppliers');
      setSuppliers(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    fetchProducts();
    fetchSuppliers();
  }, []);

  // Upload de l'image vers le backend
  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setUploadingImage(true);
    const formData = new FormData();
    formData.append('image', file);
    try {
      const res = await axios.post('http://localhost:5000/api/upload', formData);
      setNewProduct({ ...newProduct, imageUrl: res.data.imageUrl });
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'upload de l'image");
    } finally {
      setUploadingImage(false);
    }
  };

  // Création produit
  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:5000/api/products', {
        name: newProduct.name,
        description: newProduct.description,
        imageUrl: newProduct.imageUrl,
        price: parseFloat(newProduct.price),
        stockQuantity: parseInt(newProduct.stockQuantity) || 0,
        supplierId: newProduct.supplierId || null
      });
      setShowModal(false);
      setNewProduct({ name: '', description: '', imageUrl: '', price: '', stockQuantity: '', supplierId: '' });
      setImagePreview('');
      fetchProducts();
    } catch (err) { alert('Erreur lors de la création'); }
  };

  // Suppression produit
  const handleDelete = async (id, name) => {
    if (window.confirm(`⚠️ Supprimer "${name}" ?`)) {
      try {
        await axios.delete(`http://localhost:5000/api/products/${id}`);
        fetchProducts();
      } catch (err) { alert('Erreur lors de la suppression'); }
    }
  };

  // Vendre directement le produit
  const handleSell = (productId) => {
    navigate(`/sales?productId=${productId}`);
  };

  const filtered = products.filter(p => p.name.toLowerCase().includes(search.toLowerCase()));

  if (loading) return <div className="flex justify-center items-center h-96"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div></div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Package className="text-blue-600" /> Produits</h1>
        <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg">+ Nouveau produit</button>
      </div>

      {/* Barre de recherche */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-3 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Rechercher un produit..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full p-3 pl-10 border rounded-lg"
        />
      </div>

      {/* Grille produit (style Amazon) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filtered.map(product => (
          <div key={product.id} className="bg-white rounded-xl shadow-md hover:shadow-xl transition duration-300 overflow-hidden flex flex-col">
            {/* Image avec effet zoom */}
            <Link to={`/products/${product.id}`} className="block bg-gray-100 h-48 overflow-hidden">
              {product.imageUrl ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Package size={48} className="text-gray-400" />
                </div>
              )}
            </Link>
            {/* Infos produit */}
            <div className="p-4 flex flex-col flex-1">
              <Link to={`/products/${product.id}`}>
                <h2 className="font-semibold text-lg text-gray-800 hover:text-blue-600 line-clamp-2">{product.name}</h2>
              </Link>
              <p className="text-blue-600 font-bold text-xl mt-1">{formatPrice(Number(product.price))}</p>
              <div className="flex justify-between items-center mt-2">
                {product.stockQuantity > 0 ? (
                  <span className="text-green-600 text-sm font-medium">✓ En stock ({product.stockQuantity})</span>
                ) : (
                  <span className="text-red-500 text-sm font-medium">Rupture</span>
                )}
                {product.supplier && (
                  <span className="text-xs text-gray-400 truncate">{product.supplier.name}</span>
                )}
              </div>
              {/* Boutons */}
              <div className="flex gap-2 mt-4">
                <Link to={`/products/${product.id}`} className="flex-1 text-center bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200 transition">
                  Détails
                </Link>
                <button
                  onClick={() => handleSell(product.id)}
                  className="flex items-center justify-center gap-1 bg-green-600 text-white py-2 px-3 rounded-lg hover:bg-green-700 transition"
                  title="Vendre ce produit"
                >
                  <ShoppingCart size={16} /> Vendre
                </button>
                <button
                  onClick={() => handleDelete(product.id, product.name)}
                  className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal d'ajout de produit */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-96 max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">Nouveau produit</h2>
            <form onSubmit={handleCreate}>
              <input type="text" placeholder="Nom" className="w-full p-2 border rounded mb-3" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required />
              <textarea placeholder="Description" className="w-full p-2 border rounded mb-3" rows="2" value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />

              {/* Upload d'image */}
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">Photo du produit</label>
                <input type="file" accept="image/*" onChange={handleImageChange} className="w-full p-2 border rounded" />
                {uploadingImage && <p className="text-xs text-gray-500 mt-1">Upload en cours...</p>}
                {imagePreview && <img src={imagePreview} alt="aperçu" className="mt-2 w-24 h-24 object-cover rounded" />}
              </div>

              <input type="number" step="0.01" placeholder="Prix" className="w-full p-2 border rounded mb-3" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} required />
              <input type="number" placeholder="Stock initial" className="w-full p-2 border rounded mb-3" value={newProduct.stockQuantity} onChange={e => setNewProduct({...newProduct, stockQuantity: e.target.value})} />
              <select className="w-full p-2 border rounded mb-4" value={newProduct.supplierId} onChange={e => setNewProduct({...newProduct, supplierId: e.target.value})}>
                <option value="">Sélectionner un fournisseur</option>
                {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <div className="flex gap-3">
                <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded flex-1" disabled={uploadingImage}>Créer</button>
                <button type="button" onClick={() => setShowModal(false)} className="bg-gray-300 px-4 py-2 rounded flex-1">Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
export default Products;