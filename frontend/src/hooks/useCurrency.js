import { useState, useEffect } from 'react';
import axios from 'axios';

export function useCurrency() {
  const [currency, setCurrency] = useState('USD');
  const [exchangeRate, setExchangeRate] = useState(2800);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get('http://localhost:5000/api/settings');
        if (res.data.defaultCurrency) setCurrency(res.data.defaultCurrency);
        if (res.data.exchangeRate) setExchangeRate(parseFloat(res.data.exchangeRate));
      } catch (error) {
        console.error('Erreur chargement paramètres:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const formatPrice = (amountUSD) => {
    // Évite les erreurs si amountUSD est null, undefined ou non numérique
    if (amountUSD === null || amountUSD === undefined || isNaN(Number(amountUSD))) {
      return currency === 'CDF' ? '0 FC' : '0 $';
    }
    const num = Number(amountUSD);
    if (currency === 'CDF') {
      return `${(num * exchangeRate).toLocaleString()} FC`;
    }
    return `${num.toLocaleString()} $`;
  };

  const convertToUSD = (amount, sourceCurrency) => {
    if (amount === null || amount === undefined || isNaN(Number(amount))) return 0;
    if (sourceCurrency === 'CDF') {
      return amount / exchangeRate;
    }
    return amount;
  };

  return { currency, exchangeRate, formatPrice, convertToUSD, loading };
}