import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";

function PortfolioRoot() {
  React.useEffect(() => {
    window.dispatchEvent(new Event("portfolio:ready"));
  }, []);
  return <App />;
}

createRoot(document.getElementById("root")).render(
  <React.StrictMode><PortfolioRoot /></React.StrictMode>
);