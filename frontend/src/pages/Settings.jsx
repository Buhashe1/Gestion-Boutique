import { useState, useEffect } from 'react';
import axios from 'axios';
import { Settings, RefreshCw } from 'lucide-react';

function SettingsPage() {
  const [currency, setCurrency] = useState('USD');
  const [exchangeRate, setExchangeRate] = useState(2800);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    axios.get('http://localhost:5000/api/settings').then(res => {
      if (res.data.defaultCurrency) setCurrency(res.data.defaultCurrency);
      if (res.data.exchangeRate) setExchangeRate(parseFloat(res.data.exchangeRate));
      setLoading(false);
    }).catch(err => { console.error(err); setLoading(false); });
  }, []);

  const save = async () => {
    try {
      await axios.post('http://localhost:5000/api/settings', { key: 'defaultCurrency', value: currency });
      await axios.post('http://localhost:5000/api/settings', { key: 'exchangeRate', value: exchangeRate.toString() });
      setMessage('Paramètres enregistrés !');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) { setMessage('Erreur'); setTimeout(() => setMessage(''), 3000); }
  };

  if (loading) return <div className="text-center py-20">Chargement...</div>;

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2"><Settings className="text-blue-600" /> Paramètres</h1>
      {message && <div className="bg-green-100 text-green-700 p-3 rounded mb-4">{message}</div>}
      <div className="bg-white rounded shadow p-6 space-y-4">
        <div><label className="block mb-1">Devise</label><select value={currency} onChange={e => setCurrency(e.target.value)} className="w-full p-2 border rounded"><option value="USD">USD ($)</option><option value="CDF">Franc congolais (FC)</option></select></div>
        <div><label className="block mb-1">Taux (1 USD = ? CDF)</label><input type="number" value={exchangeRate} onChange={e => setExchangeRate(parseFloat(e.target.value))} className="w-full p-2 border rounded" /></div>
        <div className="bg-blue-50 p-3 rounded"><p className="text-sm text-blue-700">Exemple: 1 USD = {exchangeRate.toLocaleString()} CDF</p></div>
        <button onClick={save} className="w-full bg-blue-600 text-white py-2 rounded">Enregistrer</button>
      </div>
    </div>
  );
}

export default SettingsPage;