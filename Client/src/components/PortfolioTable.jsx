
import { useState } from "react";

import PortfolioCoinRow from "./PortfolioCoinRow";

import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import TableViewOutlinedIcon from "@mui/icons-material/TableViewOutlined";
import SearchIcon from "@mui/icons-material/Search";
import SwapVertIcon from "@mui/icons-material/SwapVert";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import ClearIcon from "@mui/icons-material/Clear";

import { useCurrency } from "../context/CurrencyContext";

import downloadCSV from "../utils/downloadCSV.js";
import downloadPDF from "../utils/downloadPDF.js";

const PortfolioTable = ({
    loading,
    error,
    coins,
    toggleWatchlist,
    watchlist,
    portfolio,
    message,
    toggleForm,
    totalInvestment,
    currentValue,
}) => {

    const { currency, formatCurrency } = useCurrency();

    // Search and sorting state

    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState("value");
    const [sortOrder, setSortOrder] = useState("desc");

    // Export state

    const [exporting, setExporting] = useState(null);
    const [exportError, setExportError] = useState("");

    const savedPortfolio = portfolio || {};

    const portfolioIds = Object.keys(savedPortfolio);

    const marketCoins = Array.isArray(coins)
        ? coins
        : [];

    // Prepare portfolio holdings

    const holdings = portfolioIds
        .map((coinId) => {

            const coin = marketCoins.find(
                (item) => item.id === coinId
            );

            const holding = savedPortfolio[coinId];

            if (!coin || !holding) {
                return null;
            }

            const quantity = Number(holding.coins);

            const investment = Number(
                holding.totalInvestment
            );

            const price = coin.current_price;

            const value =
                Number.isFinite(price) &&
                price > 0 &&
                Number.isFinite(quantity) &&
                quantity >= 0
                    ? price * quantity
                    : null;

            const profitLoss =
                value !== null &&
                Number.isFinite(investment) &&
                investment >= 0
                    ? value - investment
                    : null;

            const returnPercentage =
                profitLoss !== null &&
                investment > 0
                    ? (profitLoss / investment) * 100
                    : null;

            return {
                coin,
                holding,
                name: coin.name || coinId,
                symbol: coin.symbol || "",
                rank: coin.market_cap_rank,
                price,
                quantity,
                investment,
                value,
                profitLoss,
                returnPercentage,
            };

        })
        .filter(Boolean);

    // Check completeness of market data

    const unavailableHoldings =
        portfolioIds.length -
        holdings.filter(
            (item) => item.value !== null
        ).length;

    const completeData =
        unavailableHoldings === 0 &&
        holdings.every(
            (item) =>
                Number.isFinite(item.investment) &&
                item.investment >= 0
        );

    // Search portfolio holdings

    const searchTerm = search.trim().toLowerCase();

    const filteredHoldings = holdings.filter(
        (item) =>
            `${item.name} ${item.symbol} ${item.coin.id}`
                .toLowerCase()
                .includes(searchTerm)
    );

    // Sort portfolio holdings

    const sortedHoldings = [...filteredHoldings].sort(
        (a, b) => {

            const direction =
                sortOrder === "asc" ? 1 : -1;

            if (sortBy === "name") {
                return (
                    a.name.localeCompare(b.name) *
                    direction
                );
            }

            const firstValue = a[sortBy];
            const secondValue = b[sortBy];

            // Keep missing values at the end

            if (
                !Number.isFinite(firstValue) &&
                !Number.isFinite(secondValue)
            ) {
                return 0;
            }

            if (!Number.isFinite(firstValue)) {
                return 1;
            }

            if (!Number.isFinite(secondValue)) {
                return -1;
            }

            return (
                (firstValue - secondValue) *
                direction
            );

        }
    );

    // Prevent incomplete portfolio exports

    const canExport =
        !loading &&
        !error &&
        completeData &&
        holdings.length > 0 &&
        Number.isFinite(currency[1]) &&
        currency[1] > 0 &&
        Number.isFinite(currentValue) &&
        Number.isFinite(totalInvestment) &&
        !exporting;

    // Export the complete portfolio

    const handleExport = async (type) => {

        if (!canExport) return;

        setExportError("");
        setExporting(type);

        try {

            const exportCoins = holdings.map(
                (item) => item.coin
            );

            if (type === "pdf") {

                await downloadPDF(
                    exportCoins,
                    savedPortfolio,
                    currentValue,
                    totalInvestment,
                    currency,
                    formatCurrency
                );

            } else {

                await downloadCSV(
                    exportCoins,
                    savedPortfolio,
                    currency
                );

            }

        } catch (err) {

            console.error(
                "Portfolio export failed:",
                err
            );

            setExportError(
                `Unable to export ${type.toUpperCase()}. Please try again.`
            );

        } finally {

            setExporting(null);

        }
    };

    const exportButton =
        "inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

    // Table headers

    const headers = [
    "Rank",
    "Cryptocurrency",
    `Price (${currency[0]})`,
    "Total Investment",
    "Quantity",
    "Current Value",
    "Profit / Loss",
    "Allocation",
    "Actions",
];

    return (

        <div className="relative min-w-0">

            {/* Search, sorting and export controls */}

            <div className="mb-5 space-y-4">

                {/* Export toolbar */}

                <div className="flex flex-wrap items-center justify-between gap-3">

                    <div>

                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">

                            {loading
                                ? "Loading holdings..."
                                : `${sortedHoldings.length} of ${portfolioIds.length} assets`}

                        </p>

                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">

                            Display currency: {currency[0]}

                        </p>

                    </div>

                    <div className="flex flex-wrap gap-2">

                        {/* Export PDF */}

                        <button
                            type="button"
                            disabled={!canExport}
                            onClick={() =>
                                handleExport("pdf")
                            }
                            className={`${exportButton} border-red-200 bg-red-50 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-400`}
                        >

                            <PictureAsPdfIcon
                                fontSize="small"
                            />

                            {exporting === "pdf"
                                ? "Exporting..."
                                : "Export PDF"}

                        </button>

                        {/* Export CSV */}

                        <button
                            type="button"
                            disabled={!canExport}
                            onClick={() =>
                                handleExport("csv")
                            }
                            className={`${exportButton} border-green-200 bg-green-50 text-green-700 hover:bg-green-100 dark:border-green-900/50 dark:bg-green-900/20 dark:text-green-400`}
                        >

                            <TableViewOutlinedIcon
                                fontSize="small"
                            />

                            {exporting === "csv"
                                ? "Exporting..."
                                : "Export CSV"}

                        </button>

                    </div>

                </div>

                {/* Export error message */}

                {exportError && (

                    <div
                        role="alert"
                        className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-400"
                    >

                        {exportError}

                    </div>

                )}

                {/* Search and sorting */}

                <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">

                    {/* Search input */}

                    <div className="relative">

                        <SearchIcon
                            fontSize="small"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                        />

                        <input
                            type="search"
                            aria-label="Search cryptocurrency holdings"
                            value={search}
                            onChange={(e) =>
                                setSearch(e.target.value)
                            }
                            placeholder="Search cryptocurrency..."
                            className="w-full rounded-lg border border-gray-300 bg-gray-50 py-3 pl-10 pr-10 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />

                        {search && (

                            <button
                                type="button"
                                aria-label="Clear search"
                                onClick={() =>
                                    setSearch("")
                                }
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 dark:hover:text-white"
                            >

                                <ClearIcon
                                    fontSize="small"
                                />

                            </button>

                        )}

                    </div>

                    {/* Sort field */}

                    <select
                        aria-label="Sort portfolio holdings"
                        value={sortBy}
                        onChange={(e) =>
                            setSortBy(e.target.value)
                        }
                        className="rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-700 outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                    >

                        <option value="value">
                            Sort by: Market Value
                        </option>

                        <option value="investment">
                            Sort by: Investment
                        </option>

                        <option value="profitLoss">
                            Sort by: Profit / Loss
                        </option>

                        <option value="returnPercentage">
                            Sort by: Return Percentage
                        </option>

                        <option value="name">
                            Sort by: Name
                        </option>

                        <option value="quantity">
                            Sort by: Quantity
                        </option>

                        <option value="price">
                            Sort by: Price
                        </option>

                        <option value="rank">
                            Sort by: Market Rank
                        </option>

                    </select>

                    {/* Sort direction */}

                    <button
                        type="button"
                        aria-label="Change sort direction"
                        onClick={() =>
                            setSortOrder(
                                (previous) =>
                                    previous === "desc"
                                        ? "asc"
                                        : "desc"
                            )
                        }
                        className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600"
                    >

                        <SwapVertIcon
                            fontSize="small"
                        />

                        {sortOrder === "desc"
                            ? "Descending"
                            : "Ascending"}

                    </button>

                </div>

            </div>

            {/* Incomplete market data warning */}

            {!loading &&
            !error &&
            !completeData && (

                <div
                    role="status"
                    className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400"
                >

                    Some portfolio data is unavailable or
                    incomplete. Exports are temporarily disabled
                    to prevent inaccurate financial reports.

                </div>

            )}

            {/* Portfolio table */}

            <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">

                <table className="w-full min-w-[900px] text-left">

                    {/* Table headings */}

                    <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-700 dark:bg-gray-700/50">

                        <tr>

                            {headers.map((header) => (

                                <th
                                    key={header}
                                    scope="col"
                                    className="whitespace-nowrap px-4 py-4 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-300"
                                >

                                    {header}

                                </th>

                            ))}

                        </tr>

                    </thead>

                    <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-700 dark:bg-gray-800">

                        {/* Loading state */}

                        {loading ? (

                            <tr>

                                <td
                                    colSpan={8}
                                    className="p-10 text-center"
                                >

                                    <div className="flex flex-col items-center justify-center gap-3">

                                        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />

                                        <p className="text-sm text-gray-500 dark:text-gray-400">

                                            Loading portfolio holdings...

                                        </p>

                                    </div>

                                </td>

                            </tr>

                        ) : error ? (

                            /* Market data error */

                            <tr>

                                <td
                                    colSpan={8}
                                    className="p-10 text-center"
                                >

                                    <p className="font-semibold text-red-600 dark:text-red-400">

                                        Unable to load market data

                                    </p>

                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">

                                        Please try again when market
                                        data is available.

                                    </p>

                                </td>

                            </tr>

                        ) : portfolioIds.length === 0 ? (

                            /* Empty portfolio */

                            <tr>

                                <td
                                    colSpan={8}
                                    className="p-12 text-center"
                                >

                                    <AccountBalanceWalletOutlinedIcon
                                        sx={{ fontSize: 48 }}
                                        className="mb-3 text-gray-300 dark:text-gray-600"
                                    />

                                    <p className="font-semibold text-gray-700 dark:text-gray-300">

                                        No Cryptocurrency Holdings

                                    </p>

                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">

                                        {message ||
                                            "Add cryptocurrencies to your portfolio to get started."}

                                    </p>

                                </td>

                            </tr>

                        ) : holdings.length === 0 ? (

                            /* Missing market data */

                            <tr>

                                <td
                                    colSpan={8}
                                    className="p-10 text-center"
                                >

                                    <p className="font-semibold text-gray-700 dark:text-gray-300">

                                        Holding data unavailable

                                    </p>

                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">

                                        Market information for your saved
                                        cryptocurrencies is currently unavailable.

                                    </p>

                                </td>

                            </tr>

                        ) : sortedHoldings.length === 0 ? (

                            /* No matching search results */

                            <tr>

                                <td
                                    colSpan={8}
                                    className="p-10 text-center"
                                >

                                    <SearchIcon
                                        sx={{ fontSize: 42 }}
                                        className="mb-3 text-gray-300 dark:text-gray-600"
                                    />

                                    <p className="font-semibold text-gray-700 dark:text-gray-300">

                                        No matching holdings

                                    </p>

                                    <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">

                                        Try searching using a different
                                        cryptocurrency name or symbol.

                                    </p>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSearch("")
                                        }
                                        className="mt-4 text-sm font-semibold text-blue-600 hover:underline dark:text-blue-400"
                                    >

                                        Clear Search

                                    </button>

                                </td>

                            </tr>

                        ) : (

                            /* Portfolio holdings */

                            sortedHoldings.map((item) => (

                                <PortfolioCoinRow
    key={item.coin.id}
    coin={item.coin}
    coinData={item.holding}
    portfolioValue={
        !loading && !error && completeData
            ? currentValue
            : null
    }
    isStarred={
        (watchlist || []).includes(item.coin.id)
    }
    toggleWatchlist={toggleWatchlist}
    toggleForm={toggleForm}
/>

                            ))

                        )}

                    </tbody>

                </table>

            </div>

            {/* Table footer */}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">

                <p className="text-xs text-gray-500 dark:text-gray-400">

                    {!loading && !error
                        ? `Showing ${sortedHoldings.length} of ${portfolioIds.length} cryptocurrencies`
                        : "Portfolio holdings"}

                </p>

                <p className="text-xs text-gray-500 dark:text-gray-400">

                    PDF and CSV exports include the entire portfolio.

                </p>

            </div>

        </div>

    );
};

export default PortfolioTable;
