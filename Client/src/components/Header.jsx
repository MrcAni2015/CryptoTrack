
import { NavLink } from "react-router-dom";
import MenuIcon from "@mui/icons-material/Menu";
import CloseIcon from "@mui/icons-material/Close";
import CurrencySelector from "./CurrencySelector";
import { useAuth } from "../context/AuthContext";
import BrightnessMediumIcon from "@mui/icons-material/BrightnessMedium";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import useTheme from "../hooks/useTheme";

const Header = ({ menu, toggleMenu, handleLogout }) => {
    const { isAuthenticated } = useAuth();
    const { theme, setTheme } = useTheme();

    const navLinkClass = ({ isActive }) =>
        `rounded-sm px-3 py-2 text-sm font-medium whitespace-nowrap ${
            isActive
                ? "bg-blue-200 text-blue-700 dark:bg-blue-700/20 dark:text-gray-100"
                : "text-gray-700 hover:bg-blue-50 hover:text-blue-700 dark:text-gray-300 dark:hover:text-white dark:hover:bg-blue-500/10 cursor-pointer"
        }`;

    const toggleTheme = () => {
        theme === "light"
            ? setTheme("dark")
            : setTheme("light");
    };

    return (
        <div className="bg-white shadow-md min-h-16 flex justify-between items-center gap-3 px-4 py-2 select-none z-40 sticky top-0 dark:bg-gray-800 dark:border-b dark:border-gray-800">

            {/* Logo */}
            <NavLink
                to="/"
                className="text-2xl font-bold text-blue-700 dark:text-blue-500 shrink-0"
            >
                CryptoTrack
            </NavLink>

            {/* Desktop Navigation */}
            <nav className="hidden sm:flex flex-wrap justify-end items-center gap-2">

                <NavLink
                    to="/"
                    end
                    className={navLinkClass}
                >
                    Home
                </NavLink>

                {isAuthenticated ? (
                    <>
                        {/* Dashboard */}
                        <NavLink
                            to="/dashboard"
                            className={navLinkClass}
                        >
                            Dashboard
                        </NavLink>

                        {/* Watchlist */}
                        <NavLink
                            to="/watchlist"
                            className={navLinkClass}
                        >
                            Watchlist
                        </NavLink>

                        {/* Price Alerts */}
                        <NavLink
                            to="/alerts"
                            className={navLinkClass}
                        >
                            Price Alerts
                        </NavLink>

                        {/* Paper Trading */}
                        <NavLink
                            to="/paper-trading"
                            className={navLinkClass}
                        >
                            Paper Trading
                        </NavLink>

                        {/* Risk Analysis */}
                        <NavLink
                            to="/risk-analysis"
                            className={navLinkClass}
                        >
                            Risk Analysis
                        </NavLink>

                        {/* Currency Selector */}
                        <CurrencySelector />

                        {/* Logout */}
                        <button
                            onClick={handleLogout}
                            className="rounded-sm px-3 py-2 text-sm font-medium cursor-pointer text-white bg-blue-600 hover:bg-blue-700"
                        >
                            Logout
                        </button>
                    </>
                ) : (
                    <>
                        {/* Login */}
                        <NavLink
                            to="/login"
                            className={navLinkClass}
                        >
                            Login
                        </NavLink>

                        <CurrencySelector />

                        {/* Sign Up */}
                        <NavLink
                            to="/signup"
                            className={({ isActive }) =>
                                `rounded-sm px-3 py-2 text-sm font-medium cursor-pointer text-white ${
                                    isActive
                                        ? "bg-blue-700"
                                        : "bg-blue-600 hover:bg-blue-700"
                                }`
                            }
                        >
                            Sign Up
                        </NavLink>
                    </>
                )}

                {/* Dark and Light Mode */}
                <button
                    type="button"
                    aria-label="Toggle colour theme"
                    className="flex justify-center items-center rounded-full p-2 cursor-pointer hover:bg-gray-100 transition-all duration-200 dark:text-white dark:hover:bg-gray-900"
                    onClick={toggleTheme}
                >
                    {theme === "light" ? (
                        <BrightnessMediumIcon
                            sx={{ color: "#fcba03" }}
                        />
                    ) : (
                        <DarkModeIcon />
                    )}
                </button>

            </nav>

            {/* Mobile Navigation Controls */}
            <div className="flex gap-3 sm:hidden items-center ml-4">

                <button
                    type="button"
                    aria-label="Toggle colour theme"
                    className="flex justify-center items-center rounded-full p-2 cursor-pointer hover:bg-gray-100 transition-all duration-200 dark:text-white dark:hover:bg-gray-900"
                    onClick={toggleTheme}
                >
                    {theme === "light" ? (
                        <BrightnessMediumIcon
                            sx={{ color: "#fcba03" }}
                        />
                    ) : (
                        <DarkModeIcon />
                    )}
                </button>

                <CurrencySelector />

                <button
                    type="button"
                    aria-label="Toggle navigation menu"
                    aria-expanded={menu}
                    className="sm:hidden hover:bg-blue-100 p-3 flex justify-center items-center rounded-3xl cursor-pointer dark:text-white dark:hover:bg-blue-900/20"
                    onClick={toggleMenu}
                >
                    {menu ? (
                        <CloseIcon fontSize="small" />
                    ) : (
                        <MenuIcon fontSize="small" />
                    )}
                </button>

            </div>
        </div>
    );
};

export default Header;
