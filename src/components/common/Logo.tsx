import React from 'react';
import { Link } from 'react-router-dom';

interface LogoProps {
  variant?: 'light' | 'dark' | 'white';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ variant = 'dark', size = 'md', showTagline = false }) => {
  const sizeClasses = {
    sm: 'h-7 w-7 text-lg',
    md: 'h-9 w-9 text-2xl',
    lg: 'h-12 w-12 text-3xl',
  };

  const textColors = {
    dark: 'text-[#3D172D]',
    light: 'text-[#3D172D]',
    white: 'text-white',
  };

  return (
    <Link to="/" className="inline-flex items-center gap-2.5 group">
      {/* Hexagonal Bee / Buzz Icon */}
      <div className={`relative flex items-center justify-center rounded-xl bg-gradient-to-tr from-[#FF319F] via-[#FF5EA6] to-[#FFC48A] text-[#3D172D] shadow-md shadow-[#FF319F]/20 group-hover:scale-105 transition-transform duration-200 ${sizeClasses[size]}`}>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-3/5 h-3/5 text-[#3D172D]"
        >
          {/* Stylized hexagon bee */}
          <path d="M12 2L20 7V17L12 22L4 17V7L12 2Z" fill="#FFC48A" fillOpacity="0.4" stroke="#3D172D" />
          <path d="M12 6V18" stroke="#3D172D" strokeWidth="2.5" />
          <path d="M8 10H16" stroke="#3D172D" strokeWidth="2.5" />
          <path d="M7 14H17" stroke="#3D172D" strokeWidth="2.5" />
        </svg>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center font-extrabold tracking-tight">
          <span className={`${textColors[variant]} font-black ${size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-2xl'}`}>
            Quiz<span className="text-[#FF319F]">bee</span>
          </span>
          <span className="ml-1 px-1.5 py-0.5 text-[10px] uppercase font-bold tracking-wider rounded bg-[#FFC48A]/40 text-[#3D172D] border border-[#FFC48A]">
            Enterprise
          </span>
        </div>
        {showTagline && (
          <span className="text-[11px] font-medium text-[#756873]">
            Modern Corporate Learning & AI Training
          </span>
        )}
      </div>
    </Link>
  );
};

