
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const authAPI = {
  login: async (username, password) => {
    const response = await api.post("/login", { username, password });
    return response.data;
  },

  register: async (username, password) => {
    const response = await api.post("/register", { username, password });
    return response.data;
  },
};

export const portfolioAPI = {
  get: async () => {
    const response = await api.get("/portfolio");
    return response.data;
  },

  update: async (coin, coinData) => {
    const response = await api.put("/portfolio/update", {
      coin,
      coinData,
    });
    return response.data;
  },
};

export const riskAnalysisAPI = {
  get: async () => {
    await api.post("/paper-trading/account");

    const response = await api.get("/portfolio/risk-analysis");
    return response.data;
  },
};

export const watchlistAPI = {
  get: async () => {
    const response = await api.get("/watchlist");
    return response.data;
  },

  add: async (coin) => {
    const response = await api.put("/watchlist/add", { coin });
    return response.data;
  },

  remove: async (coin) => {
    const response = await api.put("/watchlist/remove", { coin });
    return response.data;
  },
};

export const paperTradingAPI = {
    getPortfolio: async () => {
        const response = await api.get(
            "/paper-trading/portfolio"
        );
        return response.data;
    },

    buy: async (coinId, amount) => {
        const response = await api.post(
            "/paper-trading/buy",
            { coinId, amount }
        );
        return response.data;
    },

    sell: async (coinId, quantity) => {
        const response = await api.post(
            "/paper-trading/sell",
            { coinId, quantity }
        );
        return response.data;
    },

    reset: async () => {
        const response = await api.post(
            "/paper-trading/reset"
        );
        return response.data;
    },
};

export const priceAlertsAPI = {
    getAll: async () => {
        const response = await api.get("/price-alerts");

        return response.data;
    },

    create: async (alertData) => {
        const response = await api.post(
            "/price-alerts",
            alertData
        );

        return response.data;
    },

    update: async (id, alertData) => {
        const response = await api.put(
            `/price-alerts/${id}`,
            alertData
        );

        return response.data;
    },

    delete: async (id) => {
        const response = await api.delete(
            `/price-alerts/${id}`
        );

        return response.data;
    },
};

export default api;
