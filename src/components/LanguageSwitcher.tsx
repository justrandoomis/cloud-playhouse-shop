import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage, Language } from '@/context/LanguageContext';

const languages: { code: Language; name: string; short: string }[] = [
  { code: 'ar', name: 'العربية', short: 'ع' },
  { code: 'ku', name: 'کوردی', short: 'ک' },
  { code: 'en', name: 'English', short: 'En' },
];

const LanguageSwitcher = () => {
  const { language, setLanguage } = useLanguage();

  const currentLang = languages.find(l => l.code === language);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon"
          aria-label={currentLang?.short + ' · ' + currentLang?.name}
          className="h-10 w-10 text-sm font-bold"
          style={{ borderRadius: '50%' }}
        >
          {currentLang?.short}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent 
        align="end" 
        className="bg-card min-w-[100px]"
        style={{ borderRadius: '15px' }}
      >
        {languages.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`gap-2 cursor-pointer ${language === lang.code ? 'bg-primary/10' : ''}`}
          >
            <span className="font-bold text-xs">{lang.short}</span>
            <span lang={lang.code}>{lang.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default LanguageSwitcher;