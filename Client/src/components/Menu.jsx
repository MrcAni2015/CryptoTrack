
import { NavLink } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "../context/AuthContext";

const Menu = ({ handleLogout }) => {
    const { isAuthenticated } = useAuth();

    const navLinkClass = ({ isActive }) =>
        `p-3 w-full font-medium ${
            isActive
                ? "bg-blue-200 text-blue-700 dark:bg-blue-800/50 dark:text-white"
                : "hover:bg-blue-50 text-gray-700 dark:hover:bg-blue-600/10 dark:text-white"
        }`;

    return (
        <motion.nav
            initial={{ y: "-100%", opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0.5 }}
            transition={{
                duration: 0.3,
                ease: "easeInOut",
            }}
            aria-label="Mobile navigation"
            className="fixed bg-white w-full shadow-md border-t sm:hidden flex-col text-center flex z-20 dark:bg-gray-800 dark:border-gray-700 max-h-[80vh] overflow-y-auto"
        >

            {/* Home */}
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

                    {/* Custom Cryptocurrency Price Alerts */}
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

                    {/* AI Portfolio Risk Analysis */}
                    <NavLink
                        to="/risk-analysis"
                        className={navLinkClass}
                    >
                        Risk Analysis
                    </NavLink>

                    {/* Logout */}
                    <button
                        type="button"
                        onClick={handleLogout}
                        className="p-3 w-full text-white bg-blue-600 hover:bg-blue-700 font-medium cursor-pointer"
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

                    {/* Sign Up */}
                    <NavLink
                        to="/signup"
                        className={({ isActive }) =>
                            `p-3 w-full text-white font-medium ${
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
        </motion.nav>
    );
};

export default Menu;
