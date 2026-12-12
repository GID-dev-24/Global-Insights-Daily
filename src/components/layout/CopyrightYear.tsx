'use client';

import { useEffect, useState } from 'react';

export function CopyrightYear({ fallbackYear }: { fallbackYear: number }) {
  const [year, setYear] = useState(fallbackYear);

  useEffect(() => {
    const syncYear = () => {
      setYear(new Date().getFullYear());
    };
    syncYear();
  }, []);

  return <span>{year}</span>;
}
