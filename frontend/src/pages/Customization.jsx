import { useState, useEffect } from 'react';
import axios from 'axios';
import { Palette, Image, Type, Save } from 'lucide-react';

function Customization() {
  const [shopName, setShopName] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#3b82f6');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/settings');
        if (res.data.shop_name) setShopName(res.data.shop_name);
        if (res.data.primary_color) setPrimaryColor(res.data.primary_color);
        if (res.data.logo_url) setLogoUrl(res.data.logo_url);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const uploadLogo = async (file) => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await axios.post('http://localhost:5000/api/upload', formData);
    return res.data.imageUrl;
  };

  const handleLogoChange = async (e) => {
    const file = e.target.files[0];
    if (file) {
      setLogoFile(file);
      const previewUrl = URL.createObjectURL(file);
      setLogoUrl(previewUrl);
    }
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      let finalLogoUrl = logoUrl;
      if (logoFile) {
        finalLogoUrl = await uploadLogo(logoFile);
        setLogoUrl(finalLogoUrl);
      }
      await axios.post('http://localhost:5000/api/settings', { key: 'shop_name', value: shopName });
      await axios.post('http://localhost:5000/api/settings', { key: 'primary_color', value: primaryColor });
      if (finalLogoUrl) await axios.post('http://localhost:5000/api/settings', { key: 'logo_url', value: finalLogoUrl });
      setMessage('✅ Personnalisation enregistrée !');
      setTimeout(() => setMessage(''), 3000);
      // Appliquer la couleur immédiatement
      document.documentElement.style.setProperty('--primary-color', primaryColor);
      // Recharger pour prendre en compte le nom et le logo partout
      window.location.reload();
    } catch (err) {
      setMessage('❌ Erreur lors de l’enregistrement');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center py-10">Chargement...</div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Palette className="text-purple-600" /> Personnalisation
        </h1>
        <p className="text-gray-500">Personnalisez l’apparence de votre application</p>
      </div>

      {message && (
        <div className="p-3 rounded mb-4 bg-green-100 text-green-700 border-l-4 border-green-500">
          {message}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-lg p-6 space-y-6">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Type size={16} className="inline mr-1" /> Nom de l’application
          </label>
          <input
            type="text"
            className="w-full p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            value={shopName}
            onChange={e => setShopName(e.target.value)}
            placeholder="Ma Boutique"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Palette size={16} className="inline mr-1" /> Couleur principale
          </label>
          <div className="flex items-center gap-4">
            <input
              type="color"
              value={primaryColor}
              onChange={e => setPrimaryColor(e.target.value)}
              className="w-12 h-10 rounded border cursor-pointer"
            />
            <input
              type="text"
              value={primaryColor}
              onChange={e => setPrimaryColor(e.target.value)}
              className="flex-1 p-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="mt-2 h-8 w-full rounded-lg transition-all" style={{ backgroundColor: primaryColor }}></div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Image size={16} className="inline mr-1" /> Logo
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
            className="w-full p-2 border border-gray-200 rounded-xl"
          />
          {logoUrl && (
            <div className="mt-3 flex justify-center">
              <img src={logoUrl} alt="Logo" className="h-16 w-auto object-contain border rounded-lg p-1 bg-white" />
            </div>
          )}
        </div>

        <button
          onClick={saveSettings}
          disabled={saving}
          className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-xl hover:from-blue-700 hover:to-blue-800 transition flex items-center justify-center gap-2 font-semibold shadow-md disabled:opacity-50"
        >
          <Save size={18} /> {saving ? 'Enregistrement...' : 'Enregistrer la personnalisation'}
        </button>
      </div>
    </div>
  );
}

export default Customization;