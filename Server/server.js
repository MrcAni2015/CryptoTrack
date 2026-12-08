
const express = require("express");
const cors = require("cors");
const db = require("./db");
require("dotenv").config();

const jwt = require("jsonwebtoken");
const User = require("./models/Users");
const PriceAlert = require("./models/PriceAlert");

const {
    requestCoinGecko,
    getCacheStatus,
} = require("./services/coinGeckoService");

const {
    startPriceAlertScheduler,
} = require("./services/priceAlertScheduler");

const {
    getOrCreateAccount,
    buyCrypto,
    sellCrypto,
    resetPaperPortfolio,
    getPaperPortfolio,
} = require("./services/paperTradingService");

const {
    analyzePortfolioRisk,
} = require("./services/portfolioRiskService");

const PORT = process.env.PORT || 3000;
const app = express();

// CORS configuration
// Supports development, production preview and Vercel

app.use(
    cors({
        origin: [
            "http://localhost:5173",
            "http://localhost:4173",
            "https://cryptotrack-ultimez.vercel.app",
            process.env.CLIENT,
        ].filter(Boolean),
        credentials: true,
    })
);

app.use(express.json());

const passport = require("./auth");
app.use(passport.initialize());

// Server health check

app.get("/", (req, res) => {
    return res.send("API is running");
});

// User registration

app.post("/register", async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ username });

        if (user) {
            return res.status(400).json({
                Error: "User Already Exists",
            });
        }

        const newUser = new User({ username, password });
        const response = await newUser.save();

        return res.status(200).json({
            message: "User Registered Successfully",
        });
    } catch (err) {
        return res.status(500).json(err);
    }
});

// User login

app.post("/login", (req, res, next) => {
    passport.authenticate(
        "local",
        { session: false },
        (err, user, info) => {
            if (err) {
                return res.status(500).json({
                    error: "Authentication error",
                });
            }

            if (!user) {
                return res.status(400).json({
                    error: "Invalid credentials",
                });
            }

            const payload = {
                id: user._id,
                username: user.username,
            };

            const token = jwt.sign(
                payload,
                process.env.JWT_SECRET,
                {
                    expiresIn: "24h",
                }
            );

            res.status(200).json({
                message: "Login successful",
                token: token,
                user: {
                    id: user._id,
                    username: user.username,
                },
            });
        }
    )(req, res, next);
});

// Retrieve user watchlist

app.get(
    "/watchlist",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const userId = req.user._id;
            const user = await User.findById(userId);

            if (!user) {
                return res.status(404).json({
                    Error: "User not Found",
                });
            }

            return res.json({
                watchlist: user.watchlist,
            });
        } catch (err) {
            return res.status(500).json(err);
        }
    }
);

// Retrieve user portfolio

app.get(
    "/portfolio",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const userId = req.user._id;
            const user = await User.findById(userId);

            if (!user) {
                return res.status(404).json({
                    Error: "User not Found",
                });
            }

            return res.json(user.portfolio);
        } catch (err) {
            return res.status(500).json(err);
        }
    }
);

// Add cryptocurrency to watchlist

app.put(
    "/watchlist/add",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        const userId = req.user._id;
        const coin = req.body.coin;

        try {
            const user = await User.findByIdAndUpdate(
                userId,
                {
                    $addToSet: {
                        watchlist: coin,
                    },
                },
                { new: true }
            );

            if (!user) {
                return res.status(404).json({
                    Error: "User not Found",
                });
            }

            return res.status(200).json({
                watchlist: user.watchlist,
            });
        } catch (err) {
            return res.status(500).json(err.message);
        }
    }
);

// Remove cryptocurrency from watchlist

app.put(
    "/watchlist/remove",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        const userId = req.user._id;
        const coin = req.body.coin;

        try {
            const user = await User.findByIdAndUpdate(
                userId,
                {
                    $pull: {
                        watchlist: coin,
                    },
                },
                { new: true }
            );

            if (!user) {
                return res.status(404).json({
                    Error: "User not Found",
                });
            }

            return res.status(200).json({
                watchlist: user.watchlist,
            });
        } catch (err) {
            return res.status(500).json(err.message);
        }
    }
);

// Update investment portfolio

app.put(
    "/portfolio/update",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        const userId = req.user._id;
        const { coin, coinData } = req.body;

        try {
            if (
                !coin ||
                !coinData ||
                typeof coinData.totalInvestment !== "number" ||
                typeof coinData.coins !== "number"
            ) {
                return res.status(400).json({
                    error: "Invalid input data",
                });
            }

            const user = await User.findById(userId);

            if (!user) {
                return res.status(404).json({
                    error: "User not found",
                });
            }

            const portfolio = user.portfolio;
            const existingCoinData = portfolio.get(coin);

            if (existingCoinData) {
                const newCoins =
                    existingCoinData.coins + coinData.coins;

                if (coinData.coins < 0) {
                    const sellAmount = Math.abs(coinData.coins);
                    const ownedCoins = existingCoinData.coins;

                    if (sellAmount > ownedCoins) {
                        return res.status(400).json({
                            error: `Cannot sell ${sellAmount} coins. You only own ${ownedCoins} coins.`,
                        });
                    }
                }

                if (newCoins <= 0) {
                    portfolio.delete(coin);
                } else {
                    let newTotalInvestment;

                    if (coinData.coins < 0) {
                        const remainingRatio =
                            newCoins / existingCoinData.coins;

                        newTotalInvestment =
                            existingCoinData.totalInvestment *
                            remainingRatio;
                    } else {
                        newTotalInvestment =
                            existingCoinData.totalInvestment +
                            coinData.totalInvestment;
                    }

                    existingCoinData.totalInvestment =
                        newTotalInvestment;

                    existingCoinData.coins = newCoins;

                    portfolio.set(coin, existingCoinData);
                }
            } else {
                if (
                    coinData.totalInvestment > 0 &&
                    coinData.coins > 0
                ) {
                    portfolio.set(coin, coinData);
                } else if (coinData.coins < 0) {
                    return res.status(400).json({
                        error: "Cannot sell coins that are not in your portfolio",
                    });
                }
            }

            user.markModified("portfolio");

            const updatedUser = await user.save();

            return res.status(200).json(
                updatedUser.portfolio
            );
        } catch (err) {
            return res.status(500).json(err.message);
        }
    }
);

// Create a Paper Trading account

app.post(
    "/paper-trading/account",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const account = await getOrCreateAccount(
                req.user._id
            );

            return res.status(200).json({
                message: "Paper Trading account is ready",
                account,
            });
        } catch (err) {
            return res.status(500).json({
                error: "Unable to create Paper Trading account",
                details: err.message,
            });
        }
    }
);

// Retrieve Paper Trading account

app.get(
    "/paper-trading/account",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const account = await getOrCreateAccount(
                req.user._id
            );

            return res.status(200).json({
                account,
            });
        } catch (err) {
            return res.status(500).json({
                error: "Unable to retrieve Paper Trading account",
                details: err.message,
            });
        }
    }
);

// AI-Based Portfolio Risk Analysis

app.get(
    "/portfolio/risk-analysis",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            await getOrCreateAccount(req.user._id);

            const analysis = await analyzePortfolioRisk(
                req.user._id
            );

            return res.status(200).json({
                analysis,
            });
        } catch (err) {
            return res.status(500).json({
                error: "Unable to analyse portfolio risk",
                details: err.message,
            });
        }
    }
);

// Buy cryptocurrency using virtual balance

app.post(
    "/paper-trading/buy",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const { coinId, amount } = req.body;

            const result = await buyCrypto(
                req.user._id,
                coinId,
                amount
            );

            return res.status(200).json(result);
        } catch (err) {
            return res.status(400).json({
                error: "Purchase failed",
                details: err.message,
            });
        }
    }
);

// Sell cryptocurrency using Paper Trading

app.post(
    "/paper-trading/sell",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const { coinId, quantity } = req.body;

            const result = await sellCrypto(
                req.user._id,
                coinId,
                quantity
            );

            return res.status(200).json(result);
        } catch (err) {
            return res.status(400).json({
                error: "Sale failed",
                details: err.message,
            });
        }
    }
);

// Reset Paper Trading account

app.post(
    "/paper-trading/reset",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const result = await resetPaperPortfolio(
                req.user._id
            );

            return res.status(200).json(result);
        } catch (err) {
            return res.status(500).json({
                error: "Unable to reset Paper Trading account",
                details: err.message,
            });
        }
    }
);

// Retrieve Paper Trading portfolio

app.get(
    "/paper-trading/portfolio",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const portfolio = await getPaperPortfolio(
                req.user._id
            );

            return res.status(200).json(portfolio);
        } catch (err) {
            return res.status(500).json({
                error: "Unable to retrieve Paper Trading portfolio",
                details: err.message,
            });
        }
    }
);

const marketDataCache = new Map();
const CACHE_DURATION = 60000;

// Retrieve cryptocurrency market data

app.get("/market/coins", async (req, res) => {
    try {
        const url = new URL(
            "https://api.coingecko.com/api/v3/coins/markets"
        );

        // Market data configuration

        url.searchParams.set("vs_currency", "usd");
        url.searchParams.set("order", "market_cap_desc");
        url.searchParams.set("sparkline", "false");

        url.searchParams.set(
            "per_page",
            req.query.per_page || "100"
        );

        url.searchParams.set(
            "page",
            req.query.page || "1"
        );

        // Request specific cryptocurrencies

        if (req.query.ids) {
            url.searchParams.set(
                "ids",
                req.query.ids
            );
        }

        // Retrieve data through the central CoinGecko service

        const data = await requestCoinGecko(url, {
            cacheDuration: 60000,
        });

        // Validate market data

        if (!Array.isArray(data)) {
            throw new Error(
                "Invalid CoinGecko market data."
            );
        }

        return res.json(data);

    } catch (error) {
        console.error(
            "Market data error:",
            error.message
        );

        // Handle CoinGecko rate limits

        if (error.status === 429) {
            if (
                Number.isFinite(error.retryAfterMs) &&
                error.retryAfterMs > 0
            ) {
                res.set(
                    "Retry-After",
                    String(
                        Math.ceil(error.retryAfterMs / 1000)
                    )
                );
            }

            return res.status(429).json({
                error: "CoinGecko rate limit reached. Please try again later.",
                status: 429,
            });
        }

        // Handle other market data errors

        return res.status(502).json({
            error: "Unable to retrieve market data",
            details: error.message,
        });
    }
});

// Retrieve central market cache status

app.get("/market/cache-status", (req, res) => {
    return res.json(getCacheStatus());
});

// Create a price alert

app.post(
    "/price-alerts",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const {
                coinId,
                targetPrice,
                condition,
            } = req.body;

            if (
                typeof coinId !== "string" ||
                !/^[a-z0-9-]+$/i.test(coinId) ||
                typeof targetPrice !== "number" ||
                !Number.isFinite(targetPrice) ||
                targetPrice <= 0 ||
                !["ABOVE", "BELOW"].includes(condition)
            ) {
                return res.status(400).json({
                    error: "Invalid price alert details",
                });
            }

            const alert = await PriceAlert.create({
                userId: req.user._id,
                coinId,
                targetPrice,
                condition,
                currency: "GBP",
                isActive: true,
                isTriggered: false,
            });

            return res.status(201).json({
                message: "Price alert created successfully",
                alert,
            });

        } catch (err) {
            return res.status(500).json({
                error: "Unable to create price alert",
                details: err.message,
            });
        }
    }
);

// Retrieve user's price alerts

app.get(
    "/price-alerts",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const alerts = await PriceAlert.find({
                userId: req.user._id,
            }).sort({
                createdAt: -1,
            });

            return res.status(200).json({
                alerts,
            });

        } catch (err) {
            return res.status(500).json({
                error: "Unable to retrieve price alerts",
                details: err.message,
            });
        }
    }
);

// Update a price alert

app.put(
    "/price-alerts/:id",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            const {
                coinId,
                targetPrice,
                condition,
            } = req.body;

            // Validate alert ID

            if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
                return res.status(400).json({
                    error: "Invalid alert ID",
                });
            }

            // Validate alert details

            if (
                typeof coinId !== "string" ||
                !/^[a-z0-9-]+$/i.test(coinId) ||
                typeof targetPrice !== "number" ||
                !Number.isFinite(targetPrice) ||
                targetPrice <= 0 ||
                !["ABOVE", "BELOW"].includes(condition)
            ) {
                return res.status(400).json({
                    error: "Invalid price alert details",
                });
            }

            const alert = await PriceAlert.findOneAndUpdate(
                {
                    _id: req.params.id,
                    userId: req.user._id,
                },
                {
                    $set: {
                        coinId,
                        targetPrice,
                        condition,
                        isActive: true,
                        isTriggered: false,
                        triggeredAt: null,
                        triggeredPrice: null,
                    },
                },
                {
                    new: true,
                    runValidators: true,
                }
            );

            if (!alert) {
                return res.status(404).json({
                    error: "Price alert not found",
                });
            }

            return res.status(200).json({
                message: "Price alert updated successfully",
                alert,
            });

        } catch (err) {
            return res.status(500).json({
                error: "Unable to update price alert",
                details: err.message,
            });
        }
    }
);

// Delete a price alert

app.delete(
    "/price-alerts/:id",
    passport.authenticate("jwt", { session: false }),
    async (req, res) => {
        try {
            // Validate alert ID

            if (!/^[a-f0-9]{24}$/i.test(req.params.id)) {
                return res.status(400).json({
                    error: "Invalid alert ID",
                });
            }

            const alert = await PriceAlert.findOneAndDelete({
                _id: req.params.id,
                userId: req.user._id,
            });

            if (!alert) {
                return res.status(404).json({
                    error: "Price alert not found",
                });
            }

            return res.status(200).json({
                message: "Price alert deleted successfully",
            });

        } catch (err) {
            return res.status(500).json({
                error: "Unable to delete price alert",
                details: err.message,
            });
        }
    }
);

// Start the server and automatic price alert scheduler

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);

    startPriceAlertScheduler();
});
