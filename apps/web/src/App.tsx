import { lazy, Suspense } from "react";
import { Link, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import Home from "./pages/Home";
import Catalogue from "./pages/Catalogue";
import ProductPage from "./pages/Product";
import { About, Contact, Privacy, Terms } from "./pages/Info";

const AdminApp = lazy(() => import("./admin/AdminApp"));
const NotFound = () => <div className="px-5 py-32 text-center"><h1 className="text-5xl">Page not found</h1><p className="mt-4"><Link to="/" className="text-gold underline">Go to the home page</Link></p></div>;

export default function App() {
  return (
    <Routes>
      <Route path="admin/*" element={<Suspense fallback={<p className="p-8">Loading…</p>}><AdminApp /></Suspense>} />
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="collections/:slug" element={<Catalogue />} />
        <Route path="cards/:slug" element={<ProductPage />} />
        <Route path="about" element={<About />} />
        <Route path="contact" element={<Contact />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
