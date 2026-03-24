import { Link } from "react-router-dom";

export default function Navbar() {
  return (
    <nav style={{ padding: 16, borderBottom: "1px solid #eee" }}>
      <Link to="/home" style={{ marginRight: 16 }}>Home</Link>
    </nav>
  );
}