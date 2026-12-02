import React from 'react';
import { Outlet } from 'react-router-dom';

export const PublicLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#FFF8F4] text-[#21151E] selection:bg-[#FF319F]/20">
      {children || <Outlet />}
    </div>
  );
};
