
import { useEffect, useMemo, useState } from "react";

import {
  Coins,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  History,
  Wallet,
  AlertCircle
} from "lucide-react";

import api from "../services/api";
import "../styles/credits.css";

export default function Credits() {

  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // =====================================
  // FETCH CREDIT DATA
  // =====================================

  const loadCreditData = async () => {

    setLoading(true);
    setError("");

    try {

      const [balanceResponse, transactionResponse] =
        await Promise.all([
          api.get("/credits/balance"),
          api.get("/credits/transactions")
        ]);

      setBalance(balanceResponse.data.balance);

      setTransactions(
        Array.isArray(transactionResponse.data)
          ? transactionResponse.data
          : []
      );

    } catch (err) {

      console.error("Credit data loading error:", err);

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Unable to load credit information. Please try again."
      );

    } finally {

      setLoading(false);

    }

  };

  // =====================================
  // INITIAL DATA LOAD
  // =====================================

  useEffect(() => {

    loadCreditData();

  }, []);

  // =====================================
  // CALCULATE TOTAL CREDITS USED
  // =====================================

  const totalUsed = useMemo(() => {

    return transactions
      .filter((item) => item.transactionType === "DEBIT")
      .reduce(
        (total, item) => total + Math.abs(item.amount),
        0
      );

  }, [transactions]);

  // =====================================
  // CALCULATE TOTAL REFUNDS
  // =====================================

  const totalRefunded = useMemo(() => {

    return transactions
      .filter((item) => item.transactionType === "REFUND")
      .reduce(
        (total, item) => total + Math.max(0, item.amount),
        0
      );

  }, [transactions]);

  // =====================================
  // CALCULATE OTHER CREDIT ADDITIONS
  // =====================================

  const totalAdded = useMemo(() => {

    return transactions
      .filter((item) => item.transactionType === "CREDIT")
      .reduce(
        (total, item) => total + Math.max(0, item.amount),
        0
      );

  }, [transactions]);

  // =====================================
  // FILTER TRANSACTIONS
  // =====================================

  const filteredTransactions = useMemo(() => {

    if (filter === "ALL") {
      return transactions;
    }

    return transactions.filter(
      (item) => item.transactionType === filter
    );

  }, [transactions, filter]);

  // =====================================
  // TRANSACTION DISPLAY INFORMATION
  // =====================================

  const getTransactionInfo = (transaction) => {

    const type = transaction.transactionType;
    const isPositive = Number(transaction.amount) > 0;

    let label = "Transaction";

    if (type === "DEBIT") {
      label = "Debit";
    } else if (type === "REFUND") {
      label = "Refund";
    } else if (type === "CREDIT") {
      label = "Credit";
    }

    return {
      label,
      isPositive
    };

  };

  // =====================================
  // DATE FORMAT
  // =====================================

  const formatDate = (date) => {

    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

  };

  // =====================================
  // MAIN PAGE
  // =====================================

  return (

    <div className="credits-page">

      {/* PAGE HEADING */}

      <section className="credits-heading">

        <div>

          <span className="credits-eyebrow">

            <Coins size={14} />

            CREDIT MANAGEMENT

          </span>

          <h1>My Credits</h1>

          <p>
            Monitor your balance and track your AI generation usage.
          </p>

        </div>

        <button
          className="credits-refresh-button"
          onClick={loadCreditData}
          disabled={loading}
        >

          <RefreshCw
            size={16}
            className={loading ? "credits-spin" : ""}
          />

          Refresh

        </button>

      </section>

      {/* ERROR MESSAGE */}

      {error && (

        <div className="credits-error">

          <AlertCircle size={18} />

          <span>{error}</span>

          <button onClick={loadCreditData}>
            Retry
          </button>

        </div>

      )}

      {/* CREDIT SUMMARY */}

      <section className="credits-summary-grid">

        {/* AVAILABLE BALANCE */}

        <div className="credits-summary-card balance-card">

          <div className="credits-card-top">

            <div className="credits-card-icon purple">
              <Wallet size={21} />
            </div>

            <span>AVAILABLE BALANCE</span>

          </div>

          <h2>
            {loading && balance === null
              ? "..."
              : balance ?? "--"}
          </h2>

          <p>Credits ready to use</p>

        </div>

        {/* TOTAL USED */}

        <div className="credits-summary-card">

          <div className="credits-card-top">

            <div className="credits-card-icon orange">
              <TrendingDown size={21} />
            </div>

            <span>TOTAL USED</span>

          </div>

          <h2>{loading ? "..." : totalUsed}</h2>

          <p>Total debit transactions</p>

        </div>

        {/* TOTAL REFUNDED */}

        <div className="credits-summary-card">

          <div className="credits-card-top">

            <div className="credits-card-icon green">
              <TrendingUp size={21} />
            </div>

            <span>TOTAL REFUNDED</span>

          </div>

          <h2>{loading ? "..." : totalRefunded}</h2>

          <p>Credits returned after refunds</p>

        </div>

      </section>

      {/* TRANSACTION HISTORY */}

      <section className="credits-history-card">

        <div className="credits-history-heading">

          <div>

            <div className="credits-history-title">

              <History size={20} />

              <h2>Transaction History</h2>

            </div>

            <p>
              Review your credit usage and refunds.
            </p>

          </div>

          <span className="credits-count">
            {transactions.length} Records
          </span>

        </div>

        {/* FILTER BUTTONS */}

        <div className="credits-filters">

          {[
            { label: "All Transactions", value: "ALL" },
            { label: "Debits", value: "DEBIT" },
            { label: "Refunds", value: "REFUND" },
            { label: "Credits Added", value: "CREDIT" }
          ].map((item) => (

            <button
              key={item.value}
              className={
                filter === item.value ? "active" : ""
              }
              onClick={() => setFilter(item.value)}
            >

              {item.label}

            </button>

          ))}

        </div>

        {/* TRANSACTION TABLE */}

        {loading ? (

          <div className="credits-empty-state">

            <RefreshCw
              size={24}
              className="credits-spin"
            />

            <p>Loading transaction history...</p>

          </div>

        ) : filteredTransactions.length > 0 ? (

          <div className="credits-table-wrapper">

            <table className="credits-table">

              <thead>

                <tr>
                  <th>TRANSACTION</th>
                  <th>DESCRIPTION</th>
                  <th>DATE</th>
                  <th>AMOUNT</th>
                </tr>

              </thead>

              <tbody>

                {filteredTransactions.map((transaction) => {

                  const {
                    label,
                    isPositive
                  } = getTransactionInfo(transaction);

                  return (

                    <tr key={transaction.id}>

                      {/* TRANSACTION TYPE */}

                      <td>

                        <div className="credits-transaction-type">

                          <div
                            className={`credits-transaction-icon ${
                              isPositive ? "refund" : "debit"
                            }`}
                          >

                            {isPositive
                              ? <ArrowDownLeft size={17} />
                              : <ArrowUpRight size={17} />
                            }

                          </div>

                          <div>

                            <strong>{label}</strong>

                            <small>
                              {transaction.transactionType}
                            </small>

                          </div>

                        </div>

                      </td>

                      {/* DESCRIPTION */}

                      <td className="credits-description">

                        {transaction.description || "No description"}

                      </td>

                      {/* DATE */}

                      <td className="credits-date">

                        <CalendarDays size={14} />

                        {formatDate(transaction.createdAt)}

                      </td>

                      {/* AMOUNT */}

                      <td>

                        <span
                          className={`credits-amount ${
                            isPositive ? "positive" : "negative"
                          }`}
                        >

                          {Number(transaction.amount) > 0 ? "+" : ""}

                          {transaction.amount}

                        </span>

                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>

        ) : (

          <div className="credits-empty-state">

            <div className="credits-empty-icon">

              <History size={30} />

            </div>

            <h3>No transactions found</h3>

            <p>
              {filter === "ALL"
                ? "Your credit transactions will appear here."
                : `There are no ${filter.toLowerCase()} transactions yet.`}
            </p>

          </div>

        )}

      </section>

      {/* FOOTER NOTE */}

      <div className="credits-footer-note">

        <Coins size={16} />

        <p>
          Your credit balance and transaction records are retrieved
          directly from your CreatorForge AI account.
        </p>

      </div>

    </div>

  );

}
