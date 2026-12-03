import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { quizbeeQueryClient } from './lib/queryClient';
import { QuizbeeProvider } from './context/QuizbeeContext';
import { AccommodationProvider } from './accommodations/AccommodationProvider';
import { ToastContainer } from './components/common/Toast';
import { publicRoutes } from './routes/public';
import { authRoutes } from './routes/auth';
import { adminRoutes } from './routes/admin';
import { managerRoutes } from './routes/manager';
import { trainerRoutes } from './routes/trainer';
import { learnerRoutes } from './routes/learner';
import { liveRoutes } from './routes/live';
import { teacherRoutes } from './routes/teacher';
import { studentRoutes } from './routes/student';
import { schoolAdminRoutes } from './routes/schoolAdmin';
import { districtAdminRoutes } from './routes/districtAdmin';

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-[#FFF8F4] text-[#3D172D]">
    <div className="w-8 h-8 border-4 border-[#FF319F] border-t-transparent rounded-full animate-spin" />
  </div>
);

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={quizbeeQueryClient}>
      <QuizbeeProvider>
        <AccommodationProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {publicRoutes}
                {authRoutes}
                {adminRoutes}
                {managerRoutes}
                {trainerRoutes}
                {learnerRoutes}
                {teacherRoutes}
                {studentRoutes}
                {schoolAdminRoutes}
                {districtAdminRoutes}
                {liveRoutes}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <ToastContainer />
          </BrowserRouter>
        </AccommodationProvider>
      </QuizbeeProvider>
    </QueryClientProvider>
  );
};

export default App;
