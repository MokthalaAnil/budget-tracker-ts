import { Routes, Route, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import CustomersPage from "./pages/customersPage";
import StatementsPage from "./pages/statementsPage";

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<CustomersPage />} />
        <Route path="/statements/:accountId" element={<StatementsPage />} />
      </Routes>
    </>
  );
}