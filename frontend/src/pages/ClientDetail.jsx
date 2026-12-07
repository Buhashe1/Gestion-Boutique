import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  ArrowLeft, Mail, Phone, MapPin, Package, 
  DollarSign, AlertCircle, Calendar, TrendingUp,
  User, CreditCard, ShoppingBag, CheckCircle, XCircle, Printer
} from 'lucide-react';
import { useCurrency } from '../hooks/useCurrency';

function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    axios.get(`http://localhost:5000/api/clients/${id}`)
      .then(res => { setClient(res.data); setLoading(false); })
      .catch(err => { console.error(err); setLoading(false); });
  }, [id]);

  // Impression professionnelle du rapport client
  const printClientReport = () => {
    if (!client) return;
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Rapport client - ${client.name}</title>
          <meta charset="UTF-8">
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: 'Segoe UI', 'Roboto', 'Helvetica Neue', Arial, sans-serif;
              background: #fff;
              padding: 40px;
              color: #1e293b;
            }
            .report-container {
              max-width: 1100px;
              margin: 0 auto;
              background: white;
              box-shadow: 0 20px 35px -12px rgba(0,0,0,0.1);
              border-radius: 16px;
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
              padding: 30px 40px;
              color: white;
              display: flex;
              justify-content: space-between;
              align-items: center;
              flex-wrap: wrap;
            }
            .logo h1 {
              font-size: 28px;
              font-weight: 700;
              letter-spacing: 1px;
            }
            .logo p {
              font-size: 12px;
              opacity: 0.8;
            }
            .title {
              text-align: right;
            }
            .title h2 {
              font-size: 24px;
              font-weight: 600;
              margin-bottom: 5px;
            }
            .title p {
              font-size: 13px;
              opacity: 0.8;
            }
            .client-section {
              background: #f8fafc;
              padding: 25px 40px;
              border-bottom: 1px solid #e2e8f0;
            }
            .client-section h3 {
              font-size: 14px;
              font-weight: 600;
              color: #64748b;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-bottom: 15px;
            }
            .client-details {
              display: flex;
              flex-wrap: wrap;
              gap: 30px;
            }
            .client-details p {
              margin: 5px 0;
              font-size: 14px;
            }
            .client-details strong {
              color: #0f172a;
            }
            .stats {
              display: flex;
              gap: 20px;
              margin: 25px 40px;
            }
            .stat-card {
              flex: 1;
              background: #f1f5f9;
              padding: 15px 20px;
              border-radius: 12px;
              text-align: center;
            }
            .stat-card .label {
              font-size: 12px;
              color: #475569;
              text-transform: uppercase;
            }
            .stat-card .value {
              font-size: 24px;
              font-weight: 700;
              margin-top: 5px;
            }
            .green { background: #dcfce7; color: #166534; }
            .red { background: #fee2e2; color: #991b1b; }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 0 40px 40px 40px;
              width: calc(100% - 80px);
            }
            th {
              background: #f1f5f9;
              padding: 12px;
              text-align: left;
              font-weight: 600;
              font-size: 13px;
              color: #475569;
              border-bottom: 2px solid #e2e8f0;
            }
            td {
              padding: 10px 12px;
              border-bottom: 1px solid #e2e8f0;
              font-size: 14px;
            }
            .footer {
              text-align: center;
              padding: 20px;
              background: #f8fafc;
              font-size: 11px;
              color: #94a3b8;
              border-top: 1px solid #e2e8f0;
            }
            @media print {
              body {
                padding: 0;
              }
              .report-container {
                box-shadow: none;
                border-radius: 0;
              }
            }
          </style>
        </head>
        <body>
          <div class="report-container">
            <div class="header">
              <div class="logo">
                <h1>GO-THINK</h1>
                <p>Solutions professionnelles pour commerçants</p>
              </div>
              <div class="title">
                <h2>RAPPORT CLIENT</h2>
                <p>N° ${client.id} | ${new Date().toLocaleDateString()}</p>
              </div>
            </div>
            
            <div class="client-section">
              <h3>Informations client</h3>
              <div class="client-details">
                <div>
                  <p><strong>Nom :</strong> ${client.name}</p>
                  <p><strong>Email :</strong> ${client.email || '-'}</p>
                </div>
                <div>
                  <p><strong>Téléphone :</strong> ${client.phone || '-'}</p>
                  <p><strong>Adresse :</strong> ${client.address || '-'}</p>
                </div>
                <div>
                  <p><strong>Date inscription :</strong> ${new Date(client.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>

            <div class="stats">
              <div class="stat-card green">
                <div class="label">Total dépensé</div>
                <div class="value">${formatPrice(client.totalSpent || 0)}</div>
              </div>
              <div class="stat-card ${client.totalDebt > 0 ? 'red' : 'green'}">
                <div class="label">Dette restante</div>
                <div class="value">${formatPrice(client.totalDebt || 0)}</div>
              </div>
              <div class="stat-card">
                <div class="label">Produit préféré</div>
                <div class="value">${client.favoriteProduct || '-'}</div>
              </div>
            </div>

            <h3 style="margin: 0 40px 15px 40px; font-size: 18px;">Historique des achats</h3>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Produit</th>
                  <th>Quantité</th>
                  <th>Prix unitaire</th>
                  <th>Total</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                ${client.sales?.map(sale => sale.items.map(item => `
                  <tr>
                    <td>${new Date(sale.saleDate).toLocaleDateString()}</td>
                    <td><strong>${item.product.name}</strong></td>
                    <td>${item.quantity}</td>
                    <td>${formatPrice(Number(item.unitPrice))}</td>
                    <td>${formatPrice(Number(item.subtotal))}</td>
                    <td>${sale.status === 'completed' ? '✅ Payé' : '⚠️ Dette'}</td>
                  </tr>
                `).join('')).join('')}
              </tbody>
            </table>

            <div class="footer">
              <p>Document généré automatiquement par GO-THINK</p>
              <p>Rue de la Paix, Kinshasa - contact@gothink.com - +243 XX XXX XXXX</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  if (loading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );
  if (!client) return (
    <div className="text-center py-20">
      <User size={48} className="mx-auto text-gray-400 mb-4" />
      <p className="text-gray-500">Client non trouvé</p>
    </div>
  );

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors">
          <ArrowLeft size={20} /> Retour
        </button>
        <button
          onClick={printClientReport}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-blue-700 transition shadow-md"
        >
          <Printer size={18} /> Imprimer le rapport client
        </button>
      </div>

      {/* Le reste de l'affichage à l'écran (identique à avant, inchangé) */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-700 rounded-2xl shadow-lg p-6 text-white mb-6">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-white/20 rounded-xl"><User size={32} className="text-white" /></div>
          <div><h1 className="text-2xl font-bold">{client.name}</h1><p className="text-purple-100 text-sm mt-1">Fiche client détaillée</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3 border border-gray-100">
          <div className="p-2 bg-blue-50 rounded-lg"><Mail className="text-blue-600" size={20} /></div>
          <div><p className="text-xs text-gray-400">Email</p><p className="font-medium">{client.email || 'Non renseigné'}</p></div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3 border border-gray-100">
          <div className="p-2 bg-green-50 rounded-lg"><Phone className="text-green-600" size={20} /></div>
          <div><p className="text-xs text-gray-400">Téléphone</p><p className="font-medium">{client.phone || 'Non renseigné'}</p></div>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-3 border border-gray-100">
          <div className="p-2 bg-orange-50 rounded-lg"><MapPin className="text-orange-600" size={20} /></div>
          <div><p className="text-xs text-gray-400">Adresse</p><p className="font-medium">{client.address || 'Non renseignée'}</p></div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl shadow-lg p-5 text-white">
          <div className="flex justify-between items-start">
            <div><p className="text-green-100 text-sm">Total dépensé</p><p className="text-2xl font-bold mt-1">{formatPrice(client.totalSpent || 0)}</p></div>
            <div className="p-2 bg-white/20 rounded-lg"><DollarSign size={24} className="text-white" /></div>
          </div>
        </div>
        <div className={`rounded-xl shadow-lg p-5 text-white ${(client.totalDebt || 0) > 0 ? 'bg-gradient-to-r from-red-500 to-rose-600' : 'bg-gradient-to-r from-emerald-500 to-green-600'}`}>
          <div className="flex justify-between items-start">
            <div><p className="text-white/80 text-sm">Dette restante</p><p className="text-2xl font-bold mt-1">{formatPrice(client.totalDebt || 0)}</p></div>
            <div className="p-2 bg-white/20 rounded-lg">{client.totalDebt > 0 ? <AlertCircle size={24} className="text-white" /> : <CheckCircle size={24} className="text-white" />}</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-gray-50 to-gray-100 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2"><ShoppingBag size={20} className="text-purple-600" /> Historique des achats</h2>
          <p className="text-sm text-gray-500 mt-1">Liste de tous les produits achetés par ce client</p>
        </div>
        {client.sales?.length === 0 ? (
          <div className="text-center py-12"><ShoppingBag size={48} className="mx-auto text-gray-300 mb-3" /><p className="text-gray-400">Aucun achat effectué</p></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-4 text-left text-sm font-semibold text-gray-600"><Calendar size={14} className="inline mr-1" /> Date</th>
                <th className="p-4 text-left text-sm font-semibold text-gray-600"><Package size={14} className="inline mr-1" /> Produit</th>
                <th className="p-4 text-right text-sm font-semibold text-gray-600"><TrendingUp size={14} className="inline mr-1" /> Quantité</th>
                <th className="p-4 text-right text-sm font-semibold text-gray-600"><DollarSign size={14} className="inline mr-1" /> Prix unit.</th>
                <th className="p-4 text-right text-sm font-semibold text-gray-600"><DollarSign size={14} className="inline mr-1" /> Total</th>
                <th className="p-4 text-center text-sm font-semibold text-gray-600">Statut</th>
              </tr></thead>
              <tbody>
                {client.sales?.map((sale) => sale.items.map((item, idx) => (
                  <tr key={idx} className="border-t border-gray-100 hover:bg-gray-50 transition">
                    <td className="p-4 text-gray-700">{new Date(sale.saleDate).toLocaleDateString()}</td>
                    <td className="p-4 font-medium text-gray-800">{item.product.name}</td>
                    <td className="p-4 text-right text-gray-700">{item.quantity}</td>
                    <td className="p-4 text-right text-gray-700">{formatPrice(Number(item.unitPrice))}</td>
                    <td className="p-4 text-right font-bold text-gray-800">{formatPrice(Number(item.subtotal))}</td>
                    <td className="p-4 text-center">
                      {sale.status === 'completed' ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm"><CheckCircle size={14} /> Payé - Dette 0</span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm"><XCircle size={14} /> Dette: {formatPrice(Number(sale.totalAmount) - Number(sale.paidAmount))}</span>
                      )}
                    </td>
                  </tr>
                )))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
export default ClientDetail;