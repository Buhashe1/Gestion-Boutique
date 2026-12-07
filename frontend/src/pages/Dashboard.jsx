import { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  TrendingUp, Calendar, DollarSign, AlertCircle, 
  Package, Users, Wallet, ChevronRight 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { useCurrency } from '../hooks/useCurrency';

function Dashboard() {
  const [stats, setStats] = useState({
    dayRevenue: 0, weekRevenue: 0, monthRevenue: 0, yearRevenue: 0,
    debtors: [], bestProducts: [], worstProducts: [], monthlyRevenue: []
  });
  const [loading, setLoading] = useState(true);
  const { formatPrice } = useCurrency();

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [day, week, month, year, debt, best, worst, monthly] = await Promise.all([
          axios.get('http://localhost:5000/api/sales/revenue?period=day'),
          axios.get('http://localhost:5000/api/sales/revenue?period=week'),
          axios.get('http://localhost:5000/api/sales/revenue?period=month'),
          axios.get('http://localhost:5000/api/sales/revenue?period=year'),
          axios.get('http://localhost:5000/api/clients/debtors'),
          axios.get('http://localhost:5000/api/stats/best-selling?period=month'),
          axios.get('http://localhost:5000/api/stats/worst-selling'),
          axios.get('http://localhost:5000/api/stats/monthly-revenue')
        ]);
        setStats({
          dayRevenue: day.data.revenue,
          weekRevenue: week.data.revenue,
          monthRevenue: month.data.revenue,
          yearRevenue: year.data.revenue,
          debtors: debt.data,
          bestProducts: best.data,
          worstProducts: worst.data,
          monthlyRevenue: monthly.data,
        });
      } catch (error) { console.error(error); } finally { setLoading(false); }
    };
    fetchAll();
  }, []);

  if (loading) return (
    <div className="flex justify-center items-center h-96">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  );

  const revenueCards = [
    { title: "Aujourd'hui", value: stats.dayRevenue, icon: Calendar, color: "from-blue-500 to-blue-600", iconColor: "bg-blue-500" },
    { title: "Cette semaine", value: stats.weekRevenue, icon: TrendingUp, color: "from-emerald-500 to-emerald-600", iconColor: "bg-emerald-500" },
    { title: "Ce mois", value: stats.monthRevenue, icon: DollarSign, color: "from-amber-500 to-amber-600", iconColor: "bg-amber-500" },
    { title: "Cette année", value: stats.yearRevenue, icon: TrendingUp, color: "from-purple-500 to-purple-600", iconColor: "bg-purple-500" }
  ];

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div>
        <h1 className="text-3xl font-bold text-gray-800">Tableau de bord</h1>
        <p className="text-gray-500 mt-1">Vue d'ensemble de votre activité commerciale</p>
      </div>

      {/* Cartes de revenus */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {revenueCards.map((card, idx) => (
          <div key={idx} className={`bg-gradient-to-r ${card.color} rounded-2xl shadow-lg p-6 text-white transform hover:scale-105 transition-all duration-300`}>
            <div className="flex justify-between items-start">
              <div>
                <p className="text-white/80 text-sm font-medium">{card.title}</p>
                <p className="text-3xl font-bold mt-2">{formatPrice(card.value)}</p>
              </div>
              <div className={`p-3 rounded-xl bg-white/20`}>
                <card.icon size={24} className="text-white" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Graphiques */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <TrendingUp className="text-blue-600" size={20} />
            </div>
            <h2 className="text-lg font-bold text-gray-800">Évolution du CA mensuel</h2>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={stats.monthlyRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis dataKey="month" stroke="#9CA3AF" />
              <YAxis tickFormatter={(v) => formatPrice(v)} />
              <Tooltip formatter={(v) => formatPrice(v)} />
              <Bar dataKey="revenue" fill="#3B82F6" radius={[8,8,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-emerald-100 rounded-lg">
              <Package className="text-emerald-600" size={20} />
            </div>
            <h2 className="text-lg font-bold text-gray-800">Top 5 produits du mois</h2>
          </div>
          <div className="space-y-3">
            {stats.bestProducts.length === 0 ? (
              <p className="text-gray-400 text-center py-8">Aucune vente ce mois</p>
            ) : (
              stats.bestProducts.map((p, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl">
                  <div className="flex items-center gap-4">
                    <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center text-white font-bold">
                      {i+1}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{p.name}</p>
                      <p className="text-sm text-gray-500">{p.quantity} unités vendues</p>
                    </div>
                  </div>
                  <p className="font-bold text-emerald-600">{formatPrice(p.revenue)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tableau des clients débiteurs */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">
        <div className="px-6 py-4 bg-gradient-to-r from-red-50 to-rose-50 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <AlertCircle className="text-red-500" size={20} />
            <h2 className="text-lg font-bold text-gray-800">Clients avec dettes</h2>
          </div>
        </div>
        {stats.debtors.length === 0 ? (
          <div className="text-center py-12">
            <AlertCircle size={48} className="mx-auto text-green-300 mb-3" />
            <p className="text-gray-400">Aucun client débiteur</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Client</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Contact</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-600">Dette</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-600">Date vente</th>
                  <th className="px-6 py-4 text-center text-sm font-semibold text-gray-600"></th>
                </tr>
              </thead>
              <tbody>
                {stats.debtors.map((d, i) => (
                  <tr key={i} className="border-t border-gray-100 hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-medium text-gray-800">{d.name}</td>
                    <td className="px-6 py-4 text-gray-500">{d.phone || d.email || '-'}</td>
                    <td className="px-6 py-4 text-right text-red-600 font-bold">{formatPrice(d.debtAmount)}</td>
                    <td className="px-6 py-4 text-gray-500">{new Date(d.saleDate).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-center">
                      <button className="text-blue-600 hover:text-blue-700 flex items-center gap-1 text-sm">
                        Voir <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;