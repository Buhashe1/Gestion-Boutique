import { useState, useEffect } from 'react';
import axios from 'axios';
import { FileText, Printer, Download, Package, Users, DollarSign, AlertCircle, Wallet, TrendingUp } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useCurrency } from '../hooks/useCurrency';

function Reports() {
  const [reportType, setReportType] = useState('sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    setStartDate(today);
    setEndDate(today);
  }, []);

  const fetchReport = async () => {
    setLoading(true);
    try {
      let rawData = [];
      if (reportType === 'sales') {
        const res = await axios.get('http://localhost:5000/api/sales');
        rawData = res.data;
        if (startDate && endDate) {
          const start = new Date(startDate);
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          rawData = rawData.filter(item => {
            const d = new Date(item.saleDate);
            return d >= start && d <= end;
          });
        }
      } else if (reportType === 'products') {
        const res = await axios.get('http://localhost:5000/api/products');
        rawData = res.data;
      } else if (reportType === 'clients') {
        const res = await axios.get('http://localhost:5000/api/clients');
        rawData = res.data;
      } else if (reportType === 'debts') {
        const res = await axios.get('http://localhost:5000/api/clients/debtors');
        rawData = res.data;
        if (startDate && endDate) {
          const start = new Date(startDate);
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          rawData = rawData.filter(item => {
            const d = new Date(item.saleDate);
            return d >= start && d <= end;
          });
        }
      } else if (reportType === 'expenses') {
        const res = await axios.get('http://localhost:5000/api/expenses');
        rawData = res.data;
        if (startDate && endDate) {
          const start = new Date(startDate);
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          rawData = rawData.filter(item => {
            const d = new Date(item.expenseDate);
            return d >= start && d <= end;
          });
        }
      }
      setData(Array.isArray(rawData) ? rawData : []);
    } catch (error) {
      console.error(error);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate) fetchReport();
  }, [reportType, startDate, endDate]);

  // Export Excel
  const exportToExcel = () => {
    if (data.length === 0) {
      alert('Aucune donnée à exporter');
      return;
    }
    const worksheet = XLSX.utils.json_to_sheet(data.map(item => {
      if (reportType === 'sales') {
        return {
          Date: new Date(item.saleDate).toLocaleDateString(),
          Client: item.client?.name || '-',
          Total: Number(item.totalAmount),
          Payé: Number(item.paidAmount),
          Statut: item.status === 'completed' ? 'Payé' : 'Dette'
        };
      } else if (reportType === 'products') {
        return {
          Nom: item.name,
          Prix: Number(item.price),
          Stock: item.stockQuantity
        };
      } else if (reportType === 'clients') {
        return {
          Nom: item.name,
          Email: item.email || '-',
          Téléphone: item.phone || '-',
          Adresse: item.address || '-'
        };
      } else if (reportType === 'debts') {
        return {
          Client: item.name,
          Contact: item.phone || item.email || '-',
          Dette: item.debtAmount,
          DateVente: new Date(item.saleDate).toLocaleDateString()
        };
      } else if (reportType === 'expenses') {
        return {
          Date: new Date(item.expenseDate).toLocaleDateString(),
          Titre: item.title,
          Description: item.description || '-',
          Montant: Number(item.amount)
        };
      }
      return item;
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `Rapport_${reportType}`);
    XLSX.writeFile(workbook, `rapport_${reportType}_${startDate}_${endDate}.xlsx`);
  };

  // Impression (corrigée)
  const printReport = () => {
    if (data.length === 0) {
      alert('Aucune donnée à imprimer');
      return;
    }

    const reportNames = {
      sales: 'DES VENTES',
      products: 'DES PRODUITS',
      clients: 'DES CLIENTS',
      debts: 'DES DETTES',
      expenses: 'DES DÉPENSES'
    };

    const totalAmount = (reportType === 'sales' || reportType === 'expenses')
      ? data.reduce((sum, item) => sum + (reportType === 'sales' ? Number(item.totalAmount) : Number(item.amount)), 0)
      : 0;

    // Construction du tableau HTML
    let tableRows = '';
    data.forEach(item => {
      if (reportType === 'sales') {
        tableRows += `
          <tr>
            <td>${new Date(item.saleDate).toLocaleDateString()}</td>
            <td>${item.client?.name || '-'}</td>
            <td style="text-align:right">${formatPrice(item.totalAmount)}</td>
            <td style="text-align:right">${formatPrice(item.paidAmount)}</td>
            <td style="text-align:center">${item.status === 'completed' ? 'Payé' : 'Dette'}</td>
          </tr>
        `;
      } else if (reportType === 'products') {
        tableRows += `
          <tr>
            <td>${item.name || '-'}</td>
            <td style="text-align:right">${formatPrice(item.price)}</td>
            <td style="text-align:right">${item.stockQuantity || 0}</td>
          </tr>
        `;
      } else if (reportType === 'clients') {
        tableRows += `
          <tr>
            <td>${item.name || '-'}</td>
            <td>${item.email || '-'}</td>
            <td>${item.phone || '-'}</td>
            <td>${item.address || '-'}</td>
          </tr>
        `;
      } else if (reportType === 'debts') {
        tableRows += `
          <tr>
            <td>${item.name || '-'}</td>
            <td>${item.phone || item.email || '-'}</td>
            <td style="text-align:right;color:#ef4444;font-weight:bold">${formatPrice(item.debtAmount)}</td>
            <td>${new Date(item.saleDate).toLocaleDateString()}</td>
          </tr>
        `;
      } else if (reportType === 'expenses') {
        tableRows += `
          <tr>
            <td>${new Date(item.expenseDate).toLocaleDateString()}</td>
            <td>${item.title || '-'}</td>
            <td>${item.description || '-'}</td>
            <td style="text-align:right;color:#ef4444;font-weight:bold">${formatPrice(item.amount)}</td>
          </tr>
        `;
      }
    });

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Rapport ${reportNames[reportType]} - GO-THINK</title>
          <meta charset="UTF-8">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Segoe UI', Arial, sans-serif;
              background: #f0f2f5;
              padding: 40px;
            }
            .report-container {
              max-width: 1200px;
              margin: 0 auto;
              background: white;
              border-radius: 20px;
              box-shadow: 0 20px 35px -8px rgba(0,0,0,0.15);
              overflow: hidden;
            }
            .header {
              background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
              padding: 30px;
              color: white;
              text-align: center;
            }
            .logo-icon {
              display: inline-block;
              width: 50px;
              height: 50px;
              background: linear-gradient(135deg, #3b82f6, #8b5cf6);
              border-radius: 12px;
              line-height: 50px;
              font-size: 22px;
              font-weight: bold;
              margin-bottom: 10px;
            }
            .logo { font-size: 28px; font-weight: bold; letter-spacing: 1px; }
            .subtitle { font-size: 12px; opacity: 0.8; margin-top: 5px; }
            .title { font-size: 24px; font-weight: bold; margin: 15px 0 10px; }
            .period { color: #cbd5e1; margin-top: 10px; }
            table {
              width: 100%;
              border-collapse: collapse;
              margin: 20px 0;
            }
            th {
              background: #f1f5f9;
              padding: 12px;
              text-align: left;
              font-weight: 600;
              color: #475569;
              border-bottom: 2px solid #e2e8f0;
            }
            td {
              padding: 10px 12px;
              border-bottom: 1px solid #e2e8f0;
              color: #334155;
            }
            .total-box {
              background: #f8fafc;
              padding: 20px 30px;
              text-align: right;
              border-top: 1px solid #e2e8f0;
            }
            .total-label {
              font-size: 16px;
              font-weight: 600;
              color: #1e293b;
            }
            .total-value {
              font-size: 20px;
              font-weight: 700;
              color: #3b82f6;
              margin-left: 15px;
            }
            .footer {
              text-align: center;
              padding: 20px;
              background: #f8fafc;
              color: #94a3b8;
              font-size: 12px;
              border-top: 1px solid #e2e8f0;
            }
            @media print {
              body {
                background: white;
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
              <div class="logo-icon">GT</div>
              <div class="logo">GO-THINK</div>
              <div class="subtitle">Solutions professionnelles pour commerçants</div>
              <div class="title">RAPPORT ${reportNames[reportType]}</div>
              <div class="period">Période: du ${startDate} au ${endDate}</div>
              <div class="period">Généré le ${new Date().toLocaleString()}</div>
            </div>
            <table>
              <thead>
                <tr>
                  ${reportType === 'sales' ? '<th>Date</th><th>Client</th><th>Total</th><th>Payé</th><th>Statut</th>' : ''}
                  ${reportType === 'products' ? '<th>Nom</th><th>Prix</th><th>Stock</th>' : ''}
                  ${reportType === 'clients' ? '<th>Nom</th><th>Email</th><th>Téléphone</th><th>Adresse</th>' : ''}
                  ${reportType === 'debts' ? '<th>Client</th><th>Contact</th><th>Dette</th><th>Date vente</th>' : ''}
                  ${reportType === 'expenses' ? '<th>Date</th><th>Titre</th><th>Description</th><th>Montant</th>' : ''}
                </tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
            ${(reportType === 'sales' || reportType === 'expenses') && data.length > 0 ? `
              <div class="total-box">
                <span class="total-label">TOTAL ${reportType === 'sales' ? 'DES VENTES' : 'DES DÉPENSES'} :</span>
                <span class="total-value">${formatPrice(totalAmount)}</span>
              </div>
            ` : ''}
            <div class="footer">
              <p>GO-THINK - Votre partenaire de confiance</p>
              <p>contact@gothink.com | +243 XX XXX XXXX</p>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const reportTypes = [
    { id: 'sales', name: 'Ventes', icon: DollarSign, color: 'from-blue-500 to-blue-600' },
    { id: 'products', name: 'Produits', icon: Package, color: 'from-emerald-500 to-emerald-600' },
    { id: 'clients', name: 'Clients', icon: Users, color: 'from-purple-500 to-purple-600' },
    { id: 'debts', name: 'Dettes', icon: AlertCircle, color: 'from-red-500 to-red-600' },
    { id: 'expenses', name: 'Dépenses', icon: Wallet, color: 'from-rose-500 to-rose-600' }
  ];

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-xl">
            <FileText className="text-white" size={28} />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Rapports</h1>
            <p className="text-gray-500 mt-1">Générez, exportez et imprimez des rapports professionnels</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
        {reportTypes.map(type => (
          <button
            key={type.id}
            onClick={() => setReportType(type.id)}
            className={`p-4 rounded-xl text-left transition-all duration-200 ${reportType === type.id ? `bg-gradient-to-r ${type.color} text-white shadow-lg` : 'bg-white border border-gray-200 text-gray-700 hover:shadow-md'}`}
          >
            <div className="flex items-center gap-3">
              <type.icon size={24} />
              <div>
                <p className="font-semibold">{type.name}</p>
                <p className={`text-xs ${reportType === type.id ? 'text-white/80' : 'text-gray-400'}`}>Rapport détaillé</p>
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex flex-wrap gap-4 mb-6 pb-6 border-b border-gray-100">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Date début</label>
            <input
              type="date"
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              className="p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Date fin</label>
            <input
              type="date"
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              className="p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-end gap-3">
            <button
              onClick={fetchReport}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
            >
              <Download size={18} /> Générer
            </button>
            <button
              onClick={exportToExcel}
              disabled={data.length === 0}
              className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${data.length > 0 ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
            >
              📎 Exporter Excel
            </button>
            <button
              onClick={printReport}
              disabled={data.length === 0}
              className={`px-4 py-2 rounded-lg transition flex items-center gap-2 ${data.length > 0 ? 'bg-gray-600 text-white hover:bg-gray-700' : 'bg-gray-300 text-gray-500 cursor-not-allowed'}`}
            >
              <Printer size={18} /> Imprimer
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  {reportType === 'sales' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Client</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Total</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Payé</th>
                      <th className="px-4 py-3 text-center text-sm font-semibold text-gray-600">Statut</th>
                    </>
                  )}
                  {reportType === 'products' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Nom</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Prix</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Stock</th>
                    </>
                  )}
                  {reportType === 'clients' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Nom</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Email</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Téléphone</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Adresse</th>
                    </>
                  )}
                  {reportType === 'debts' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Client</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Contact</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Dette</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date vente</th>
                    </>
                  )}
                  {reportType === 'expenses' && (
                    <>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Date</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Titre</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-gray-600">Description</th>
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Montant</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {data.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-gray-400">Aucune donnée pour cette période</td>
                  </tr>
                ) : (
                  data.map((item, idx) => (
                    <tr key={idx} className="border-t border-gray-100 hover:bg-gray-50">
                      {reportType === 'sales' && (
                        <>
                          <td className="px-4 py-3">{new Date(item.saleDate).toLocaleDateString()}</td>
                          <td className="px-4 py-3">{item.client?.name || '-'}</td>
                          <td className="px-4 py-3 text-right font-medium">{formatPrice(item.totalAmount)}</td>
                          <td className="px-4 py-3 text-right">{formatPrice(item.paidAmount)}</td>
                          <td className="px-4 py-3 text-center">
                            <span className={`px-2 py-1 rounded-full text-xs ${item.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                              {item.status === 'completed' ? 'Payé' : 'Dette'}
                            </span>
                          </td>
                        </>
                      )}
                      {reportType === 'products' && (
                        <>
                          <td className="px-4 py-3 font-medium">{item.name || '-'}</td>
                          <td className="px-4 py-3 text-right">{formatPrice(item.price)}</td>
                          <td className="px-4 py-3 text-right">{item.stockQuantity || 0}</td>
                        </>
                      )}
                      {reportType === 'clients' && (
                        <>
                          <td className="px-4 py-3 font-medium">{item.name || '-'}</td>
                          <td className="px-4 py-3">{item.email || '-'}</td>
                          <td className="px-4 py-3">{item.phone || '-'}</td>
                          <td className="px-4 py-3">{item.address || '-'}</td>
                        </>
                      )}
                      {reportType === 'debts' && (
                        <>
                          <td className="px-4 py-3 font-medium">{item.name || '-'}</td>
                          <td className="px-4 py-3">{item.phone || item.email || '-'}</td>
                          <td className="px-4 py-3 text-right text-red-600 font-bold">{formatPrice(item.debtAmount)}</td>
                          <td className="px-4 py-3">{new Date(item.saleDate).toLocaleDateString()}</td>
                        </>
                      )}
                      {reportType === 'expenses' && (
                        <>
                          <td className="px-4 py-3">{new Date(item.expenseDate).toLocaleDateString()}</td>
                          <td className="px-4 py-3 font-medium">{item.title || '-'}</td>
                          <td className="px-4 py-3">{item.description || '-'}</td>
                          <td className="px-4 py-3 text-right text-red-600 font-bold">{formatPrice(item.amount)}</td>
                        </>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            {(reportType === 'sales' || reportType === 'expenses') && data.length > 0 && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg text-right">
                <span className="font-semibold text-gray-700">
                  TOTAL {reportType === 'sales' ? 'DES VENTES' : 'DES DÉPENSES'} : 
                </span>
                <span className="ml-3 font-bold text-blue-600 text-lg">
                  {formatPrice(data.reduce((sum, item) => sum + (reportType === 'sales' ? Number(item.totalAmount) : Number(item.amount)), 0))}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
export default Reports;