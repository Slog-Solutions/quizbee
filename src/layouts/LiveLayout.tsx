import React from 'react';
import { Outlet } from 'react-router-dom';

export const LiveLayout: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-[#21151E] text-white selection:bg-[#FF319F]">
      {children || <Outlet />}
    </div>
  );
};
