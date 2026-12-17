import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import ProjectsPage from "./pages/ProjectsPage";
import ComponentsPage from "./pages/ComponentsPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ProjectsPage />} />

        <Route
          path="/projects/:projectId/components"
          element={<ComponentsPage />}
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;