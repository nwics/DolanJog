import { Navigate, Route, Routes } from "react-router-dom";
import { PlacesProvider } from "./context/PlacesContext";
import { TripProvider } from "./context/TripContext";
import ExplorePage from "./pages/ExplorePage";

export default function App() {
  return (
    <PlacesProvider>
    <TripProvider>
      <Routes>
        {/* Satu layout untuk kedua rute, jadi daftar dan peta tidak dimuat ulang
            saat detail dibuka, dan setiap destinasi punya tautan sendiri. */}
        <Route element={<ExplorePage />}>
          <Route path="/" element={null} />
          <Route path="/details/:id" element={null} />
        </Route>
        <Route path="/rekomendasi" element={<Navigate to="/?quiz=1" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </TripProvider>
    </PlacesProvider>
  );
}
