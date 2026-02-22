import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import SmartSearch from './SmartSearch';
import LanguageSwitcher from './LanguageSwitcher';
import ThemeToggle from './ThemeToggle';
import { Product } from '@/types';

const Header = () => {
  const navigate = useNavigate();

  const handleProductSelect = (product: Product) => {
    navigate(`/?product=${product.id}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-md border-b border-border shadow-cloud">
      <div className="container mx-auto px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          {/* Logo */}
          <Link to="/" className="flex items-center shrink-0">
            <img 
              src="/logo.png" 
              alt="Cute Smile"
              width={36}
              height={36}
              className="h-9 w-9 object-contain hover:scale-110 transition-transform rounded-full dark:brightness-110 dark:drop-shadow-[0_0_4px_hsl(var(--primary)/0.3)]"
              style={{ background: 'transparent' }}
            />
          </Link>

          {/* Smart Search */}
          <div className="flex-1 max-w-xl mx-2">
            <SmartSearch onSelectProduct={handleProductSelect} />
          </div>

          {/* Right side: Theme + Language */}
          <div className="flex items-center gap-0.5 shrink-0">
            <ThemeToggle />
            <LanguageSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
